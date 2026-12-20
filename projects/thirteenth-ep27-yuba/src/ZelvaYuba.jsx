import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_yuba';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep27 THE EMPTY CAR — The Yuba County Five (87s, 2610 frames @30fps)
// Night File 2.5D parallax edition: deep blue-teal snowy Sierra night palette, cream/gold/red accents,
// monospace date stamps, deep layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// clean two-arm/two-leg silhouettes, zero flicker, overlapping crossfades (never a black frame).
// Respectful treatment: five men only as distant silhouettes, never in danger/death on screen,
// NO bodies, no disability spectacle.
// Beats (frames):
//   1 Hook (0.0 - 5.7s):             0 - 170
//   2 Game Night (5.2 - 25.7s):    155 - 770
//   3 Car Found (25.2 - 52.3s):    755 - 1570
//   4 Witness (51.8 - 58.2s):     1555 - 1745
//   5 June (57.7 - 79.3s):        1730 - 2380
//   6 Archive Notes (78.8 - 83.7):2365 - 2510
//   7 End Card (83.2 - 87.0s):    2495 - 2610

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
      {/* Deep blue-teal snowy Sierra pine forest night sky */}
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#030812" />
        <stop offset="38%" stopColor="#071829" />
        <stop offset="72%" stopColor="#0f2c42" />
        <stop offset="100%" stopColor="#1b455e" />
      </linearGradient>
      {/* Deep winter night sky for witness beat */}
      <linearGradient id="nfDeepNightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02050c" />
        <stop offset="50%" stopColor="#061221" />
        <stop offset="100%" stopColor="#10253a" />
      </linearGradient>
      {/* Early-summer June mountain thaw dusk-night sky */}
      <linearGradient id="nfThawSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#040b16" />
        <stop offset="44%" stopColor="#0b2033" />
        <stop offset="76%" stopColor="#173a4f" />
        <stop offset="100%" stopColor="#265063" />
      </linearGradient>
      <linearGradient id="nfHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#356880" stopOpacity="0" />
        <stop offset="52%" stopColor="#4c88a1" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#0c1f33" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#89b5c9" stopOpacity="0" />
        <stop offset="28%" stopColor="#b8d9e8" stopOpacity="0.82" />
        <stop offset="72%" stopColor="#99c3d6" stopOpacity="0.74" />
        <stop offset="100%" stopColor="#89b5c9" stopOpacity="0" />
      </linearGradient>
      {/* Moonlit winter snow ground */}
      <linearGradient id="nfSnowGround" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#244257" />
        <stop offset="42%" stopColor="#162e40" />
        <stop offset="100%" stopColor="#08131f" />
      </linearGradient>
      {/* Shallow snow mountain road */}
      <linearGradient id="nfSnowRoad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1e384a" />
        <stop offset="52%" stopColor="#122433" />
        <stop offset="100%" stopColor="#060f19" />
      </linearGradient>
      {/* June melting forest floor */}
      <linearGradient id="nfThawGround" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#102833" />
        <stop offset="50%" stopColor="#0a1c24" />
        <stop offset="100%" stopColor="#040d14" />
      </linearGradient>
      {/* Chico night parking lot / street asphalt */}
      <linearGradient id="nfRoadGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0d1b2b" />
        <stop offset="55%" stopColor="#08121f" />
        <stop offset="100%" stopColor="#03070f" />
      </linearGradient>
      {/* Archive wall background */}
      <linearGradient id="nfWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#091524" />
        <stop offset="55%" stopColor="#0d1f33" />
        <stop offset="100%" stopColor="#060d18" />
      </linearGradient>
      {/* Turquoise 1969 Mercury Montego body paint */}
      <linearGradient id="nfCarTeal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3ba0b0" />
        <stop offset="46%" stopColor="#206e7e" />
        <stop offset="100%" stopColor="#0e3b47" />
      </linearGradient>
      {/* White-frost coupe roof */}
      <linearGradient id="nfCarRoof" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#d8e6ed" />
        <stop offset="100%" stopColor="#7a9bad" />
      </linearGradient>
      {/* Flashlight beam cone */}
      <linearGradient id="nfTorchBeam" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#fff0bd" stopOpacity="0.72" />
        <stop offset="45%" stopColor="#ffd885" stopOpacity="0.26" />
        <stop offset="100%" stopColor="#ffd885" stopOpacity="0" />
      </linearGradient>
      {/* Headlight beam */}
      <linearGradient id="nfHeadlight" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffeaad" stopOpacity="0.54" />
        <stop offset="65%" stopColor="#ffd478" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#ffd478" stopOpacity="0" />
      </linearGradient>
      {/* Drawer glow */}
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.82" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.26" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Warm arena / market window glow */}
      <linearGradient id="nfShopGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffe19e" stopOpacity="0.86" />
        <stop offset="55%" stopColor="#d99a4a" stopOpacity="0.52" />
        <stop offset="100%" stopColor="#5e3d1e" stopOpacity="0.3" />
      </linearGradient>
      <radialGradient id="nfVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
      </radialGradient>
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e6f5ff" stopOpacity="0.48" />
        <stop offset="42%" stopColor="#7db7cf" stopOpacity="0.19" />
        <stop offset="100%" stopColor="#4c849e" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.38" />
        <stop offset="50%" stopColor="#ffaa3b" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfRedGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.48" />
        <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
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

// FAR LAYER (0.15x): Overscanned snowy pine forest night sky, static stars (zero flicker),
// cold winter moon, slow drifting night clouds, distant snow-capped Sierra Nevada ridges
const FarSkyLayer = ({
  cam,
  frame,
  orbX = 550,
  orbY = 230,
  orbR = 52,
  mode = 'winter', // 'winter' | 'night' | 'thaw'
  ridgeY = 690,
  showRidges = true,
}) => {
  const cloud1 = ((frame * 0.24) % 1360) - 260;
  const cloud2 = ((frame * 0.16 + 620) % 1360) - 260;
  const cloud3 = ((frame * 0.29 + 310) % 1360) - 260;
  const skyGrad =
    mode === 'thaw' ? 'url(#nfThawSky)' : mode === 'night' ? 'url(#nfDeepNightSky)' : 'url(#nfSky)';
  const cloudFill = mode === 'night' ? '#0c1a2b' : mode === 'thaw' ? '#163447' : '#122b40';
  const cloudRim = mode === 'night' ? '#243c59' : mode === 'thaw' ? '#46738c' : '#3a6680';
  const starOp = mode === 'night' ? 0.9 : mode === 'thaw' ? 0.56 : 0.78;
  const snowRimOp = mode === 'thaw' ? 0.28 : 0.62;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Static winter mountain stars (never flicker) */}
      <g opacity={starOp}>
        {Array.from({length: 88}).map((_, i) => {
          const sx = -200 + rnd(i, 11) * 1120;
          const sy = -140 + rnd(i, 12) * 600;
          const r = 0.7 + rnd(i, 13) * 1.35;
          const baseOp = 0.24 + rnd(i, 15) * 0.56;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#d6efff" opacity={baseOp} />;
        })}
      </g>

      {/* Pale winter mountain moon */}
      <g transform={`translate(${orbX},${orbY})`}>
        <circle r={orbR * 3.2} fill="url(#nfMoonHalo)" opacity={0.94} />
        <circle r={orbR} fill="#e6f2fa" opacity={0.88} />
        <circle cx={-orbR * 0.24} cy={-orbR * 0.16} r={orbR * 0.22} fill="#aec9da" opacity={0.32} />
        <circle cx={orbR * 0.26} cy={orbR * 0.2} r={orbR * 0.16} fill="#aec9da" opacity={0.26} />
        <circle cx={-orbR * 0.08} cy={orbR * 0.34} r={orbR * 0.12} fill="#aec9da" opacity={0.22} />
      </g>

      {/* Slow drifting night mountain clouds */}
      <g opacity={mode === 'night' ? 0.66 : 0.5}>
        {[
          {x: cloud1, y: 205, s: 1.06},
          {x: cloud1 - 1360, y: 205, s: 1.06},
          {x: cloud2, y: 340, s: 0.94},
          {x: cloud2 - 1360, y: 340, s: 0.94},
          {x: cloud3, y: 465, s: 1.12},
          {x: cloud3 - 1360, y: 465, s: 1.12},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-220,18 Q-154,-26 -76,-12 Q-8,-44 74,-18 Q148,-32 222,10 Q246,26 212,36 L-220,36 Q-248,28 -220,18 Z"
              fill={cloudFill}
            />
            <path
              d="M-190,12 Q-132,-18 -68,-8 Q-4,-34 72,-14 Q136,-24 196,6"
              fill="none"
              stroke={cloudRim}
              strokeWidth={2.2}
              opacity={0.5}
            />
          </g>
        ))}
      </g>

      {/* Horizon atmospheric mountain mist */}
      <rect x={-260} y={ridgeY - 150} width={1240} height={240} fill="url(#nfHorizonHaze)" />

      {/* Far Sierra Nevada snow-capped mountain ridges */}
      {showRidges && (
        <g>
          {/* Back peak range */}
          <path
            d={`M-280,${ridgeY + 90} L-170,${ridgeY - 82} L-55,${ridgeY - 26} L95,${ridgeY - 118} L235,${ridgeY - 38} L385,${ridgeY - 136} L535,${ridgeY - 52} L685,${ridgeY - 112} L840,${ridgeY - 40} L990,${ridgeY - 88} L990,${ridgeY + 460} L-280,${ridgeY + 460} Z`}
            fill="#0b1f33"
            stroke="#2a526e"
            strokeWidth={2}
          />
          {/* Moonlit snow caps along distant peaks */}
          <path
            d={`M95,${ridgeY - 118} L148,${ridgeY - 86} L118,${ridgeY - 80} L96,${ridgeY - 94} L65,${ridgeY - 84} Z`}
            fill="#b6d7e6"
            opacity={snowRimOp}
          />
          <path
            d={`M385,${ridgeY - 136} L448,${ridgeY - 98} L416,${ridgeY - 90} L382,${ridgeY - 106} L344,${ridgeY - 92} Z`}
            fill="#c3e0ed"
            opacity={snowRimOp}
          />
          <path
            d={`M685,${ridgeY - 112} L742,${ridgeY - 80} L708,${ridgeY - 76} L682,${ridgeY - 90} L646,${ridgeY - 78} Z`}
            fill="#b6d7e6"
            opacity={snowRimOp}
          />
          {/* Secondary nearer foothill ridge */}
          <path
            d={`M-280,${ridgeY + 110} Q-90,${ridgeY - 18} 125,${ridgeY + 16} Q340,${ridgeY + 46} 540,${ridgeY - 10} Q760,${ridgeY - 52} 990,${ridgeY + 12} L990,${ridgeY + 520} L-280,${ridgeY + 520} Z`}
            fill="#071524"
            stroke="#1e3c54"
            strokeWidth={2}
          />
        </g>
      )}
    </ParallaxLayer>
  );
};

// Reusable tall Sierra Nevada Pine Tree silhouette (snow-dusted boughs for winter, dark pine for June)
const SierraPine = ({x, y, h = 260, w = 88, fill = '#040e18', stroke = '#1c3b52', snowy = true}) => {
  const tiers = [0.86, 0.71, 0.56, 0.42, 0.28];
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-5.5} y={-h * 0.88} width={11} height={h * 0.88} fill={fill} />
      <polygon
        points={`0,${-h} ${-w * 0.16},${-h * 0.84} ${w * 0.16},${-h * 0.84}`}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.2}
      />
      {tiers.map((t, i) => {
        const ty = -h * t;
        const tw = w * (0.24 + i * 0.165);
        return (
          <g key={i}>
            <path
              d={`M0,${ty - 16} L${-tw},${ty + 18} Q${-tw * 0.45},${ty + 10} 0,${ty + 14} Q${tw * 0.45},${ty + 10} ${tw},${ty + 18} Z`}
              fill={fill}
              stroke={stroke}
              strokeWidth={1.2}
            />
            {snowy && (
              <path
                d={`M0,${ty - 15} L${-tw * 0.82},${ty + 8} Q${-tw * 0.42},${ty + 2} 0,${ty - 2} Q${tw * 0.42},${ty + 2} ${tw * 0.82},${ty + 8} Z`}
                fill="#b8d6e6"
                opacity={0.34}
              />
            )}
          </g>
        );
      })}
    </g>
  );
};

// MID LAYER (0.45x): Dense Sierra pine tree walls flanking a mountain forest road clearing
const MidForestLayer = ({cam, frame, horizonY = 720, snowy = true, showRoadPass = true}) => {
  const mistDrift = Math.sin(frame * 0.032) * 16;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Mid-ground slope */}
      <path
        d={`M-320,${horizonY + 28} Q110,${horizonY - 12} 360,${horizonY + 12} Q620,${horizonY + 34} 1060,${horizonY - 8} L1060,1360 L-320,1360 Z`}
        fill={snowy ? '#0b1e2e' : '#081a24'}
        stroke="#224359"
        strokeWidth={2}
      />

      {/* Winding distant mountain road curving from center pass */}
      {showRoadPass && (
        <path
          d={`M336,${horizonY + 6} Q385,${horizonY + 42} 330,${horizonY + 88} Q265,${horizonY + 135} 360,${horizonY + 190} L445,${horizonY + 190} Q355,${horizonY + 132} 398,${horizonY + 86} Q435,${horizonY + 42} 374,${horizonY + 6} Z`}
          fill={snowy ? '#1b3547' : '#122633'}
          opacity={0.78}
        />
      )}

      {/* Left-hand Sierra pine wall */}
      <SierraPine x={-160} y={horizonY + 48} h={310} w={106} snowy={snowy} />
      <SierraPine x={-48} y={horizonY + 38} h={285} w={98} snowy={snowy} />
      <SierraPine x={62} y={horizonY + 32} h={255} w={88} snowy={snowy} />
      <SierraPine x={156} y={horizonY + 26} h={222} w={76} snowy={snowy} />
      <SierraPine x={238} y={horizonY + 18} h={184} w={64} snowy={snowy} />

      {/* Right-hand Sierra pine wall */}
      <SierraPine x={492} y={horizonY + 20} h={192} w={68} snowy={snowy} />
      <SierraPine x={578} y={horizonY + 28} h={236} w={82} snowy={snowy} />
      <SierraPine x={674} y={horizonY + 36} h={278} w={96} snowy={snowy} />
      <SierraPine x={785} y={horizonY + 44} h={308} w={104} snowy={snowy} />
      <SierraPine x={896} y={horizonY + 48} h={320} w={110} snowy={snowy} />

      {/* Subtle mid-depth forest mist hovering between trunks */}
      <ellipse
        cx={360 + mistDrift}
        cy={horizonY + 36}
        rx={420}
        ry={36}
        fill="url(#nfFogBand)"
        opacity={0.26}
      />
    </ParallaxLayer>
  );
};

// Reusable Turquoise & White 1969 Mercury Montego 2-door Hardtop Coupe
const MercuryMontego1969 = ({
  x = 360,
  y = 890,
  s = 1,
  flip = false,
  headlights = false,
  tailLights = false,
  windowDown = false,
  snowDust = true,
  inSnow = true,
  wheelRot = 0,
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
    {/* Ground contact shadow */}
    <ellipse cx={0} cy={14} rx={216} ry={16} fill="#02060d" opacity={0.76} />

    {/* Optional headlight beam (OFF on abandoned forest car) */}
    {headlights && (
      <polygon points="198,-36 445,-84 445,24 198,-12" fill="url(#nfHeadlight)" opacity={0.86} />
    )}

    {/* Optional taillight glow */}
    {tailLights && (
      <>
        <circle cx={-200} cy={-36} r={26} fill="url(#nfRedGlow)" />
        <rect x={-204} y={-44} width={8} height={18} rx={2} fill={RED} />
      </>
    )}

    {/* Classic 1969 Montego coupe roof & pillars (white/frost top) */}
    <path
      d="M-112,-66 L-70,-116 Q-12,-122 52,-116 L104,-66 Z"
      fill="url(#nfCarRoof)"
      stroke="#587b8f"
      strokeWidth={2.5}
    />

    {/* Dark interior cabin & seat silhouette visible inside windows */}
    <path
      d="M-96,-68 L-62,-108 L44,-108 L88,-68 Z"
      fill="#07121d"
      stroke="#3b5e73"
      strokeWidth={2}
    />
    {/* Rear quarter glass (always closed) */}
    <path d="M-92,-70 L-62,-105 L-18,-105 L-18,-70 Z" fill="#173447" opacity={0.82} />
    <line x1={-76} y1={-100} x2={-56} y2={-74} stroke="#a6d0e3" strokeWidth={3} opacity={0.28} />

    {/* Driver side window: either rolled DOWN showing dark empty seat/steering wheel, or UP */}
    {windowDown ? (
      <g>
        {/* Empty cabin interior + driver headrest + steering wheel silhouette */}
        <path d="M-14,-70 L-14,-105 L42,-105 L82,-70 Z" fill="#040a12" />
        <rect x={-4} y={-95} width={22} height={26} rx={5} fill="#10202e" stroke="#284659" strokeWidth={1.6} />
        <ellipse cx={50} cy={-78} rx={11} ry={14} fill="none" stroke="#476c80" strokeWidth={2.5} />
        {/* Tiny edge of lowered glass at bottom sill */}
        <rect x={-12} y={-72} width={88} height={4} fill="#6ea6bd" opacity={0.48} />
      </g>
    ) : (
      <g>
        <path d="M-14,-70 L-14,-105 L42,-105 L82,-70 Z" fill="#1b3c52" opacity={0.84} />
        <line x1={6} y1={-100} x2={26} y2={-74} stroke="#b8dfed" strokeWidth={4} opacity={0.3} />
        <line x1={22} y1={-100} x2={42} y2={-74} stroke="#b8dfed" strokeWidth={2} opacity={0.22} />
      </g>
    )}
    {/* B-pillar chrome trim */}
    <line x1={-16} y1={-108} x2={-16} y2={-66} stroke="#8fb3c4" strokeWidth={3} />

    {/* Main long turquoise 1969 Mercury Montego body */}
    <path
      d="M-198,-18 L-202,-56 Q-196,-68 -164,-68 L178,-68 Q202,-66 206,-46 L204,-14 Q202,-6 186,-6 L-184,-6 Q-198,-8 -198,-18 Z"
      fill="url(#nfCarTeal)"
      stroke="#5eaec2"
      strokeWidth={2.8}
    />

    {/* Classic 1969 horizontal chrome side body molding & white accent stripe */}
    <line x1={-194} y1={-40} x2={198} y2={-40} stroke={CREAM} strokeWidth={4} opacity={0.76} />
    <line x1={-194} y1={-35} x2={198} y2={-35} stroke="#0a2630" strokeWidth={2} />
    {/* Door panel seam & chrome door handle */}
    <line x1={-28} y1={-66} x2={-28} y2={-10} stroke="#0d313d" strokeWidth={2} />
    <line x1={82} y1={-66} x2={82} y2={-10} stroke="#0d313d" strokeWidth={2} />
    <rect x={-16} y={-54} width={20} height={5} rx={2} fill="#cbe0e8" />

    {/* Chrome side mirror */}
    <path d="M68,-68 L74,-78 L86,-76 L80,-68 Z" fill="#9fc2d1" />

    {/* Front chrome grille & twin round headlights (unlit dark glass when headlights=false) */}
    <rect x={182} y={-56} width={22} height={28} rx={3} fill="#081621" stroke="#8fb3c4" strokeWidth={2} />
    <circle
      cx={194}
      cy={-42}
      r={8}
      fill={headlights ? '#ffeaad' : '#182c38'}
      stroke="#7ca4b5"
      strokeWidth={2}
    />
    {/* Rear red taillight housing (dim when off) */}
    <rect
      x={-203}
      y={-52}
      width={8}
      height={20}
      rx={2}
      fill={tailLights ? RED : '#5e1a24'}
      stroke="#8daab8"
      strokeWidth={1.5}
    />

    {/* Heavy 1969 chrome front & rear bumpers */}
    <rect x={-212} y={-22} width={34} height={14} rx={4} fill="#9eb9c7" stroke="#364f5e" strokeWidth={2} />
    <rect x={178} y={-22} width={36} height={14} rx={4} fill="#9eb9c7" stroke="#364f5e" strokeWidth={2} />

    {/* Optional light winter snow dusting on roof, hood & trunk */}
    {snowDust && (
      <g fill="#d4eaf5" opacity={0.62}>
        <path d="M-70,-116 Q-8,-126 52,-116 Q16,-110 -70,-116 Z" />
        <path d="M98,-68 Q144,-74 190,-66 Q146,-62 98,-68 Z" />
        <path d="M-192,-66 Q-152,-73 -114,-66 Q-152,-61 -192,-66 Z" />
      </g>
    )}

    {/* Wheel arches & vintage 1969 steel wheels with chrome hubcaps */}
    {[-118, 114].map((wx, idx) => (
      <g key={idx} transform={`translate(${wx},-6)`}>
        <path d="M-36,2 A36,36 0 0 1 36,2 Z" fill="#040a12" />
        <g transform={`rotate(${wheelRot})`}>
          <circle cx={0} cy={4} r={27} fill="#0a1017" stroke="#3e5566" strokeWidth={4} />
          <circle cx={0} cy={4} r={19} fill="none" stroke="#b9cfd9" strokeWidth={2} opacity={0.55} />
          <circle cx={0} cy={4} r={13} fill="#7a9eb0" stroke="#182a36" strokeWidth={2.2} />
          <circle cx={0} cy={4} r={5} fill="#dcebf2" />
          {[0, 72, 144, 216, 288].map((ang) => (
            <line
              key={ang}
              x1={0}
              y1={4}
              x2={Math.cos((ang * Math.PI) / 180) * 11}
              y2={4 + Math.sin((ang * Math.PI) / 180) * 11}
              stroke="#1b303d"
              strokeWidth={2}
            />
          ))}
        </g>
      </g>
    ))}

    {/* Optional shallow snow resting cleanly around bottom of tires */}
    {inSnow && (
      <g>
        <path
          d="M-175,24 Q-120,10 -65,24 Q0,18 65,24 Q120,10 180,24 L195,34 L-195,34 Z"
          fill="#224157"
          stroke="#6b9db5"
          strokeWidth={2}
          opacity={0.86}
        />
      </g>
    )}
  </g>
);

// Reusable 1970s Sedan in Snow (for Beat 4 Witness Joseph Schons' stranded car)
const WitnessSedan = ({x = 320, y = 925, s = 1.04, opacity = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
    <ellipse cx={0} cy={14} rx={206} ry={16} fill="#02050a" opacity={0.78} />
    {/* Roof & cabin */}
    <path d="M-108,-64 L-66,-114 L52,-114 L98,-64 Z" fill="#182b3b" stroke="#476a82" strokeWidth={2.5} />
    {/* Subtle warm dim interior dome glow inside frosted windows */}
    <path d="M-88,-68 L-58,-104 L44,-104 L82,-68 Z" fill="#253b4a" stroke="#3c5e73" strokeWidth={2} />
    <ellipse cx={-10} cy={-86} rx={34} ry={14} fill="#ffd98a" opacity={0.18} />
    <line x1={-12} y1={-106} x2={-12} y2={-66} stroke="#4e7085" strokeWidth={3} />

    {/* Main sedan body */}
    <path
      d="M-192,-16 L-194,-56 Q-188,-66 -156,-66 L168,-66 Q192,-64 196,-44 L194,-14 Q192,-6 176,-6 L-176,-6 Q-192,-6 -192,-16 Z"
      fill="#132433"
      stroke="#456880"
      strokeWidth={2.6}
    />
    <line x1={-186} y1={-38} x2={188} y2={-38} stroke="#698da3" strokeWidth={2.5} opacity={0.6} />
    <rect x={-204} y={-22} width={32} height={13} rx={3} fill="#7b96a6" stroke="#2c414f" strokeWidth={2} />
    <rect x={172} y={-22} width={34} height={13} rx={3} fill="#7b96a6" stroke="#2c414f" strokeWidth={2} />
    {/* Unlit headlight & dim rear red reflector */}
    <circle cx={186} cy={-42} r={7.5} fill="#182b38" stroke="#6c8fa3" strokeWidth={2} />
    <rect x={-196} y={-50} width={7} height={18} rx={2} fill="#6e1d27" />
    {/* Snow drift resting on hood & roof */}
    <path d="M-66,-114 Q-6,-125 52,-114 Q-6,-108 -66,-114 Z" fill="#cde3f0" opacity={0.58} />
    <path d="M94,-66 Q142,-74 186,-64 Q142,-60 94,-66 Z" fill="#cde3f0" opacity={0.52} />

    {/* Wheels in snow bank */}
    {[-112, 108].map((wx, idx) => (
      <g key={idx} transform={`translate(${wx},-6)`}>
        <path d="M-34,2 A34,34 0 0 1 34,2 Z" fill="#040a12" />
        <circle cx={0} cy={4} r={25} fill="#0a1017" stroke="#3a5061" strokeWidth={4} />
        <circle cx={0} cy={4} r={12} fill="#5e7c8c" stroke="#182a36" strokeWidth={2} />
      </g>
    ))}
    <path
      d="M-185,22 Q-110,6 -42,22 Q20,14 96,20 Q145,8 192,24 L205,36 L-205,36 Z"
      fill="#1b3547"
      stroke="#59869e"
      strokeWidth={2}
      opacity={0.9}
    />
  </g>
);

// Clean anatomically correct distant adult male silhouette (strictly 2 arms + 2 legs)
const ManSilhouette = ({
  x = 0,
  y = 0,
  s = 0.56,
  armL = 14,
  armR = -14,
  stride = 0,
  fill = '#07121e',
  stroke = 'rgba(173,212,230,0.5)',
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
    <ellipse cx={0} cy={5} rx={30} ry={7} fill="#02060d" opacity={0.52} />
    {/* Two distinct legs */}
    <g transform={`translate(-10,-88) rotate(${stride})`}>
      <rect x={-7.5} y={0} width={15} height={84} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
      <ellipse cx={3} cy={86} rx={12} ry={5} fill="#03070e" stroke={stroke} strokeWidth={1.8} />
    </g>
    <g transform={`translate(10,-88) rotate(${-stride})`}>
      <rect x={-7.5} y={0} width={15} height={84} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
      <ellipse cx={3} cy={86} rx={12} ry={5} fill="#03070e" stroke={stroke} strokeWidth={1.8} />
    </g>

    {/* Left arm */}
    <g transform={`translate(-22,-154) rotate(${armL})`}>
      <rect x={-6.5} y={0} width={13} height={64} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
      <circle cx={0} cy={66} r={5.5} fill="#101f2e" stroke={stroke} strokeWidth={1.6} />
    </g>
    {/* Right arm */}
    <g transform={`translate(22,-154) rotate(${armR})`}>
      <rect x={-6.5} y={0} width={13} height={64} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
      <circle cx={0} cy={66} r={5.5} fill="#101f2e" stroke={stroke} strokeWidth={1.6} />
    </g>

    {/* Winter jacket torso */}
    <path d="M-24,-162 Q0,-170 24,-162 L23,-82 L-23,-82 Z" fill={fill} stroke={stroke} strokeWidth={2.4} />

    {/* Neck & head */}
    <rect x={-5.5} y={-176} width={11} height={15} fill={fill} />
    <circle cx={0} cy={-194} r={19} fill={fill} stroke={stroke} strokeWidth={2.4} />
  </g>
);

// Respectful distant group of the five friends walking together toward the coupe
const FiveFriendsWalking = ({x = 260, y = 890, s = 0.48, frame = 0, walking = true, opacity = 1}) => {
  const members = [
    {dx: -108, dy: 2, sc: 0.98, ph: 0.0},
    {dx: -56, dy: -2, sc: 0.94, ph: 1.1},
    {dx: -2, dy: 3, sc: 1.04, ph: 2.2},
    {dx: 52, dy: -1, sc: 0.96, ph: 3.3},
    {dx: 104, dy: 2, sc: 1.0, ph: 4.4},
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {members.map((m, idx) => {
        const step = walking ? Math.sin(frame * 0.13 + m.ph) * 12 : 0;
        const bob = walking ? Math.abs(Math.sin(frame * 0.13 + m.ph)) * -2.2 : 0;
        return (
          <ManSilhouette
            key={idx}
            x={m.dx}
            y={m.dy + bob}
            s={m.sc}
            armL={12 + step * 0.6}
            armR={-12 - step * 0.6}
            stride={step}
          />
        );
      })}
    </g>
  );
};

// FOREGROUND LAYER (1.72x blurred framing + 1.95x drifting mountain fog & gentle slow snow)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'forest', // 'forest' | 'town' | 'thaw' | 'archive'
  fogOpacity = 0.24,
  fogY = 800,
  snowCount = 34,
}) => {
  const fogX1 = -340 + ((frame * 1.24) % 1560);
  const fogX2 = -340 + ((frame * 0.86 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 1.02 + 420) % 1560);
  const sway = Math.sin(frame * 0.032) * 8;

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.92}>
          {(mode === 'forest' || mode === 'thaw') && (
            <g>
              {/* Overhanging dark blurred pine boughs framing upper corners */}
              <path
                d={`M-280,-120 L210,-120 Q115,${24 + sway * 0.4} -40,${112 + sway * 0.5} L-280,165 Z`}
                fill="#02070f"
                opacity={0.9}
              />
              <path
                d={`M1000,-120 L520,-120 Q615,${28 - sway * 0.4} 770,${116 - sway * 0.5} L1000,168 Z`}
                fill="#02070f"
                opacity={0.9}
              />
              {/* Blurred pine trunks along outer frame edges */}
              <rect x={-136} y={-120} width={86} height={1540} fill="#02060d" opacity={0.86} />
              <rect x={770} y={-120} width={86} height={1540} fill="#02060d" opacity={0.86} />
              {/* Lower snowbanks / forest floor framing edges */}
              <path
                d="M-320,1500 L-320,1045 Q-120,990 10,1065 Q95,1115 168,1500 Z"
                fill="#030811"
              />
              <path
                d="M1040,1500 L1040,1035 Q850,985 715,1060 Q625,1115 552,1500 Z"
                fill="#030811"
              />
            </g>
          )}
          {mode === 'town' && (
            <g>
              <rect x={-106} y={-120} width={66} height={1540} fill="#02060e" opacity={0.78} />
              <rect x={760} y={-120} width={66} height={1540} fill="#02060e" opacity={0.78} />
              <path d="M-320,1500 L-320,1110 L170,1162 L215,1500 Z" fill="#02060e" />
              <path d="M1040,1500 L1040,1110 L550,1162 L505,1500 Z" fill="#02060e" />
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

      {/* Mountain fog & gentle drifting snow crossing in front of subject (1.95x depth) */}
      {(fogOpacity > 0.01 || snowCount > 0) && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          {fogOpacity > 0.01 && (
            <g filter="url(#nfFogSoft)">
              <ellipse cx={fogX1} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
              <ellipse cx={fogX1 - 1560} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
              <ellipse cx={fogX2} cy={fogY + 122} rx={400} ry={56} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
              <ellipse cx={fogX2 - 1560} cy={fogY + 122} rx={400} ry={56} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
              <ellipse cx={fogX3} cy={fogY - 94} rx={280} ry={34} fill="url(#nfFogBand)" opacity={fogOpacity * 0.6} />
            </g>
          )}
          {snowCount > 0 && (
            <g fill="#e4f3fa">
              {Array.from({length: snowCount}).map((_, i) => {
                const speed = 1.05 + rnd(i, 31) * 1.45;
                const sx = ((rnd(i, 32) * 1040 - 160 + Math.sin(frame * 0.025 + i * 1.7) * 22) + 1040) % 1040 - 160;
                const sy = ((rnd(i, 33) * 1440 + frame * speed) % 1440) - 80;
                const r = 1.5 + rnd(i, 34) * 2.5;
                const sop = 0.22 + rnd(i, 35) * 0.42;
                return <circle key={i} cx={sx} cy={sy} r={r} opacity={sop} />;
              })}
            </g>
          )}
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
// BEAT 1 (0 - 5.7s | frames 0 - 170): HOOK
// Empty turquoise 1969 coupe on snowy forest road, headlights off,
// THE EMPTY CAR big title, five sets of footprints fading into snow.
// Camera: Left-to-right pan (-54 -> +54), gentle upward tilt (+16 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [160, 170], [1, 0], clamp);
  const cam = makeCam(frame, 0, 170, -54, 54, 16, -14, -0.02, 0.09);

  const titleIn = interpolate(frame, [8, 32], [0, 1], clamp);
  const titleScale = interpolate(frame, [8, 36], [1.14, 1], clamp);
  const subIn = interpolate(frame, [30, 56], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={545} orbY={370} orbR={62} mode="winter" ridgeY={670} />
        <MidForestLayer cam={cam} frame={frame} horizonY={690} snowy showRoadPass />

        {/* Main layer (1.0x): Snowy forest road, empty turquoise 1969 coupe (headlights OFF), 5 footprint trails */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Snowy forest floor & roadbed */}
          <path
            d="M-320,765 Q120,742 380,758 Q720,778 1060,746 L1060,1360 L-320,1360 Z"
            fill="url(#nfSnowGround)"
            stroke="#36627a"
            strokeWidth={3}
          />
          {/* Winding shallow-snow forest track */}
          <path
            d="M210,752 Q360,825 275,935 Q185,1055 245,1260 L585,1260 Q495,1060 545,930 Q585,825 470,754 Z"
            fill="url(#nfSnowRoad)"
            opacity={0.86}
          />
          {/* Faint tire ruts stopping where the coupe was left */}
          <path d="M278,1220 Q262,1080 310,945" fill="none" stroke="#081421" strokeWidth={12} opacity={0.45} />
          <path d="M452,1220 Q426,1080 462,945" fill="none" stroke="#081421" strokeWidth={12} opacity={0.45} />

          {/* Empty turquoise 1969 Mercury Montego coupe parked on snowy road, headlights OFF */}
          <MercuryMontego1969
            x={365}
            y={892}
            s={1.06}
            headlights={false}
            tailLights={false}
            windowDown
            snowDust
            inSnow
          />

          {/* Five sets of footprints leaving the empty car and fading into the dark snow */}
          {[
            {bx: 195, dirX: -8, delay: 0},
            {bx: 278, dirX: -4, delay: 10},
            {bx: 360, dirX: 2, delay: 20},
            {bx: 444, dirX: 7, delay: 30},
            {bx: 525, dirX: 11, delay: 40},
          ].map((trail, tIdx) => (
            <g key={tIdx}>
              {Array.from({length: 7}).map((_, step) => {
                const fx = trail.bx + step * trail.dirX + (step % 2 ? -5 : 5);
                const fy = 955 + step * 30;
                const distFade = 1 - step * 0.1;
                const animFade = interpolate(
                  frame,
                  [28 + step * 10 + trail.delay, 148 + trail.delay],
                  [0.82, 0.14],
                  clamp
                );
                return (
                  <g
                    key={step}
                    transform={`translate(${fx},${fy}) rotate(${trail.dirX * 1.4 + (step % 2 ? -6 : 8)})`}
                    opacity={animFade * distFade}
                  >
                    <ellipse cx={0} cy={0} rx={5.5} ry={10.5} fill="#071320" stroke="#3c6780" strokeWidth={1.1} />
                  </g>
                );
              })}
            </g>
          ))}
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="forest" fogOpacity={0.28} fogY={805} snowCount={40} />

        <DateStamp line1="FEB 28, 1978" line2="PLUMAS NATIONAL FOREST" />

        {/* Big Title: THE EMPTY CAR */}
        <g transform={`translate(360,286) scale(${titleScale}) translate(-360,-286)`} opacity={titleIn}>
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
            THE EMPTY CAR
          </text>
        </g>
        <text
          x={360}
          y={336}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={23}
          letterSpacing={3}
          fill={CREAM}
          opacity={subIn}
        >
          YUBA COUNTY FIVE • FEBRUARY 1978
        </text>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (5.2 - 25.7s | frames 155 - 770): GAME NIGHT
// Part A (155-555): Basketball arena exterior at night, five silhouettes walking to car,
// name cards BILL / JACK / TED / JACK / GARY.
// Part B (535-770): Small market storefront (Behr's Market), text HOME AFTER THE GAME.
// DateStamp: 24 FEBRUARY 1978 / CHICO, CALIFORNIA
// Camera: Right-to-left pan (+56 -> -56), downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2GameNight = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 155, 168, 760, 770);
  const cam = makeCam(frame, 155, 770, 56, -56, -12, 14, 0, 0.08);

  // Internal smooth crossfade: Basketball Arena (Part A) -> Behr's Market (Part B)
  const arenaOp = interpolate(frame, [535, 568], [1, 0], clamp);
  const marketOp = interpolate(frame, [530, 564], [0, 1], clamp);

  // Five friends walking peacefully from arena doors toward the turquoise coupe
  const walkX = interpolate(frame, [175, 520], [165, 375], clamp);

  // Five archival name cards synchronized to narration (Bill f277, Jack f314, Ted f343, Jack f370, Gary f403)
  const cardsFadeOut = interpolate(frame, [510, 536], [1, 0], clamp);
  const c1 = interpolate(frame, [268, 286], [0, 1], clamp) * cardsFadeOut;
  const c2 = interpolate(frame, [306, 324], [0, 1], clamp) * cardsFadeOut;
  const c3 = interpolate(frame, [336, 354], [0, 1], clamp) * cardsFadeOut;
  const c4 = interpolate(frame, [364, 382], [0, 1], clamp) * cardsFadeOut;
  const c5 = interpolate(frame, [396, 414], [0, 1], clamp) * cardsFadeOut;
  const floatY = Math.sin(frame * 0.045) * 3;

  // Text callouts
  const gatorsBadgeIn = fadeWin(frame, 185, 210, 260, 282);
  const homeAfterTextIn = interpolate(frame, [560, 588], [0, 1], clamp);

  // Coupe gently arriving outside Behr's Market
  const marketCarT = interpolate(frame, [538, 632], [0, 1], clamp);
  const marketCarEase = 1 - Math.pow(1 - marketCarT, 2.2);
  const marketCarX = interpolate(marketCarEase, [0, 1], [120, 358], clamp);
  const marketWheelRot = marketCarEase * 360;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={565} orbY={215} orbR={48} mode="winter" ridgeY={720} />

        {/* ==================== PART A: BASKETBALL ARENA EXTERIOR ==================== */}
        {frame < 574 && (
          <g opacity={arenaOp}>
            {/* Mid layer (0.45x): Chico winter trees & campus skyline */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <rect x={-320} y={710} width={1380} height={640} fill="#071321" />
              <SierraPine x={-110} y={735} h={245} w={86} snowy={false} />
              <SierraPine x={25} y={732} h={225} w={80} snowy={false} />
              <SierraPine x={695} y={732} h={235} w={82} snowy={false} />
              <SierraPine x={820} y={738} h={260} w={92} snowy={false} />
              {/* Stadium floodlight towers in background */}
              {[135, 585].map((tx, idx) => (
                <g key={idx} transform={`translate(${tx},580)`}>
                  <line x1={0} y1={140} x2={0} y2={-42} stroke="#315269" strokeWidth={5} />
                  <rect x={-22} y={-54} width={44} height={14} rx={2} fill="#183042" stroke="#5c849c" strokeWidth={2} />
                  <circle cx={0} cy={-47} r={62} fill="url(#nfLampPool)" opacity={0.72} />
                  <circle cx={-12} cy={-47} r={4} fill="#ffe9a6" />
                  <circle cx={0} cy={-47} r={4} fill="#ffe9a6" />
                  <circle cx={12} cy={-47} r={4} fill="#ffe9a6" />
                </g>
              ))}
            </ParallaxLayer>

            {/* Main layer (1.0x): Basketball Arena Exterior, Marquee, Five Friends Walking to Coupe */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              {/* Night asphalt parking lot */}
              <rect x={-320} y={850} width={1380} height={490} fill="url(#nfRoadGrad)" />
              <line x1={-320} y1={852} x2={1060} y2={852} stroke="#3c5e75" strokeWidth={3} />
              {/* Parking stall lines */}
              {[-180, -40, 100, 240, 380, 520, 660, 800].map((px, idx) => (
                <line key={idx} x1={px} y1={872} x2={px - 28} y2={955} stroke="#2b485c" strokeWidth={3} opacity={0.55} />
              ))}

              {/* Basketball Arena Exterior Facade (Chico State / Acker Gym) */}
              <g transform="translate(360,722)">
                {/* Main arched gymnasium roof & brick body */}
                <path
                  d="M-310,-65 Q0,-152 310,-65 L310,128 L-310,128 Z"
                  fill="#0f2133"
                  stroke="#3a5e78"
                  strokeWidth={3.5}
                />
                {/* Vertical architectural concrete pilasters */}
                {[-260, -170, -80, 80, 170, 260].map((px, idx) => (
                  <rect key={idx} x={px - 8} y={-62} width={16} height={190} fill="#162e42" stroke="#2c4e66" strokeWidth={1.5} />
                ))}
                {/* Glowing upper clerestory gym windows */}
                {[-235, -145, 115, 205].map((wx, idx) => (
                  <rect key={idx} x={wx} y={-44} width={48} height={36} rx={3} fill="url(#nfShopGlow)" opacity={0.68} />
                ))}

                {/* Lit Arena Entrance Canopy & Marquee */}
                <rect x={-168} y={-28} width={336} height={64} rx={5} fill="#081422" stroke={GOLD} strokeWidth={3} />
                <text x={0} y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={CREAM} letterSpacing={2}>
                  CHICO STATE ARENA
                </text>
                <text x={0} y={24} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={15} fill={GOLD} letterSpacing={2}>
                  UC DAVIS vs CHICO STATE
                </text>

                {/* Double glowing entrance doors */}
                <rect x={-96} y={42} width={192} height={86} fill="url(#nfShopGlow)" stroke="#5b8199" strokeWidth={3} />
                <line x1={-32} y1={42} x2={-32} y2={128} stroke="#102133" strokeWidth={4} />
                <line x1={32} y1={42} x2={32} y2={128} stroke="#102133" strokeWidth={4} />
                {/* Warm sidewalk spill light */}
                <polygon points="-108,128 108,128 185,205 -185,205" fill="#ffd98a" opacity={0.14} />
              </g>

              {/* Jack Madruga's parked turquoise 1969 coupe waiting on right side */}
              <MercuryMontego1969
                x={545}
                y={916}
                s={0.94}
                headlights={false}
                tailLights
                windowDown={false}
                snowDust={false}
                inSnow={false}
              />

              {/* Five respectful distant silhouettes walking together toward the coupe */}
              <FiveFriendsWalking x={walkX} y={918} s={0.46} frame={frame} walking />
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="town" fogOpacity={0.2} fogY={830} snowCount={14} />

            {/* Early sub-beat heading */}
            <g opacity={gatorsBadgeIn}>
              <BigText y={248} text="GATEWAY GATORS" size={40} color={GOLD} />
              <BigText y={296} text="BASKETBALL GAME NIGHT" size={30} color={CREAM} />
            </g>

            {/* Five Archival Name Cards (BILL / JACK / TED / JACK / GARY) */}
            <g transform={`translate(0,${floatY})`}>
              {[
                {first: 'BILL', last: 'STERLING', x: 142, y: 392, rot: -1.6, opCard: c1},
                {first: 'JACK', last: 'HUETT', x: 360, y: 386, rot: 0, opCard: c2},
                {first: 'TED', last: 'WEIHER', x: 578, y: 392, rot: 1.6, opCard: c3},
                {first: 'JACK', last: 'MADRUGA', x: 248, y: 556, rot: -1.2, opCard: c4},
                {first: 'GARY', last: 'MATHIAS', x: 472, y: 556, rot: 1.2, opCard: c5},
              ].map((p, idx) => (
                <g
                  key={idx}
                  transform={`translate(${p.x},${p.y}) rotate(${p.rot})`}
                  opacity={p.opCard}
                >
                  <rect x={-90} y={-68} width={188} height={142} rx={7} fill="#02060d" opacity={0.72} />
                  <rect x={-94} y={-72} width={188} height={142} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.2} />
                  <rect x={-94} y={-72} width={188} height={30} rx={3} fill="#102233" />
                  <text x={0} y={-52} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={13} fill={GOLD} letterSpacing={2}>
                    YUBA COUNTY
                  </text>
                  <text x={0} y={4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill="#122030" letterSpacing={2}>
                    {p.first}
                  </text>
                  <line x1={-66} y1={20} x2={66} y2={20} stroke="#b8ae9c" strokeWidth={2} />
                  <text x={0} y={48} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={RED} letterSpacing={1.8}>
                    {p.last}
                  </text>
                </g>
              ))}
            </g>
          </g>
        )}

        {/* ==================== PART B: BEHR'S MARKET STOREFRONT ==================== */}
        {frame >= 524 && (
          <g opacity={marketOp}>
            {/* Mid layer (0.45x): Chico night street & neighboring rooftops */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <rect x={-320} y={660} width={1380} height={700} fill="#081421" />
              <rect x={-260} y={510} width={320} height={390} fill="#0b1a29" stroke="#223e54" strokeWidth={2.5} />
              <rect x={660} y={525} width={360} height={375} fill="#0b1a29" stroke="#223e54" strokeWidth={2.5} />
              <SierraPine x={-130} y={555} h={210} w={78} snowy={false} />
              <SierraPine x={820} y={560} h={220} w={82} snowy={false} />
            </ParallaxLayer>

            {/* Main layer (1.0x): Behr's Market small storefront at night + parked turquoise coupe */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              <rect x={-320} y={910} width={1380} height={460} fill="url(#nfRoadGrad)" />
              <rect x={-320} y={880} width={1380} height={46} fill="#152838" stroke="#36576e" strokeWidth={2.5} />
              <polygon points="155,880 565,880 650,1045 70,1045" fill="#ffd98a" opacity={0.14} />

              {/* Behr's Market Night Storefront */}
              <g transform="translate(360,704)">
                <rect x={-258} y={-216} width={516} height={392} fill="#102233" stroke="#3c627a" strokeWidth={3.5} />
                <rect x={-270} y={-230} width={540} height={22} rx={3} fill="#1a354a" stroke="#537f9c" strokeWidth={2.5} />

                {/* Vintage Market Fascia Sign */}
                <rect x={-240} y={-194} width={480} height={64} rx={4} fill="#091524" stroke={GOLD} strokeWidth={3} />
                <text x={0} y={-158} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={CREAM} letterSpacing={3}>
                  BEHR&apos;S MARKET
                </text>
                <text x={0} y={-137} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill={GOLD} letterSpacing={2.5}>
                  GROCERIES • SNACKS • CLOSES 10 PM
                </text>

                {/* Slanted store canopy */}
                <polygon points="-266,-118 266,-118 286,-72 -286,-72" fill="#17384d" stroke="#52829c" strokeWidth={2.5} />
                {Array.from({length: 9}).map((_, i) => (
                  <polygon
                    key={i}
                    points={`${-254 + i * 58},-118 ${-226 + i * 58},-118 ${-240 + i * 58},-72 ${-272 + i * 58},-72`}
                    fill={i % 2 === 0 ? '#8c2634' : CREAM}
                    opacity={i % 2 === 0 ? 0.68 : 0.4}
                  />
                ))}

                {/* Glowing Market Display Window */}
                <rect x={-232} y={-50} width={296} height={176} rx={4} fill="url(#nfShopGlow)" stroke="#5b8199" strokeWidth={4} />
                {/* Grocery shelves visible inside */}
                <line x1={-224} y1={14} x2={56} y2={14} stroke="#36281c" strokeWidth={4} />
                <line x1={-224} y1={68} x2={56} y2={68} stroke="#36281c" strokeWidth={4} />
                {[-196, -158, -120, -82, -44, -6, 26].map((sx, idx) => (
                  <g key={idx}>
                    <rect x={sx} y={-12} width={24} height={26} rx={2} fill={idx % 2 ? '#b87e3c' : '#2a6b7d'} opacity={0.8} />
                    <rect x={sx + 2} y={40} width={20} height={28} rx={2} fill={idx % 3 ? '#9e3843' : '#c9a148'} opacity={0.8} />
                  </g>
                ))}
                {/* Window closing-time poster */}
                <rect x={-216} y={-38} width={88} height={34} rx={3} fill="#0e1e2e" stroke={RED} strokeWidth={2} />
                <text x={-172} y={-17} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={GOLD}>
                  10:00 PM
                </text>

                {/* Market Glass Door */}
                <rect x={88} y={-50} width={144} height={226} rx={3} fill="#0c1d2e" stroke="#5b8199" strokeWidth={4} />
                <rect x={104} y={-34} width={112} height={128} rx={2} fill="url(#nfShopGlow)" opacity={0.76} />
                <rect x={132} y={10} width={56} height={24} rx={3} fill="#102030" stroke={RED} strokeWidth={2} />
                <text x={160} y={27} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={GOLD}>
                  OPEN
                </text>
                <rect x={96} y={102} width={8} height={26} rx={3} fill={GOLD} />
                <rect x={-232} y={130} width={296} height={46} fill="#142d40" stroke="#3c627a" strokeWidth={2.5} />
              </g>

              {/* Turquoise coupe parked curbside outside Behr's Market */}
              <MercuryMontego1969
                x={marketCarX}
                y={952}
                s={1.02}
                headlights
                tailLights
                windowDown={false}
                snowDust={false}
                inSnow={false}
                wheelRot={marketWheelRot}
              />
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="town" fogOpacity={0.18} fogY={835} snowCount={12} />

            {/* Beat 2 closing text: HOME AFTER THE GAME */}
            <g opacity={homeAfterTextIn}>
              <BigText y={248} text="HOME AFTER THE GAME" size={40} color={GOLD} />
              <BigText y={294} text="TOURNAMENT NEXT MORNING" size={26} color={CREAM} />
            </g>
          </g>
        )}

        <DateStamp line1="24 FEBRUARY 1978" line2="CHICO, CALIFORNIA" />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (25.2 - 52.3s | frames 755 - 1570): CAR FOUND
// Part A (755-1165): Winding mountain road map line going wrong way (70 miles from Chico),
// insert yuba-sim.jpg as framed photo card mid-beat (f975-1195), text THE WRONG WAY HOME.
// Part B (1145-1570): Car in shallow snow window down, cards UNLOCKED / QUARTER TANK / ENGINE RAN.
// Camera: Diagonal push-in Left-to-Right (-42 -> +46), upward tilt (+18 -> -16), dolly-in (-0.03 -> +0.10)
// ============================================================================
const Scene3CarFound = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 755, 768, 1560, 1570);
  const cam = makeCam(frame, 755, 1570, -42, 46, 18, -16, -0.03, 0.1);

  // Smooth internal crossfade between Part A (Wrong-Way Mountain Map) and Part B (Car in Shallow Snow)
  const mapPartOp = interpolate(frame, [1142, 1176], [1, 0], clamp);
  const carPartOp = interpolate(frame, [1138, 1172], [0, 1], clamp);

  // Animated route line drawing up Oroville-Quincy Road the wrong way
  const routeDraw = interpolate(frame, [785, 965], [0, 1], clamp);
  const dashTotal = 460;

  // Framed evidence photo card (yuba-sim.jpg) mid-beat (f968 - f1178)
  const photoOp = fadeWin(frame, 968, 994, 1148, 1176);
  const photoZoom = 1.02 + interpolate(frame, [968, 1176], [0, 0.08], clamp);
  const photoPanY = interpolate(frame, [968, 1176], [-6, 10], clamp);

  // Wrong-way headline
  const wrongWayIn = fadeWin(frame, 885, 912, 1142, 1168);

  // Part B inspection cards: UNLOCKED (f1152), QUARTER TANK (f1215), ENGINE RAN (f1380)
  const card1In = interpolate(frame, [1152, 1176], [0, 1], clamp);
  const card2In = interpolate(frame, [1214, 1238], [0, 1], clamp);
  const card3In = interpolate(frame, [1372, 1396], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;
  const carStatusTitleIn = interpolate(frame, [1174, 1200], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={550} orbY={210} orbR={50} mode="winter" ridgeY={680} />
        <MidForestLayer cam={cam} frame={frame} horizonY={700} snowy showRoadPass />

        {/* ==================== PART A: WINDING MOUNTAIN ROAD MAP ==================== */}
        {frame < 1182 && (
          <g opacity={mapPartOp}>
            {/* Main layer (1.0x): Archival Topographic Route Map showing wrong-way 70-mile mountain detour */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              <g transform="translate(360,642) rotate(-1.1)">
                <rect x={-292} y={-278} width={600} height={572} rx={12} fill="#02060d" opacity={0.78} />
                <rect x={-300} y={-286} width={600} height={572} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={5} />
                {/* Header bar */}
                <rect x={-300} y={-286} width={600} height={54} rx={4} fill="#102030" />
                <text x={0} y={-251} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={GOLD} letterSpacing={2.5}>
                  SIERRA NEVADA • ROUTE RECONSTRUCTION
                </text>

                {/* Topographic map interior */}
                <rect x={-276} y={-216} width={552} height={476} rx={4} fill="#e3dac8" stroke="#9e9482" strokeWidth={2} />

                {/* Subtle contour elevation lines in Plumas National Forest (upper right) */}
                <g fill="none" stroke="#b8ae99" strokeWidth={1.8} opacity={0.8}>
                  <path d="M-20,-212 Q65,-130 140,-155 Q210,-180 272,-115" />
                  <path d="M25,-212 Q105,-105 185,-122 Q245,-135 272,-65" />
                  <path d="M68,-212 Q140,-75 225,-72 L272,-20" />
                  <path d="M-272,-120 L272,-120" strokeDasharray="4 8" opacity={0.45} />
                  <path d="M-272,20 L272,20" strokeDasharray="4 8" opacity={0.45} />
                  <path d="M-272,160 L272,160" strokeDasharray="4 8" opacity={0.45} />
                </g>

                {/* Forest shaded zone (upper right) */}
                <path
                  d="M40,-216 L276,-216 L276,20 Q175,-20 115,-85 Q65,-138 40,-216 Z"
                  fill="#295266"
                  opacity={0.18}
                />
                <text x={156} y={-178} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill="#1d4254">
                  PLUMAS NAT. FOREST
                </text>
                <text x={156} y={-158} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={13} fill="#365c6e">
                  ELEV. 4,400 FT • SNOW
                </text>

                {/* Expected straight route SOUTH to Yuba City (Home) — muted dashed */}
                <path
                  d="M-162,-28 L-152,195"
                  fill="none"
                  stroke="#365e73"
                  strokeWidth={4.5}
                  strokeDasharray="10 8"
                  opacity={0.78}
                />
                <polygon points="-152,208 -162,188 -142,188" fill="#365e73" opacity={0.85} />
                <text x={-136} y={110} fontFamily={MONO} fontWeight={900} fontSize={14} fill="#25485c">
                  WAY HOME
                </text>
                <text x={-136} y={128} fontFamily={MONO} fontWeight={700} fontSize={13} fill="#3e5f73">
                  (SOUTH • HWY 99)
                </text>

                {/* Actual winding mountain route going WRONG WAY (Chico -> Oroville-Quincy Rd -> Plumas) */}
                <path
                  d="M-162,-28 Q-95,38 -36,12 Q18,-12 46,-56 Q72,-96 118,-78 Q162,-62 194,-114"
                  fill="none"
                  stroke={RED}
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeDasharray={dashTotal}
                  strokeDashoffset={dashTotal * (1 - routeDraw)}
                />

                {/* Map pins: CHICO, YUBA CITY, CAR FOUND */}
                <g transform="translate(-162,-28)">
                  <circle r={9} fill="#102030" stroke={GOLD} strokeWidth={3} />
                  <text x={-14} y={-16} fontFamily={MONO} fontWeight={900} fontSize={17} fill="#102030">
                    CHICO
                  </text>
                  <text x={-14} y={-34} fontFamily={MONO} fontWeight={700} fontSize={12} fill="#465666">
                    10:00 PM
                  </text>
                </g>

                <g transform="translate(-152,216)">
                  <circle r={8} fill="#2b556b" stroke={CREAM} strokeWidth={2.5} />
                  <text x={16} y={6} fontFamily={MONO} fontWeight={900} fontSize={16} fill="#1c3b4d">
                    YUBA CITY (HOME)
                  </text>
                </g>

                <g transform="translate(194,-114)" opacity={interpolate(frame, [910, 945], [0, 1], clamp)}>
                  <circle r={18} fill={RED} opacity={0.22} />
                  <circle r={9} fill={RED} stroke={CREAM} strokeWidth={2.5} />
                  <rect x={-108} y={18} width={174} height={46} rx={4} fill="#102030" stroke={RED} strokeWidth={2.5} />
                  <text x={-21} y={38} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={GOLD}>
                    CAR FOUND • 70 MI
                  </text>
                  <text x={-21} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill={CREAM}>
                    OROVILLE-QUINCY RD
                  </text>
                </g>

                {/* Compass rose bottom right */}
                <g transform="translate(226,204)">
                  <circle r={24} fill="none" stroke="#5c564a" strokeWidth={2} />
                  <polygon points="0,-20 5,0 0,20 -5,0" fill="#182433" />
                  <text x={0} y={-28} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill="#182433">N</text>
                </g>
              </g>
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="forest" fogOpacity={0.22} fogY={825} snowCount={28} />
            <BigText y={248} text="THE WRONG WAY HOME" size={42} color={GOLD} opacity={wrongWayIn} />
          </g>
        )}

        {/* ==================== PART B: CAR IN SHALLOW SNOW + INSPECTION CARDS ==================== */}
        {frame >= 1132 && (
          <g opacity={carPartOp}>
            {/* Main layer (1.0x): Turquoise 1969 coupe in shallow snow, driver window rolled down */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              <path
                d="M-320,762 Q130,740 390,758 Q720,776 1060,746 L1060,1360 L-320,1360 Z"
                fill="url(#nfSnowGround)"
                stroke="#36627a"
                strokeWidth={3}
              />
              <path
                d="M170,754 Q330,830 250,945 Q170,1065 235,1260 L600,1260 Q510,1060 560,938 Q595,828 480,754 Z"
                fill="url(#nfSnowRoad)"
                opacity={0.86}
              />

              {/* Turquoise 1969 Mercury Montego in shallow snow, driver's window visibly down */}
              <MercuryMontego1969
                x={365}
                y={892}
                s={1.12}
                headlights={false}
                tailLights={false}
                windowDown
                snowDust
                inSnow
              />

              {/* Subtle callout leader pointing to rolled-down window */}
              <g opacity={interpolate(frame, [1170, 1196], [0, 1], clamp)}>
                <line x1={392} y1={794} x2={492} y2={740} stroke={GOLD} strokeWidth={2.5} strokeDasharray="6 4" />
                <circle cx={392} cy={794} r={5} fill={GOLD} />
                <rect x={492} y={718} width={174} height={36} rx={4} fill="#0c1b2b" stroke={GOLD} strokeWidth={2} />
                <text x={579} y={741} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={15} fill={CREAM} letterSpacing={1.5}>
                  WINDOW DOWN
                </text>
              </g>
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="forest" fogOpacity={0.24} fogY={815} snowCount={34} />

            {/* Beat 3 Part B header */}
            <g opacity={carStatusTitleIn}>
              <BigText y={248} text="NO DAMAGE • NO SCRATCHES" size={35} color={CREAM} />
              <BigText y={294} text="EASILY PUSHED FREE" size={32} color={GOLD} />
            </g>

            {/* Three Archival Inspection Cards: UNLOCKED / QUARTER TANK / ENGINE RAN */}
            <g transform={`translate(0,${floatY})`}>
              {[
                {
                  top: 'DOORS',
                  line1: 'UNLOCKED',
                  line2: 'WINDOW DOWN',
                  x: 136,
                  rot: -1.6,
                  opCard: card1In,
                  accent: RED,
                },
                {
                  top: 'FUEL GAUGE',
                  line1: 'QUARTER TANK',
                  line2: 'OF GAS LEFT',
                  x: 360,
                  rot: 0,
                  opCard: card2In,
                  accent: GOLD,
                },
                {
                  top: 'IGNITION',
                  line1: 'ENGINE RAN',
                  line2: 'WHEN HOTWIRED',
                  x: 584,
                  rot: 1.6,
                  opCard: card3In,
                  accent: TEAL,
                },
              ].map((c, idx) => (
                <g
                  key={idx}
                  transform={`translate(${c.x},448) rotate(${c.rot})`}
                  opacity={c.opCard}
                >
                  <rect x={-96} y={-86} width={200} height={178} rx={8} fill="#02060d" opacity={0.76} />
                  <rect x={-100} y={-90} width={200} height={178} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.2} />
                  <rect x={-100} y={-90} width={200} height={34} rx={3} fill="#102233" />
                  <text x={0} y={-68} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill={GOLD} letterSpacing={1.8}>
                    {c.top}
                  </text>
                  <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill="#111f2e" letterSpacing={1}>
                    {c.line1}
                  </text>
                  <line x1={-72} y1={14} x2={72} y2={14} stroke="#b8ae9c" strokeWidth={2} />
                  <rect x={-78} y={28} width={156} height={36} rx={4} fill="#102030" stroke={c.accent} strokeWidth={2} />
                  <text x={0} y={51} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={CREAM} letterSpacing={1}>
                    {c.line2}
                  </text>
                </g>
              ))}
            </g>
          </g>
        )}

        <DateStamp line1="28 FEBRUARY 1978" line2="OROVILLE-QUINCY ROAD" />
        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (yuba-sim.jpg, cream border, NO simulation label) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 312,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '10px 10px 36px 10px',
            borderRadius: 8,
            boxShadow: '0 20px 50px rgba(0,0,0,0.88)',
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
              src={staticFile('yuba-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 66%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
                filter: 'saturate(0.92) contrast(1.04) brightness(0.96)',
              }}
            />
          </div>
          <div
            style={{
              marginTop: 10,
              textAlign: 'center',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 2.2,
              color: '#182433',
            }}
          >
            PLUMAS FOREST • FEB 28, 1978
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (51.8 - 58.2s | frames 1555 - 1745): WITNESS
// Lone car in snow at night (Joseph Schons), distant flashlight beams switching off,
// text THE LIGHTS WENT OUT.
// Camera: Wide tracking Right-to-Left (+52 -> -52), downward settle (-14 -> +14), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene4Witness = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1555, 1568, 1735, 1745);
  const cam = makeCam(frame, 1555, 1745, 52, -52, -14, 14, 0.07, -0.02);

  // Distant flashlight beams smoothly sweep across pines, then switch off cleanly when he calls (~f1658)
  const beam1Op = interpolate(frame, [1656, 1666], [0.88, 0], clamp);
  const beam2Op = interpolate(frame, [1660, 1670], [0.82, 0], clamp);
  const beam3Op = interpolate(frame, [1664, 1674], [0.76, 0], clamp);
  const sweep1 = Math.sin(frame * 0.05) * 11;
  const sweep2 = Math.sin(frame * 0.045 + 1.8) * 13;
  const sweep3 = Math.sin(frame * 0.055 + 3.1) * 9;

  // Text callout: THE LIGHTS WENT OUT
  const witnessSubIn = fadeWin(frame, 1564, 1584, 1648, 1666);
  const lightsOutIn = interpolate(frame, [1664, 1688], [0, 1], clamp);
  const lightsOutScale = interpolate(frame, [1664, 1692], [1.12, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={565} orbY={195} orbR={44} mode="night" ridgeY={665} />
        <MidForestLayer cam={cam} frame={frame} horizonY={685} snowy showRoadPass />

        {/* Mid-Back Layer (0.84x): Distant flashlight beams cutting between trees up the snowy road */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          {[
            {x: 245, y: 742, ang: 16 + sweep1, opBeam: beam1Op, len: 290},
            {x: 378, y: 734, ang: 166 + sweep2, opBeam: beam2Op, len: 270},
            {x: 495, y: 748, ang: 148 + sweep3, opBeam: beam3Op, len: 255},
          ].map((b, idx) => (
            <g key={idx} transform={`translate(${b.x},${b.y}) rotate(${b.ang})`} opacity={b.opBeam}>
              <polygon points={`0,-4 ${b.len},-54 ${b.len},54 0,4`} fill="url(#nfTorchBeam)" />
              <circle cx={0} cy={0} r={10} fill="url(#nfLampPool)" />
              <circle cx={0} cy={0} r={4.5} fill="#fff4c7" />
            </g>
          ))}
        </ParallaxLayer>

        {/* Main layer (1.0x): Lone stranded sedan in deep winter snow at night */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path
            d="M-320,792 Q110,768 380,788 Q710,808 1060,775 L1060,1360 L-320,1360 Z"
            fill="url(#nfSnowGround)"
            stroke="#2a5166"
            strokeWidth={3}
          />
          <path
            d="M200,780 Q340,842 260,960 Q180,1080 245,1260 L585,1260 Q495,1075 545,952 Q580,842 465,782 Z"
            fill="url(#nfSnowRoad)"
            opacity={0.85}
          />

          {/* Witness Joseph Schons' lone sedan stranded in the snow at night */}
          <WitnessSedan x={355} y={928} s={1.06} />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="forest" fogOpacity={0.3} fogY={810} snowCount={42} />

        <DateStamp line1="NIGHT OF FEB 24" line2="WITNESS • JOSEPH SCHONS" />

        <g opacity={witnessSubIn}>
          <BigText y={248} text="VOICES IN THE DARK" size={38} color={CREAM} />
          <BigText y={294} text="FLASHLIGHTS UP THE ROAD" size={30} color={GOLD} />
        </g>

        <g transform={`translate(360,292) scale(${lightsOutScale}) translate(-360,-292)`} opacity={lightsOutIn}>
          <BigText y={292} text="THE LIGHTS WENT OUT" size={44} color={RED} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (57.7 - 79.3s | frames 1730 - 2380): JUNE
// Snow melting, forest trailer far away, distance markers 19.4 MILES / 11.4 MILES,
// pair of shoes card, text GARY WAS NEVER FOUND.
// Respectful treatment: NO bodies, NO graphic imagery, distant trailer & factual markers only.
// Camera: Diagonal drift Left-to-Right (-44 -> +44), downward tilt (-14 -> +14), dolly-in (-0.01 -> +0.08)
// ============================================================================
const Scene5June = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1730, 1743, 2370, 2380);
  const cam = makeCam(frame, 1730, 2380, -44, 44, -14, 14, -0.01, 0.08);

  // Smooth spring thaw progression: remaining snow patches slowly shrinking
  const meltT = interpolate(frame, [1740, 1980], [0, 1], clamp);
  const snowPatchOp = interpolate(meltT, [0, 1], [0.68, 0.24], clamp);

  // Distance markers (19.4 MILES enters ~f1850; 11.4 MILES enters ~f2062; fade neatly for shoes card ~f2230)
  const markersFadeOut = interpolate(frame, [2222, 2248], [1, 0], clamp);
  const dist19In = interpolate(frame, [1846, 1874], [0, 1], clamp) * markersFadeOut;
  const dist11In = interpolate(frame, [2058, 2086], [0, 1], clamp) * markersFadeOut;
  const dist2In = interpolate(frame, [2178, 2202], [0, 1], clamp) * markersFadeOut;

  // Pair of Shoes Archival Evidence Card (f2242 - f2374)
  const shoesCardIn = interpolate(frame, [2242, 2270], [0, 1], clamp);
  const shoesCardY = interpolate(frame, [2242, 2276], [538, 492], clamp) + Math.sin(frame * 0.045) * 3;
  const shoesStampIn = interpolate(frame, [2298, 2322], [0, 1], clamp);
  const shoesStampScale = interpolate(frame, [2298, 2326], [1.38, 1], clamp);

  // Headlines
  const thawTitleOp = fadeWin(frame, 1752, 1778, 2224, 2246);
  const garyNeverIn = interpolate(frame, [2278, 2306], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={555} orbY={210} orbR={46} mode="thaw" ridgeY={675} />
        <MidForestLayer cam={cam} frame={frame} horizonY={695} snowy={false} showRoadPass={false} />

        {/* Main layer (1.0x): Thawing Sierra forest clearing, distant Forest Service trailer among tall pines */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Dark thawing pine-needle forest floor */}
          <path
            d="M-320,762 Q130,738 380,756 Q720,774 1060,742 L1060,1360 L-320,1360 Z"
            fill="url(#nfThawGround)"
            stroke="#244c5c"
            strokeWidth={3}
          />

          {/* Melting patches of winter snow receding along the forest floor */}
          <g fill="#9fc5d6" opacity={snowPatchOp}>
            <ellipse cx={120} cy={875} rx={110 - meltT * 32} ry={18 - meltT * 5} />
            <ellipse cx={545} cy={908} rx={126 - meltT * 36} ry={20 - meltT * 6} />
            <ellipse cx={275} cy={985} rx={92 - meltT * 28} ry={14 - meltT * 4} />
            <ellipse cx={455} cy={830} rx={78 - meltT * 24} ry={12 - meltT * 4} />
          </g>

          {/* Forest clearing dirt track leading far back to the remote trailer */}
          <path
            d="M275,1240 Q320,1045 352,918 Q368,848 395,786 L432,786 Q408,850 402,922 Q395,1050 450,1240 Z"
            fill="#0d1e29"
            opacity={0.78}
          />

          {/* Respectfully Distant U.S. Forest Service Trailer nestled far away in the pines */}
          <g transform="translate(418,782) scale(0.76)">
            {/* Trailer ground shadow */}
            <ellipse cx={0} cy={22} rx={116} ry={12} fill="#02060d" opacity={0.74} />
            {/* Weathered metal Forest Service trailer shell */}
            <rect x={-104} y={-56} width={208} height={74} rx={8} fill="#1b3445" stroke="#5c879e" strokeWidth={2.8} />
            <rect x={-104} y={-24} width={208} height={10} fill="#2e596e" opacity={0.8} />
            {/* Roof vent & chimney stovepipe */}
            <rect x={42} y={-76} width={9} height={22} fill="#36586e" />
            <rect x={-62} y={-64} width={34} height={8} rx={2} fill="#36586e" />
            {/* Dark closed trailer windows & entry door */}
            <rect x={-82} y={-44} width={44} height={24} rx={3} fill="#081421" stroke="#547e94" strokeWidth={2} />
            <rect x={36} y={-44} width={44} height={24} rx={3} fill="#081421" stroke="#547e94" strokeWidth={2} />
            <rect x={-14} y={-48} width={34} height={66} rx={2} fill="#0c1c2b" stroke="#547e94" strokeWidth={2} />
            {/* Trailer wheels & tongue hitch */}
            <circle cx={-34} cy={20} r={12} fill="#060e17" stroke="#456578" strokeWidth={2.5} />
            <circle cx={34} cy={20} r={12} fill="#060e17" stroke="#456578" strokeWidth={2.5} />
            <line x1={-104} y1={14} x2={-136} y2={20} stroke="#4e748a" strokeWidth={4} />
            {/* Small U.S.F.S. plaque */}
            <text x={-60} y={4} fontFamily={MONO} fontWeight={900} fontSize={11} fill={GOLD} opacity={0.78}>
              USFS
            </text>
          </g>

          {/* Tall flanking pines framing the remote trailer */}
          <SierraPine x={145} y={845} h={240} w={82} snowy={false} />
          <SierraPine x={600} y={850} h={255} w={88} snowy={false} />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="thaw" fogOpacity={0.22} fogY={820} snowCount={0} />

        {/* Distance Markers Panel: 19.4 MILES & 11.4 MILES (+ 2 MILES note) */}
        <g transform={`translate(0,${floatY})`}>
          {/* 19.4 MILES Marker Card (left-center) */}
          <g transform="translate(198,468) rotate(-1.5)" opacity={dist19In}>
            <rect x={-144} y={-92} width={296} height={192} rx={9} fill="#02060d" opacity={0.78} />
            <rect x={-148} y={-96} width={296} height={192} rx={7} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.8} />
            <rect x={-148} y={-96} width={296} height={38} rx={3} fill="#102030" />
            <text x={0} y={-72} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2}>
              FOREST SERVICE TRAILER
            </text>
            <text x={0} y={4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill={RED} letterSpacing={1}>
              19.4 MILES
            </text>
            <line x1={-112} y1={24} x2={112} y2={24} stroke="#b8ae9c" strokeWidth={2} />
            <text x={0} y={54} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#1b2b3b" letterSpacing={1.4}>
              FROM THE EMPTY CAR
            </text>
            <text x={0} y={78} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#465666">
              FOOD &amp; HEATER NEARBY
            </text>
          </g>

          {/* 11.4 MILES Marker Card (right-center) */}
          <g transform="translate(522,468) rotate(1.5)" opacity={dist11In}>
            <rect x={-144} y={-92} width={296} height={192} rx={9} fill="#02060d" opacity={0.78} />
            <rect x={-148} y={-96} width={296} height={192} rx={7} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.8} />
            <rect x={-148} y={-96} width={296} height={38} rx={3} fill="#102030" />
            <text x={0} y={-72} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2}>
              ALONG MOUNTAIN ROAD
            </text>
            <text x={0} y={4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill="#122233" letterSpacing={1}>
              11.4 MILES
            </text>
            <line x1={-112} y1={24} x2={112} y2={24} stroke="#b8ae9c" strokeWidth={2} />
            <text x={0} y={54} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#1b2b3b" letterSpacing={1.4}>
              FROM THE EMPTY CAR
            </text>
            <text x={0} y={78} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill={RED}>
              MADRUGA &amp; STERLING
            </text>
          </g>

          {/* Secondary compact badge for Huett 2 miles from trailer */}
          <g transform="translate(360,618)" opacity={dist2In}>
            <rect x={-216} y={-28} width={432} height={54} rx={8} fill="#0c1b2b" fillOpacity={0.92} stroke={GOLD} strokeWidth={3} />
            <text y={7} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={CREAM} letterSpacing={2}>
              HUETT: 2 MILES FROM TRAILER
            </text>
          </g>
        </g>

        {/* Archival Pair of Shoes Evidence Card (Gary Mathias) */}
        <g transform={`translate(360,${shoesCardY}) rotate(-1.2)`} opacity={shoesCardIn}>
          <rect x={-258} y={-148} width={532} height={312} rx={12} fill="#02060d" opacity={0.82} />
          <rect x={-266} y={-156} width={532} height={312} rx={8} fill={CREAM} stroke="#142333" strokeWidth={5} />
          <rect x={-266} y={-156} width={532} height={50} rx={4} fill="#102030" />
          <text x={0} y={-124} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill={GOLD} letterSpacing={3}>
            TRAILER EVIDENCE • JUNE 1978
          </text>

          {/* Clean illustrated pair of shoes resting inside trailer */}
          <g transform="translate(0,-14)">
            <ellipse cx={0} cy={42} rx={165} ry={14} fill="#b8ae9c" opacity={0.62} />
            {/* Left shoe */}
            <g transform="translate(-72,8)">
              <path
                d="M-64,22 L-58,-28 Q-44,-34 -24,-22 L12,-8 Q48,-2 62,14 L62,28 L-64,28 Z"
                fill="#1b3042"
                stroke="#0a1621"
                strokeWidth={3.5}
              />
              <rect x={-64} y={24} width={126} height={9} rx={3} fill="#4a5866" />
              <line x1={-16} y1={-16} x2={-4} y2={-6} stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
              <line x1={-4} y1={-11} x2={8} y2={-2} stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
              <line x1={8} y1={-6} x2={20} y2={3} stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
            </g>
            {/* Right shoe */}
            <g transform="translate(76,12)">
              <path
                d="M-62,22 L-56,-28 Q-42,-34 -22,-22 L14,-8 Q50,-2 64,14 L64,28 L-62,28 Z"
                fill="#162838"
                stroke="#0a1621"
                strokeWidth={3.5}
              />
              <rect x={-62} y={24} width={126} height={9} rx={3} fill="#4a5866" />
              <line x1={-14} y1={-16} x2={-2} y2={-6} stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
              <line x1={-2} y1={-11} x2={10} y2={-2} stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
              <line x1={10} y1={-6} x2={22} y2={3} stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
            </g>
          </g>

          <line x1={-218} y1={62} x2={218} y2={62} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={96} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill="#142230" letterSpacing={2}>
            GARY MATHIAS&apos;S SHOES
          </text>
          <text x={0} y={128} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#445466" letterSpacing={1.8}>
            FOUND INSIDE THE TRAILER
          </text>

          {/* Red Missing Stamp */}
          <g transform={`translate(128,-56) rotate(10) scale(${shoesStampScale})`} opacity={shoesStampIn}>
            <rect x={-112} y={-24} width={224} height={46} rx={5} fill={CREAM} fillOpacity={0.86} stroke={RED} strokeWidth={4} />
            <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={RED} letterSpacing={2.5}>
              NEVER FOUND
            </text>
          </g>
        </g>

        <DateStamp line1="JUNE 1978" line2="THE SNOW MELTED" />

        <g opacity={thawTitleOp}>
          <BigText y={248} text="FOUR MONTHS LATER" size={40} color={GOLD} />
          <BigText y={294} text="DEEP IN PLUMAS FOREST" size={30} color={CREAM} />
        </g>

        <BigText y={258} text="GARY WAS NEVER FOUND" size={40} color={RED} opacity={garyNeverIn} />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (78.8 - 83.7s | frames 2365 - 2510): ARCHIVE NOTES CARD SEGMENT
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps STILL UNSOLVED / FIVE FRIENDS,
// question WHY LEAVE A WORKING CAR?
// Camera: Right-to-left drift (+40 -> -40), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene6ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 2365, 2378, 2500, 2510);
  const cam = makeCam(frame, 2365, 2510, 40, -40, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [2368, 2390], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2392, 2414], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2392, 2418], [1.44, 1], clamp);
  const stamp2In = interpolate(frame, [2422, 2444], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2422, 2448], [1.24, 1], clamp);
  const questionIn = interpolate(frame, [2378, 2402], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={585} orbY={155} orbR={42} mode="night" ridgeY={960} showRidges={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm banker-lamp cone */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="#07121f" opacity={0.82} />
          {/* Tall window blinds revealing snowy blue night */}
          <g transform="translate(525,165)">
            <rect x={-110} y={-80} width={220} height={290} fill="#0d2538" stroke="#2c4e66" strokeWidth={4} />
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
              FILE # YUBA COUNTY • 1978
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#102030" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={3.5}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Respectful factual case metadata */}
            <g fontFamily={MONO} fontWeight={700} fontSize={18} fill="#1c2a38">
              <text x={-246} y={-124}>FIVE MEN:  BILL, JACK H, TED, JACK M, GARY</text>
              <text x={-246} y={-84}>LOCATION:  PLUMAS NATIONAL FOREST, CA</text>
              <text x={-246} y={-44}>DATE:      FEBRUARY 24, 1978</text>
              <text x={-246} y={-4}>VEHICLE:   1969 MERCURY MONTEGO (WORKING)</text>
              <text x={-246} y={36}>MISSING:   GARY MATHIAS (NEVER FOUND)</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: STILL UNSOLVED */}
            <g transform={`translate(0,110) rotate(-5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-218} y={-36} width={436} height={72} rx={8} fill={CREAM} fillOpacity={0.76} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
                STILL UNSOLVED
              </text>
            </g>

            {/* Stamp 2: FIVE FRIENDS */}
            <g transform={`translate(0,206) rotate(1.4) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-254} y={-42} width={508} height={84} rx={8} fill="#0f1e2e" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={4}>
                FIVE FRIENDS
              </text>
              <text y={26} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
                GATEWAY GATORS • YUBA COUNTY, CA
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} snowCount={0} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — YUBA 1978" />

        {/* Key Open Question */}
        <g opacity={questionIn}>
          <BigText y={248} text="WHY LEAVE A WORKING CAR?" size={36} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (83.2 - 87.0s | frames 2495 - 2610): END CARD
// Thirteenth drawer opening with rising gold light, snowy Sierra pines behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle left-to-right drift (-28 -> +28), upward rise (+18 -> -18), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene7EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2495, 2508], [0, 1], clamp);
  const cam = makeCam(frame, 2495, 2610, -28, 28, 18, -18, 0.07, -0.02);

  const qIn = interpolate(frame, [2502, 2524], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2512, 2582], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2516, 2542], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={565} orbY={175} orbR={48} mode="winter" ridgeY={760} />
        <MidForestLayer cam={cam} frame={frame} horizonY={780} snowy showRoadPass={false} />

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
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
                EP. 27 — THE EMPTY CAR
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

        <ForegroundLayer cam={cam} frame={frame} mode="forest" fogOpacity={0.22} fogY={820} snowCount={24} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 27 — THE EMPTY CAR" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={262} text="WHY DID THEY LEAVE" size={40} color={CREAM} />
          <BigText y={324} text="THAT EMPTY CAR?" size={48} color={GOLD} />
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

export const ZelvaYuba = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#030812'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-yuba.mp3')} />
      {frame < 172 && <Scene1Hook />}
      {frame >= 155 && frame < 772 && <Scene2GameNight />}
      {frame >= 755 && frame < 1572 && <Scene3CarFound />}
      {frame >= 1555 && frame < 1747 && <Scene4Witness />}
      {frame >= 1730 && frame < 2382 && <Scene5June />}
      {frame >= 2365 && frame < 2512 && <Scene6ArchiveNotes />}
      {frame >= 2495 && <Scene7EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
