import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_cicada';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep35 THE PUZZLE — Cicada 3301 (87.5s, 2625 frames @30fps)
// Night File 2.5D parallax edition: deep navy/indigo digital night, cream/gold/amber accents,
// cyan-green screen glow, clean drawn cicada silhouette (oval body, veined translucent wings,
// six legs, antennae), stylized QR posters as simple square patterns, open Liber Primus book
// with rows of simple rune-like strokes (not real text), deep layered parallax in every beat
// (0.15x / 0.45x / 1.0x / 1.72x / 1.95x), slow sin motion only (zero flicker),
// overlapping crossfades (never a black frame), drawn simulation only.
// Beats (frames):
//   1 Hook (0.0 - 8.7s):                 0 - 260
//   2 The Post (8.2 - 25.3s):          245 - 760
//   3 The Trail (24.8 - 41.0s):        745 - 1230
//   4 Rounds & Book (40.5 - 64.3s):   1215 - 1930
//   5 Archive Notes (63.8 - 80.0s):   1915 - 2400
//   6 End Card (79.5 - 87.5s):        2385 - 2625

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const AMBER = '#ffad3b';
const CYAN = '#38e8b8';
const CYAN_DIM = '#1f9d84';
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
      {/* Deep navy/indigo digital night sky */}
      <linearGradient id="ciSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#020510" />
        <stop offset="36%" stopColor="#07112a" />
        <stop offset="70%" stopColor="#0e1f47" />
        <stop offset="100%" stopColor="#162f61" />
      </linearGradient>
      {/* Slightly brighter midnight indigo sky (Beat 2) */}
      <linearGradient id="ciNightBright" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#04091a" />
        <stop offset="38%" stopColor="#0b1838" />
        <stop offset="72%" stopColor="#132957" />
        <stop offset="100%" stopColor="#1d3b70" />
      </linearGradient>
      {/* Deepest indigo night sky for trail, book, archive */}
      <linearGradient id="ciDeepNight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#01040c" />
        <stop offset="48%" stopColor="#060e24" />
        <stop offset="100%" stopColor="#0d1d40" />
      </linearGradient>
      {/* Dark indigo cityscape lower ground */}
      <linearGradient id="ciCityFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0a1630" />
        <stop offset="38%" stopColor="#060e20" />
        <stop offset="74%" stopColor="#030814" />
        <stop offset="100%" stopColor="#010308" />
      </linearGradient>
      {/* Subtle digital night atmospheric veil */}
      <linearGradient id="ciDigitalVeil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#18426e" stopOpacity="0" />
        <stop offset="34%" stopColor="#266d8c" stopOpacity="0.16" />
        <stop offset="68%" stopColor="#32b89c" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#18426e" stopOpacity="0" />
      </linearGradient>
      {/* Cool indigo-cyan distant city horizon haze */}
      <linearGradient id="ciHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#234b7a" stopOpacity="0" />
        <stop offset="48%" stopColor="#36c7a8" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#050d20" stopOpacity="0" />
      </linearGradient>
      {/* Cyan-green computer screen radial glow */}
      <radialGradient id="ciScreenGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#66ffda" stopOpacity="0.62" />
        <stop offset="38%" stopColor="#26cfab" stopOpacity="0.26" />
        <stop offset="72%" stopColor="#114b63" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#051024" stopOpacity="0" />
      </radialGradient>
      {/* Glowing dark terminal monitor surface */}
      <linearGradient id="ciMonitorScreen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#041920" />
        <stop offset="50%" stopColor="#082e36" />
        <stop offset="100%" stopColor="#041b24" />
      </linearGradient>
      {/* Tor onion doorway glow */}
      <radialGradient id="ciOnionGlow" cx="50%" cy="52%" r="52%">
        <stop offset="0%" stopColor="#72ffe0" stopOpacity="0.92" />
        <stop offset="38%" stopColor="#28d4ab" stopOpacity="0.52" />
        <stop offset="72%" stopColor="#ffd21f" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#061224" stopOpacity="0" />
      </radialGradient>
      {/* Liber Primus partial decryption glow */}
      <radialGradient id="ciBookGlow" cx="35%" cy="32%" r="55%">
        <stop offset="0%" stopColor="#4bf5c8" stopOpacity="0.34" />
        <stop offset="48%" stopColor="#ffd21f" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#081124" stopOpacity="0" />
      </radialGradient>
      {/* Cool digital night fog band */}
      <linearGradient id="ciFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#355d8f" stopOpacity="0" />
        <stop offset="28%" stopColor="#5694b8" stopOpacity="0.62" />
        <stop offset="72%" stopColor="#3ea89e" stopOpacity="0.52" />
        <stop offset="100%" stopColor="#355d8f" stopOpacity="0" />
      </linearGradient>
      {/* Pale midnight moon halo */}
      <radialGradient id="ciMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#d9ecff" stopOpacity="0.44" />
        <stop offset="44%" stopColor="#5282ba" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#244278" stopOpacity="0" />
      </radialGradient>
      {/* Archive room deep navy wall */}
      <linearGradient id="ciWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#040a1a" />
        <stop offset="55%" stopColor="#091530" />
        <stop offset="100%" stopColor="#020612" />
      </linearGradient>
      {/* Warm desk lamp pool */}
      <radialGradient id="ciLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.42" />
        <stop offset="48%" stopColor="#f59e33" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#f59e33" stopOpacity="0" />
      </radialGradient>
      {/* Thirteenth drawer gold glow */}
      <linearGradient id="ciDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.86" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Vignette */}
      <radialGradient id="ciVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
      </radialGradient>
      {/* Magnifier circular clip centered at local (0,0) */}
      <clipPath id="ciMagClip">
        <circle cx={0} cy={0} r={80} />
      </clipPath>
      <filter id="ciFgBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.6" />
      </filter>
      <filter id="ciFogSoft" x="-20%" y="-45%" width="140%" height="190%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  </svg>
);

// Clean original cicada silhouette: oval segmented body, two veined translucent wings,
// six articulated legs, and two antennae (never a copied logo).
const CicadaSilhouette = ({
  x = 0,
  y = 0,
  s = 1,
  fill = '#081b26',
  stroke = CYAN,
  wingFill = CYAN,
  wingOpacity = 0.24,
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
    {/* Two slender antennae */}
    <path
      d="M-7,-52 Q-16,-70 -28,-74 M7,-52 Q16,-70 28,-74"
      fill="none"
      stroke={stroke}
      strokeWidth={2}
      strokeLinecap="round"
    />
    {/* Six articulated legs (3 per side) */}
    <g fill="none" stroke={stroke} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      {/* Front pair */}
      <path d="M-14,-34 L-34,-46 L-44,-36" />
      <path d="M14,-34 L34,-46 L44,-36" />
      {/* Middle pair */}
      <path d="M-16,-14 L-44,-16 L-56,-2" />
      <path d="M16,-14 L44,-16 L56,-2" />
      {/* Hind pair */}
      <path d="M-14,10 L-40,22 L-50,42" />
      <path d="M14,10 L40,22 L50,42" />
    </g>

    {/* Left translucent veined wing */}
    <g>
      <path
        d="M-12,-24 C-42,-36 -78,-14 -88,16 C-96,42 -78,72 -50,74 C-28,76 -14,48 -10,16 Z"
        fill={wingFill}
        fillOpacity={wingOpacity}
        stroke={stroke}
        strokeWidth={2.1}
        strokeLinejoin="round"
      />
      {/* Clean geometric wing veins */}
      <path
        d="M-14,-16 C-42,-16 -66,4 -76,34 M-18,-4 C-44,6 -62,28 -64,58 M-14,8 C-34,26 -46,46 -46,70 M-52,4 L-42,24 M-68,26 L-54,44"
        fill="none"
        stroke={stroke}
        strokeWidth={1.3}
        opacity={0.78}
        strokeLinecap="round"
      />
    </g>

    {/* Right translucent veined wing */}
    <g>
      <path
        d="M12,-24 C42,-36 78,-14 88,16 C96,42 78,72 50,74 C28,76 14,48 10,16 Z"
        fill={wingFill}
        fillOpacity={wingOpacity}
        stroke={stroke}
        strokeWidth={2.1}
        strokeLinejoin="round"
      />
      {/* Clean geometric wing veins */}
      <path
        d="M14,-16 C42,-16 66,4 76,34 M18,-4 C44,6 62,28 64,58 M14,8 C34,26 46,46 46,70 M52,4 L42,24 M68,26 L54,44"
        fill="none"
        stroke={stroke}
        strokeWidth={1.3}
        opacity={0.78}
        strokeLinecap="round"
      />
    </g>

    {/* Head with subtle compound eye ovals */}
    <ellipse cx={-15} cy={-44} rx={5} ry={6.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
    <ellipse cx={15} cy={-44} rx={5} ry={6.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
    <ellipse cx={0} cy={-44} rx={15} ry={11} fill={fill} stroke={stroke} strokeWidth={2.1} />

    {/* Oval thorax + tapered segmented abdomen */}
    <ellipse cx={0} cy={-16} rx={18} ry={22} fill={fill} stroke={stroke} strokeWidth={2.2} />
    <path
      d="M-16,0 C-17,28 -11,52 0,64 C11,52 17,28 16,0 Z"
      fill={fill}
      stroke={stroke}
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
    {/* Subtle abdomen segment ribs */}
    <path
      d="M-14,14 Q0,18 14,14 M-13,28 Q0,32 13,28 M-10,42 Q0,46 10,42"
      fill="none"
      stroke={stroke}
      strokeWidth={1.4}
      opacity={0.72}
    />
  </g>
);

// Simple square-pattern QR poster pinned on paper (no copied logos, clean square grid)
const QrPoster = ({
  x = 0,
  y = 0,
  s = 1,
  rot = 0,
  seed = 1,
  label = 'CITY',
  pinColor = RED,
  opacity = 1,
}) => {
  const cells = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      // Reserve 3x3 finder zones at top-left, top-right, bottom-left
      const inTL = r < 3 && c < 3;
      const inTR = r < 3 && c > 3;
      const inBL = r > 3 && c < 3;
      if (inTL || inTR || inBL) continue;
      if (rnd(seed * 41 + r * 7 + c, 19) > 0.44) {
        cells.push({r, c});
      }
    }
  }
  const cellSize = 11.5;
  const startX = -40;
  const startY = -36;

  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      {/* Drop shadow */}
      <rect x={-52} y={-68} width={110} height={146} rx={4} fill="#01030a" opacity={0.7} />
      {/* Cream paper poster */}
      <rect x={-56} y={-72} width={112} height={146} rx={3} fill={CREAM} stroke="#1a2c47" strokeWidth={2.4} />
      {/* Top poster header */}
      <rect x={-56} y={-72} width={112} height={22} rx={2} fill="#0b1833" />
      <text x={0} y={-57} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={11.5} fill={CYAN} letterSpacing={2}>
        3301 • QR
      </text>
      {/* Red thumbtack / pin */}
      <circle cx={0} cy={-70} r={5.5} fill={pinColor} stroke="#0a0e1a" strokeWidth={1.6} />

      {/* Three QR corner finder squares */}
      {[
        {fx: startX, fy: startY},
        {fx: startX + 4 * cellSize, fy: startY},
        {fx: startX, fy: startY + 4 * cellSize},
      ].map((f, idx) => (
        <g key={idx}>
          <rect
            x={f.fx}
            y={f.fy}
            width={cellSize * 3 - 2}
            height={cellSize * 3 - 2}
            fill="none"
            stroke="#0b1426"
            strokeWidth={4.2}
          />
          <rect
            x={f.fx + 7.5}
            y={f.fy + 7.5}
            width={cellSize * 1.4}
            height={cellSize * 1.4}
            fill="#0b1426"
          />
        </g>
      ))}

      {/* Deterministic interior square modules */}
      {cells.map((cell, idx) => (
        <rect
          key={idx}
          x={startX + cell.c * cellSize}
          y={startY + cell.r * cellSize}
          width={cellSize - 1.8}
          height={cellSize - 1.8}
          fill="#0b1426"
        />
      ))}

      {/* City label at bottom of poster */}
      <text x={0} y={62} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={12.5} fill="#0b1833" letterSpacing={1.8}>
        {label}
      </text>
    </g>
  );
};

// Simple abstract rune-like strokes (NOT real text) for Liber Primus pages
const RuneStroke = ({x, y, variant, color, strokeWidth = 2}) => {
  const v = variant % 10;
  let d = 'M0,-8 L0,8 M0,-4 L6,-8';
  if (v === 1) d = 'M0,-8 L0,8 M-5,-3 L0,-8 L5,-3';
  else if (v === 2) d = 'M-4,-8 L-4,8 M-4,-2 L4,-7 M-4,2 L4,7';
  else if (v === 3) d = 'M0,-8 L0,8 M-5,0 L5,0 M0,-8 L5,-3';
  else if (v === 4) d = 'M-4,-8 L4,8 M4,-8 L-4,8';
  else if (v === 5) d = 'M0,-8 L5,0 L0,8 L-5,0 Z';
  else if (v === 6) d = 'M-4,-8 L-4,8 M-4,-6 L5,-2 L-4,3';
  else if (v === 7) d = 'M-5,8 L0,-8 L5,8 M-3,1 L3,1';
  else if (v === 8) d = 'M0,-8 L0,8 M-5,-6 L5,4';
  else if (v === 9) d = 'M-4,-8 L-4,8 M4,-8 L4,8 M-4,-2 L4,2';
  return (
    <path
      d={d}
      transform={`translate(${x},${y})`}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
};

const RuneRow = ({x = 0, y = 0, count = 11, step = 18, seed = 1, color = CYAN, opacity = 0.9}) => (
  <g opacity={opacity}>
    {Array.from({length: count}).map((_, i) => {
      // Occasional word-separator dot
      if (i === 4 || i === 8) {
        return <circle key={i} cx={x + i * step} cy={y} r={2.2} fill={color} opacity={0.75} />;
      }
      const variant = Math.floor(rnd(seed * 31 + i, 73) * 10);
      return <RuneStroke key={i} x={x + i * step} y={y} variant={variant} color={color} strokeWidth={1.8} />;
    })}
  </g>
);

// FAR LAYER (0.15x): Overscanned deep navy/indigo digital night sky, static stars (zero flicker),
// subtle constellation grid lines, pale moon, slow drifting night clouds, optional horizon glow.
const FarSkyLayer = ({
  cam,
  frame,
  moonX = 575,
  moonY = 185,
  moonR = 36,
  mode = 'night', // 'night' | 'bright' | 'deep'
  showMoon = true,
  showHorizon = true,
  horizonY = 745,
}) => {
  const cloud1 = ((frame * 0.22) % 1360) - 260;
  const cloud2 = ((frame * 0.14 + 640) % 1360) - 260;
  const veilDrift = Math.sin(frame * 0.02) * 28;
  const skyGrad =
    mode === 'bright'
      ? 'url(#ciNightBright)'
      : mode === 'deep'
        ? 'url(#ciDeepNight)'
        : 'url(#ciSky)';
  const cloudFill = mode === 'deep' ? '#050c1f' : '#091736';
  const cloudRim = mode === 'bright' ? '#3d6ea3' : '#2a5282';
  const starOp = mode === 'bright' ? 0.65 : 0.85;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Subtle faint digital network grid lines high in the night sky */}
      <g stroke="#29668f" strokeWidth={1} opacity={0.14}>
        {[-120, 40, 200, 360, 520, 680, 840].map((gx) => (
          <line key={gx} x1={gx} y1={-160} x2={gx} y2={620} />
        ))}
        {[40, 180, 320, 460].map((gy) => (
          <line key={gy} x1={-220} y1={gy} x2={940} y2={gy} />
        ))}
      </g>

      {/* Static starfield (zero flicker) */}
      <g opacity={starOp}>
        {Array.from({length: 92}).map((_, i) => {
          const sx = -200 + rnd(i, 21) * 1120;
          const sy = -140 + rnd(i, 22) * 580;
          const r = 0.7 + rnd(i, 23) * 1.35;
          const baseOp = 0.22 + rnd(i, 25) * 0.58;
          const tint = i % 7 === 0 ? '#78f5d6' : '#dcebff';
          return <circle key={i} cx={sx} cy={sy} r={r} fill={tint} opacity={baseOp} />;
        })}
      </g>

      {/* Slow-drifting digital night veil */}
      <path
        d={`M${-240 + veilDrift},250 Q140,192 390,238 Q670,282 980,210 L980,316 Q660,382 380,328 Q120,290 ${-240 + veilDrift},356 Z`}
        fill="url(#ciDigitalVeil)"
        opacity={0.78}
      />

      {/* Pale midnight moon */}
      {showMoon && (
        <g transform={`translate(${moonX},${moonY})`}>
          <circle r={moonR * 3.1} fill="url(#ciMoonHalo)" opacity={0.82} />
          <circle r={moonR} fill="#e4f0ff" opacity={0.84} />
          <circle cx={-moonR * 0.22} cy={-moonR * 0.16} r={moonR * 0.22} fill="#96b2d4" opacity={0.28} />
          <circle cx={moonR * 0.24} cy={moonR * 0.18} r={moonR * 0.15} fill="#96b2d4" opacity={0.24} />
        </g>
      )}

      {/* Slow drifting upper night clouds */}
      <g opacity={0.56}>
        {[
          {x: cloud1, y: 235, s: 1.06},
          {x: cloud1 - 1360, y: 235, s: 1.06},
          {x: cloud2, y: 372, s: 0.96},
          {x: cloud2 - 1360, y: 372, s: 0.96},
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

      {/* Far horizon glow & deep navy floor */}
      {showHorizon && (
        <g>
          <rect x={-260} y={horizonY - 135} width={1240} height={220} fill="url(#ciHorizonHaze)" />
          <rect x={-260} y={horizonY} width={1240} height={820} fill="url(#ciCityFloor)" />
        </g>
      )}
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Distant city rooftops, antenna towers, steady lit windows & night mist
const MidCityLayer = ({
  cam,
  frame,
  baseY = 770,
  rimTint = '#285385',
}) => {
  const mistDrift = Math.sin(frame * 0.02) * 24;

  // Deterministic distant skyline silhouettes
  const backBuildings = [
    {x: -240, w: 94, h: 118, ant: false},
    {x: -148, w: 72, h: 162, ant: true},
    {x: -78, w: 108, h: 102, ant: false},
    {x: 28, w: 86, h: 148, ant: true},
    {x: 112, w: 116, h: 124, ant: false},
    {x: 226, w: 78, h: 184, ant: true},
    {x: 302, w: 98, h: 132, ant: false},
    {x: 398, w: 112, h: 166, ant: true},
    {x: 508, w: 84, h: 114, ant: false},
    {x: 590, w: 92, h: 176, ant: true},
    {x: 680, w: 106, h: 128, ant: false},
    {x: 784, w: 88, h: 158, ant: true},
    {x: 870, w: 114, h: 112, ant: false},
  ];

  const frontBuildings = [
    {x: -220, w: 122, h: 126, ant: true},
    {x: -102, w: 96, h: 98, ant: false},
    {x: -10, w: 114, h: 138, ant: false},
    {x: 102, w: 86, h: 112, ant: true},
    {x: 186, w: 128, h: 94, ant: false},
    {x: 312, w: 96, h: 122, ant: true},
    {x: 406, w: 118, h: 102, ant: false},
    {x: 522, w: 92, h: 142, ant: true},
    {x: 612, w: 124, h: 108, ant: false},
    {x: 734, w: 104, h: 132, ant: true},
    {x: 836, w: 130, h: 100, ant: false},
  ];

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Far city rooftop tier */}
      <g>
        {backBuildings.map((b, i) => {
          const topY = baseY - b.h;
          const beaconOp = 0.58 + Math.sin(frame * 0.03 + i) * 0.16;
          return (
            <g key={i}>
              <rect
                x={b.x}
                y={topY}
                width={b.w}
                height={b.h + 520}
                fill="#071229"
                stroke={rimTint}
                strokeWidth={1.5}
              />
              {/* Rooftop mechanical penthouse */}
              <rect x={b.x + b.w * 0.22} y={topY - 12} width={b.w * 0.44} height={12} fill="#071229" stroke={rimTint} strokeWidth={1.2} />
              {/* Slender radio / transmission antenna */}
              {b.ant && (
                <g>
                  <line x1={b.x + b.w * 0.5} y1={topY - 12} x2={b.x + b.w * 0.5} y2={topY - 62} stroke="#4478a8" strokeWidth={2} />
                  <line x1={b.x + b.w * 0.5 - 10} y1={topY - 40} x2={b.x + b.w * 0.5 + 10} y2={topY - 40} stroke="#4478a8" strokeWidth={1.4} />
                  <circle cx={b.x + b.w * 0.5} cy={topY - 64} r={2.6} fill={RED} opacity={beaconOp} />
                </g>
              )}
              {/* Steady distant lit windows (no flicker) */}
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2].map((c) => {
                  const show = rnd(i * 19 + r * 5 + c, 61) > 0.62;
                  if (!show) return null;
                  const wx = b.x + 14 + c * ((b.w - 30) / 2.4);
                  const wy = topY + 18 + r * 22;
                  const winColor = rnd(i + r + c, 62) > 0.68 ? CYAN : AMBER;
                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={wx}
                      y={wy}
                      width={7}
                      height={9}
                      fill={winColor}
                      opacity={0.34}
                    />
                  );
                })
              )}
            </g>
          );
        })}
      </g>

      {/* Low mist ribbon drifting between city rooftop tiers */}
      <g transform={`translate(${mistDrift},0)`} opacity={0.32}>
        <ellipse cx={160} cy={baseY + 26} rx={340} ry={26} fill="url(#ciFogBand)" />
        <ellipse cx={580} cy={baseY + 40} rx={360} ry={28} fill="url(#ciFogBand)" />
      </g>

      {/* Closer mid-ground city rooftops */}
      <g>
        {frontBuildings.map((b, i) => {
          const topY = baseY + 78 - b.h;
          const beaconOp = 0.62 + Math.sin(frame * 0.035 + i * 1.3) * 0.14;
          return (
            <g key={i}>
              <rect
                x={b.x}
                y={topY}
                width={b.w}
                height={b.h + 520}
                fill="#040b1c"
                stroke="#1c3b66"
                strokeWidth={1.8}
              />
              {b.ant && (
                <g>
                  <line x1={b.x + b.w * 0.65} y1={topY} x2={b.x + b.w * 0.65} y2={topY - 46} stroke="#366294" strokeWidth={2.2} />
                  <circle cx={b.x + b.w * 0.65} cy={topY - 48} r={2.8} fill={CYAN} opacity={beaconOp} />
                </g>
              )}
              {[0, 1, 2].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const show = rnd(i * 23 + r * 7 + c, 77) > 0.68;
                  if (!show) return null;
                  const wx = b.x + 14 + c * ((b.w - 30) / 3.4);
                  const wy = topY + 20 + r * 24;
                  const winColor = rnd(i * 3 + r + c, 78) > 0.55 ? CYAN : GOLD;
                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={wx}
                      y={wy}
                      width={8}
                      height={10}
                      fill={winColor}
                      opacity={0.28}
                    />
                  );
                })
              )}
            </g>
          );
        })}
      </g>
    </ParallaxLayer>
  );
};

// FOREGROUND LAYER (1.72x blurred foreground branches & 1.95x fog crossing in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'night', // 'night' | 'heavy' | 'archive'
  fogOpacity = 0.28,
  fogY = 850,
}) => {
  const fogX1 = -340 + ((frame * 1.15) % 1560);
  const fogX2 = -340 + ((frame * 0.8 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 0.94 + 420) % 1560);
  const sway = Math.sin(frame * 0.032) * 2.2;

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#ciFgBlur)" opacity={0.92}>
          {(mode === 'night' || mode === 'heavy') && (
            <g>
              {/* Blurred dark overhanging branches top-left & top-right */}
              <g transform={`translate(-45,10) rotate(${sway})`}>
                <polygon points="-240,-120 145,-120 35,45 -95,120 -240,145" fill="#02050e" opacity={0.86} />
                <polygon points="-140,-40 120,10 -15,75 -180,95" fill="#030817" opacity={0.9} />
                <polygon points="-200,30 30,65 -85,135 -240,150" fill="#020612" opacity={0.86} />
              </g>
              <g transform={`translate(765,10) rotate(${-sway})`}>
                <polygon points="240,-120 -145,-120 -35,45 95,120 240,145" fill="#02050e" opacity={0.86} />
                <polygon points="140,-40 -120,10 15,75 180,95" fill="#030817" opacity={0.9} />
                <polygon points="200,30 -30,65 85,135 240,150" fill="#020612" opacity={0.86} />
              </g>
              {/* Blurred lower-edge dark silhouettes framing bottom corners */}
              <path d="M-280,1460 L-280,1060 L45,1120 L140,1260 L165,1460 Z" fill="#01040b" />
              <path d="M1000,1460 L1000,1060 L675,1120 L580,1260 L555,1460 Z" fill="#01040b" />
              {mode === 'heavy' && (
                <>
                  <ellipse cx={-60} cy={620} rx={170} ry={280} fill="#0c1c3d" opacity={0.34} />
                  <ellipse cx={780} cy={590} rx={180} ry={290} fill="#0c1c3d" opacity={0.34} />
                </>
              )}
            </g>
          )}
          {mode === 'archive' && (
            <g>
              <rect x={-310} y={-120} width={255} height={1580} fill="#02050d" opacity={0.86} />
              <rect x={775} y={-120} width={255} height={1580} fill="#02050d" opacity={0.86} />
              <path d="M-320,1500 L-320,1075 L185,1140 L235,1500 Z" fill="#02050d" />
              <path d="M1040,1500 L1040,1070 L540,1140 L485,1500 Z" fill="#02050d" />
            </g>
          )}
        </g>
      </ParallaxLayer>

      {/* Night fog crossing in front of subject (1.95x depth) */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#ciFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={360} ry={48} fill="url(#ciFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={360} ry={48} fill="url(#ciFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 122} rx={400} ry={56} fill="url(#ciFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 122} rx={400} ry={56} fill="url(#ciFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX3} cy={fogY - 92} rx={290} ry={36} fill="url(#ciFogBand)" opacity={fogOpacity * 0.56} />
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
    <text x={44} y={136} fontSize={22} fill="#8ec6e6" letterSpacing={2}>{line2}</text>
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
    stroke="#030712"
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
    <rect width={720} height={1280} fill="url(#ciVig)" />
  </g>
);

// ============================================================================
// BEAT 1 (0.0 - 8.7s | frames 0 - 260): HOOK
// Dark room desk, glowing monitor/image card with cicada silhouette and "3301",
// THE PUZZLE big title, card CICADA 3301 / JANUARY 2012.
// Camera: Left-to-right pan (-54 -> +54), gentle upward tilt (+18 -> -16), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [248, 260], [1, 0], clamp);
  const cam = makeCam(frame, 0, 260, -54, 54, 18, -16, -0.02, 0.09);

  const titleIn = interpolate(frame, [8, 34], [0, 1], clamp);
  const titleScale = interpolate(frame, [8, 38], [1.14, 1], clamp);
  const subIn = interpolate(frame, [34, 60], [0, 1], clamp);
  const cardIn = interpolate(frame, [60, 92], [0, 1], clamp);
  const cardY = interpolate(frame, [60, 94], [456, 420], clamp) + Math.sin(frame * 0.045) * 3;

  // Slow breathing monitor screen glow (zero flicker)
  const screenPulse = 0.84 + Math.sin(frame * 0.045) * 0.1;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={188} moonR={36} mode="night" horizonY={720} />
        <MidCityLayer cam={cam} frame={frame} baseY={745} rimTint="#2a5a94" />

        {/* Main layer (1.0x): Dark room desk + glowing monitor showing cicada silhouette & "3301" */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Ambient cyan-green monitor light halo */}
          <circle cx={360} cy={705} r={320} fill="url(#ciScreenGlow)" opacity={screenPulse} />

          {/* Dark room desk surface */}
          <polygon
            points="-260,910 980,910 1060,1460 -340,1460"
            fill="#040a18"
            stroke="#1b3a5c"
            strokeWidth={2.6}
          />
          {/* Subtle cyan monitor reflection pool on desk */}
          <ellipse cx={360} cy={955} rx={250} ry={34} fill={CYAN} opacity={0.12 * screenPulse} />

          {/* Monitor stand neck & base */}
          <rect x={332} y={848} width={56} height={58} rx={4} fill="#081326" stroke="#24486b" strokeWidth={2.5} />
          <path
            d="M258,906 L462,906 L484,922 L236,922 Z"
            fill="#0a1830"
            stroke="#2a577d"
            strokeWidth={2.4}
          />

          {/* Glowing desktop monitor housing */}
          <g transform="translate(360,705)">
            <rect x={-228} y={-148} width={456} height={296} rx={14} fill="#061021" stroke="#2b5d7a" strokeWidth={4} />
            {/* Glowing cyan-green screen */}
            <rect x={-210} y={-130} width={420} height={252} rx={6} fill="url(#ciMonitorScreen)" stroke={CYAN} strokeWidth={2.2} />

            {/* Subtle static scanline bands inside screen */}
            {Array.from({length: 12}).map((_, idx) => (
              <line
                key={idx}
                x1={-206}
                y1={-114 + idx * 20}
                x2={206}
                y2={-114 + idx * 20}
                stroke={CYAN}
                strokeWidth={0.8}
                opacity={0.09}
              />
            ))}

            {/* Inner framed image card on screen */}
            <rect x={-166} y={-112} width={332} height={216} rx={6} fill="#031118" stroke={CYAN_DIM} strokeWidth={2} />
            <text x={-152} y={-90} fontFamily={MONO} fontWeight={700} fontSize={12.5} fill={CYAN} opacity={0.85} letterSpacing={1.4}>
              IMG_3301.JPG
            </text>
            <text x={152} y={-90} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={12.5} fill={GOLD} opacity={0.9} letterSpacing={1.4}>
              HIDDEN DATA
            </text>

            {/* Clean drawn cicada silhouette centered on screen */}
            <CicadaSilhouette
              x={0}
              y={-6}
              s={0.98}
              fill="#07222b"
              stroke={CYAN}
              wingFill={CYAN}
              wingOpacity={0.28}
            />

            {/* "3301" signature underneath cicada */}
            <text
              x={0}
              y={90}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={900}
              fontSize={34}
              fill={GOLD}
              letterSpacing={10}
            >
              3301
            </text>

            {/* Power LED dot (steady, no flicker) */}
            <circle cx={192} cy={134} r={3.6} fill={CYAN} opacity={0.88} />
          </g>

          {/* Stylized dark keyboard resting on desk in front of monitor */}
          <g transform="translate(360,966)">
            <polygon points="-166,-16 166,-16 184,22 -184,22" fill="#071224" stroke="#224c6e" strokeWidth={2.2} />
            {[-120, -60, 0, 60, 120].map((kx, i) => (
              <rect key={i} x={kx - 22} y={-6} width={44} height={8} rx={2} fill="#163554" opacity={0.85} />
            ))}
            <rect x={-72} y={7} width={144} height={8} rx={2} fill="#1c4466" opacity={0.85} />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="night" fogOpacity={0.28} fogY={860} />

        <DateStamp line1="JANUARY 2012" line2="ANONYMOUS POST" />

        {/* Big Title: THE PUZZLE */}
        <g transform={`translate(360,256) scale(${titleScale}) translate(-360,-256)`} opacity={titleIn}>
          <text
            x={360}
            y={256}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={62}
            letterSpacing={2.2}
            fill={GOLD}
            stroke="#030712"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE PUZZLE
          </text>
        </g>
        <text
          x={360}
          y={304}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={21}
          letterSpacing={2.2}
          fill={CREAM}
          opacity={subIn}
        >
          ONE IMAGE HID A SECRET TEST
        </text>

        {/* Case Card: CICADA 3301 / JANUARY 2012 */}
        <g transform={`translate(360,${cardY}) rotate(-1.2)`} opacity={cardIn}>
          <rect x={-214} y={-62} width={440} height={134} rx={10} fill="#01030a" opacity={0.82} />
          <rect x={-220} y={-68} width={440} height={134} rx={8} fill={CREAM} stroke="#10203d" strokeWidth={4} />
          <rect x={-220} y={-68} width={440} height={34} rx={4} fill="#0a1630" />
          <text x={0} y={-45} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={CYAN} letterSpacing={2.5}>
            ENCRYPTED TRAIL • 4CHAN
          </text>
          <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38} fill="#0c1830" letterSpacing={3}>
            CICADA 3301
          </text>
          <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={RED} letterSpacing={3.5}>
            JANUARY 2012
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (8.2 - 25.3s | frames 245 - 760): THE POST
// DateStamp JAN 4 2012, image card with text lines "Hello. We are looking for
// highly intelligent individuals." and hidden-data magnifier revealing code rows,
// text A MESSAGE HIDDEN INSIDE.
// Camera: Right-to-left pan (+54 -> -54), gentle downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2Post = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 245, 256, 748, 760);
  const cam = makeCam(frame, 245, 760, 54, -54, -12, 14, 0, 0.08);

  const postHdrOp = fadeWin(frame, 254, 280, 452, 476);
  const hiddenHdrOp = interpolate(frame, [470, 498], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  // Message lines appear cleanly in sync with narration (~f285 -> f440)
  const line1Op = interpolate(frame, [282, 306], [0, 1], clamp);
  const line2Op = interpolate(frame, [310, 338], [0, 1], clamp);
  const line3Op = interpolate(frame, [392, 422], [0, 1], clamp);
  const line4Op = interpolate(frame, [450, 480], [0, 1], clamp);

  // Hidden-data magnifier enters smoothly (~f455) and glides across the image card
  const magOp = interpolate(frame, [454, 486], [0, 1], clamp);
  const magT = smoothGlide(interpolate(frame, [454, 752], [0, 1], clamp));
  const magX = -148 + magT * 296 + Math.sin(frame * 0.035) * 10;
  const magY = 18 + Math.sin(magT * Math.PI * 1.4) * 58;

  const stegoBarOp = interpolate(frame, [488, 520], [0, 1], clamp);

  const hiddenCodeRows = [
    '0x89 50 4E 47 0D 0A 1A 0A  [JPG_HDR]',
    'OUTGUESS_EXTRACT --KEY=3301 --PASS',
    '48 65 6C 6C 6F 2E 20 57 65 20 61 72',
    'CAESAR_SHIFT(+4) -> DECRYPT_LAYER_1',
    'OFFSET 0004A2F0: 01001001 01001101',
    'URL_REDIRECT >> IMGUR / BOOK_CODE',
    '74 6F 20 66 69 6E 64 20 74 68 65 6D',
    'PGP_FINGERPRINT: 7A35 090F 3301 AA',
    'NEXT_STEP: RECORDED_PHONE + .ONION',
    '01110011 01100101 01100011 01110010',
  ];

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={605} moonY={152} moonR={32} mode="bright" horizonY={745} />
        <MidCityLayer cam={cam} frame={frame} baseY={775} rimTint="#3468a3" />

        {/* Main layer (1.0x): Glowing image card + hidden-data magnifier revealing code rows */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Soft ambient cyan screen halo behind card */}
          <circle cx={360} cy={565} r={340} fill="url(#ciScreenGlow)" opacity={0.74} />

          {/* Framed Image Card */}
          <g transform={`translate(360,${562 + floatY})`}>
            {/* Drop shadow */}
            <rect x={-278} y={-206} width={568} height={424} rx={12} fill="#01030a" opacity={0.86} />
            {/* Dark image frame */}
            <rect x={-284} y={-212} width={568} height={424} rx={10} fill="#050c1a" stroke={CYAN} strokeWidth={3.5} />

            {/* Top browser / imageboard file bar */}
            <rect x={-284} y={-212} width={568} height={42} rx={6} fill="#0b1a36" />
            <circle cx={-260} cy={-191} r={5.5} fill={RED} />
            <circle cx={-240} cy={-191} r={5.5} fill={GOLD} />
            <circle cx={-220} cy={-191} r={5.5} fill={CYAN} />
            <text x={14} y={-185} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={CREAM} letterSpacing={2}>
              4CHAN POST • JAN 4, 2012 • 3301.JPG
            </text>

            {/* Dark image canvas */}
            <rect x={-264} y={-156} width={528} height={348} rx={4} fill="#030812" stroke="#1d3c63" strokeWidth={2} />

            {/* Subtle cicada silhouette watermark inside the posted image */}
            <CicadaSilhouette
              x={0}
              y={18}
              s={1.25}
              fill="#061224"
              stroke={CYAN_DIM}
              wingFill={CYAN}
              wingOpacity={0.08}
              opacity={0.42}
            />

            {/* Famous text lines on the posted image */}
            <g fontFamily={MONO} fontWeight={700} textAnchor="middle">
              <text x={0} y={-106} fontSize={27} fill={CREAM} opacity={line1Op} letterSpacing={1.4}>
                Hello.
              </text>
              <text x={0} y={-62} fontSize={23} fill={CREAM} opacity={line2Op} letterSpacing={1}>
                We are looking for highly
              </text>
              <text x={0} y={-26} fontSize={23} fill={GOLD} opacity={line2Op} letterSpacing={1}>
                intelligent individuals.
              </text>
              <text x={0} y={24} fontSize={21} fill={CREAM} opacity={line3Op} letterSpacing={0.9}>
                To find them, we have
              </text>
              <text x={0} y={56} fontSize={21} fill={CREAM} opacity={line3Op} letterSpacing={0.9}>
                devised a test.
              </text>
              <text x={0} y={108} fontSize={18} fill={CYAN} opacity={line4Op} letterSpacing={1.2}>
                There is a message hidden in this image.
              </text>
              <text x={0} y={162} fontSize={28} fontWeight={900} fill={GOLD} opacity={line1Op} letterSpacing={8}>
                3301
              </text>
            </g>

            {/* Hidden-Data Magnifier revealing code rows inside the image */}
            <g transform={`translate(${magX},${magY})`} opacity={magOp}>
              {/* Magnifier shadow */}
              <circle cx={6} cy={8} r={84} fill="#000000" opacity={0.62} />

              {/* Clipped X-ray hidden code layer anchored to card coordinates */}
              <g clipPath="url(#ciMagClip)">
                <g transform={`translate(${-magX},${-magY})`}>
                  <rect x={-264} y={-156} width={528} height={348} fill="#031c21" />
                  {/* Fine cyan hex grid */}
                  {Array.from({length: 14}).map((_, gi) => (
                    <line
                      key={gi}
                      x1={-264}
                      y1={-144 + gi * 26}
                      x2={264}
                      y2={-144 + gi * 26}
                      stroke={CYAN}
                      strokeWidth={0.8}
                      opacity={0.18}
                    />
                  ))}
                  {/* Hidden code rows revealed beneath image pixels */}
                  <g fontFamily={MONO} fontWeight={700} fontSize={14.5} fill={CYAN}>
                    {hiddenCodeRows.map((row, ri) => (
                      <text key={ri} x={-246} y={-126 + ri * 31} opacity={ri % 2 === 0 ? 0.96 : 0.78}>
                        {row}
                      </text>
                    ))}
                  </g>
                </g>
              </g>

              {/* Subtle curved glass sheen & reticle inside lens */}
              <circle cx={0} cy={0} r={80} fill="none" stroke={CYAN} strokeWidth={3} opacity={0.85} />
              <path d="M-56,-34 A66,66 0 0 1 28,-60" fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.28} />
              <line x1={-14} y1={0} x2={14} y2={0} stroke={GOLD} strokeWidth={1.6} opacity={0.78} />
              <line x1={0} y1={-14} x2={0} y2={14} stroke={GOLD} strokeWidth={1.6} opacity={0.78} />

              {/* Magnifier handle & outer gold/navy metallic bezel */}
              <line x1={58} y1={58} x2={122} y2={122} stroke="#0a162b" strokeWidth={20} strokeLinecap="round" />
              <line x1={58} y1={58} x2={122} y2={122} stroke={GOLD} strokeWidth={11} strokeLinecap="round" />
              <circle cx={0} cy={0} r={83} fill="none" stroke="#0b1833" strokeWidth={9} />
              <circle cx={0} cy={0} r={83} fill="none" stroke={GOLD} strokeWidth={3.5} />
            </g>
          </g>

          {/* Lower Steganography Context Strip */}
          <g transform={`translate(360,${838 + floatY})`} opacity={stegoBarOp}>
            <rect x={-280} y={-30} width={560} height={60} rx={8} fill="#071529" fillOpacity={0.92} stroke={CYAN} strokeWidth={2.6} />
            <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={CREAM} letterSpacing={1.8}>
              HIDDEN IMAGE DATA • STEGANOGRAPHY
            </text>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="night" fogOpacity={0.28} fogY={875} />

        <DateStamp line1="JAN 4 2012" line2="THE FIRST POST" />

        {/* Dynamic Beat Header -> A MESSAGE HIDDEN INSIDE */}
        <BigText y={236} text="AN IMAGE ON 4CHAN" size={42} color={CREAM} opacity={postHdrOp} />
        <BigText y={236} text="A MESSAGE HIDDEN INSIDE" size={38} color={GOLD} opacity={hiddenHdrOp} />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (24.8 - 41.0s | frames 745 - 1230): THE TRAIL
// Stylized world map with glowing dots, paper QR posters pinned in several cities,
// telephone handset card, onion/Tor doorway glow, text POSTERS AROUND THE WORLD.
// Camera: Left-to-right pan (-48 -> +48), upward rise (+16 -> -14), dolly-out (+0.08 -> -0.02)
// ============================================================================
const Scene3Trail = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 745, 756, 1218, 1230);
  const cam = makeCam(frame, 745, 1230, -48, 48, 16, -14, 0.08, -0.02);

  const mapIn = interpolate(frame, [752, 784], [0, 1], clamp);
  const qrIn = interpolate(frame, [784, 818], [0, 1], clamp);
  const phoneIn = interpolate(frame, [834, 868], [0, 1], clamp);
  const torIn = interpolate(frame, [884, 918], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  // Glowing global solver city nodes inside world map coordinates [-268..268, -110..110]
  const cities = [
    {x: -182, y: -38, name: 'SEATTLE'},
    {x: -130, y: -12, name: 'MIAMI'},
    {x: 10, y: -44, name: 'PARIS'},
    {x: 42, y: -52, name: 'WARSAW'},
    {x: 162, y: -26, name: 'SEOUL'},
    {x: 186, y: 66, name: 'SYDNEY'},
  ];

  // Smooth audio waveform points for the recorded telephone message card
  const phoneWave = Array.from({length: 22}).map((_, i) => {
    const px = -62 + i * 5.9;
    const h = 4 + Math.abs(Math.sin(i * 0.65 + frame * 0.09)) * 18;
    return {px, h};
  });

  const onionPulse = 0.78 + Math.sin(frame * 0.05) * 0.14;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={612} moonY={148} moonR={32} mode="deep" horizonY={755} />
        <MidCityLayer cam={cam} frame={frame} baseY={785} rimTint="#2b588f" />

        {/* Main layer (1.0x): World map + pinned QR posters + Telephone card + Tor doorway card */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Stylized World Map Card */}
          <g transform={`translate(360,${458 + floatY})`} opacity={mapIn}>
            <rect x={-286} y={-152} width={584} height={314} rx={12} fill="#01030a" opacity={0.85} />
            <rect x={-292} y={-158} width={584} height={314} rx={10} fill="#061226" stroke="#2d6399" strokeWidth={3.2} />
            <rect x={-292} y={-158} width={584} height={36} rx={6} fill="#0c1e3d" />
            <text x={0} y={-134} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={15.5} fill={GOLD} letterSpacing={2.2}>
              GLOBAL PUZZLE TRAIL • SOLVERS WORLDWIDE
            </text>

            {/* Map viewport */}
            <rect x={-274} y={-110} width={548} height={248} rx={4} fill="#040c1c" stroke="#1b3a61" strokeWidth={1.6} />

            {/* Subtle lat/lon grid */}
            {[-180, -90, 0, 90, 180].map((gx) => (
              <line key={gx} x1={gx} y1={-110} x2={gx} y2={138} stroke="#11284a" strokeWidth={1.1} />
            ))}
            {[-50, 14, 78].map((gy) => (
              <line key={gy} x1={-274} y1={gy} x2={274} y2={gy} stroke="#11284a" strokeWidth={1.1} />
            ))}

            {/* Stylized world continents (clean geometric polygons) */}
            <g fill="#12294d" stroke="#366da3" strokeWidth={1.6} strokeLinejoin="round">
              {/* North America */}
              <path d="M-246,-76 L-172,-84 L-112,-66 L-118,-26 L-144,6 L-178,0 L-204,-26 L-240,-42 Z" />
              {/* South America */}
              <path d="M-134,18 L-96,24 L-84,64 L-110,118 L-134,92 L-142,48 Z" />
              {/* Europe */}
              <path d="M-22,-74 L48,-80 L70,-46 L36,-24 L-14,-28 L-28,-48 Z" />
              {/* Africa */}
              <path d="M-26,-16 L36,-18 L66,24 L42,96 L4,102 L-18,46 L-34,14 Z" />
              {/* Asia */}
              <path d="M62,-78 L188,-72 L226,-26 L186,18 L124,22 L76,-12 L56,-44 Z" />
              {/* Australia */}
              <path d="M150,42 L212,40 L224,84 L182,98 L148,74 Z" />
            </g>

            {/* Connecting cooperation arcs between global cities */}
            <g fill="none" stroke={CYAN} strokeWidth={1.8} strokeDasharray="6 5" opacity={0.68}>
              <path d="M-182,-38 Q-86,-94 10,-44" />
              <path d="M-130,-12 Q-46,-68 42,-52" />
              <path d="M42,-52 Q108,-82 162,-26" />
              <path d="M162,-26 Q196,20 186,66" />
              <path d="M-182,-38 Q-158,-22 -130,-12" />
            </g>

            {/* Glowing city dots */}
            {cities.map((c, i) => {
              const rPulse = 10 + Math.sin(frame * 0.055 + i * 1.1) * 3.5;
              return (
                <g key={i} transform={`translate(${c.x},${c.y})`}>
                  <circle r={rPulse} fill={CYAN} opacity={0.28} />
                  <circle r={4.8} fill={GOLD} stroke="#040a18" strokeWidth={1.5} />
                  <text y={-10} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={10.5} fill={CREAM} letterSpacing={1}>
                    {c.name}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Mini pinned QR posters tucked on map edges (Warsaw & Seoul) */}
          <QrPoster x={112} y={546 + floatY} s={0.56} rot={-6} seed={2} label="WARSAW" opacity={qrIn} />
          <QrPoster x={608} y={542 + floatY} s={0.56} rot={5} seed={3} label="SEOUL" opacity={qrIn} />

          {/* Bottom Trio of Trail Cards (QR Posters / Telephone Handset / Tor Onion Doorway) */}
          {/* 1. Paper QR Poster Card (left) */}
          <g transform={`translate(166,${776 + floatY})`} opacity={qrIn}>
            <rect x={-84} y={-102} width={174} height={210} rx={10} fill="#01030a" opacity={0.82} />
            <rect x={-88} y={-106} width={176} height={212} rx={8} fill="#071329" stroke={GOLD} strokeWidth={2.8} />
            <rect x={-88} y={-106} width={176} height={30} rx={5} fill="#0f2142" />
            <text x={0} y={-86} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={13} fill={GOLD} letterSpacing={1.4}>
              QR POSTERS
            </text>
            <QrPoster x={0} y={14} s={0.94} rot={-1.8} seed={5} label="SEATTLE" />
          </g>

          {/* 2. Telephone Handset Card (center) */}
          <g transform={`translate(360,${776 + floatY})`} opacity={phoneIn}>
            <rect x={-84} y={-102} width={174} height={210} rx={10} fill="#01030a" opacity={0.82} />
            <rect x={-88} y={-106} width={176} height={212} rx={8} fill="#071329" stroke={CYAN} strokeWidth={2.8} />
            <rect x={-88} y={-106} width={176} height={30} rx={5} fill="#0f2142" />
            <text x={0} y={-86} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={13} fill={CYAN} letterSpacing={1.4}>
              PHONE LINE
            </text>

            {/* Stylized classic telephone handset silhouette */}
            <g transform="translate(0,-18)">
              <path
                d="M-54,14 C-60,-18 -26,-36 0,-36 C26,-36 60,-18 54,14 C50,24 34,26 28,16 L24,2 C18,-8 -18,-8 -24,2 L-28,16 C-34,26 -50,24 -54,14 Z"
                fill={CREAM}
                stroke="#0f2340"
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              {/* Coiled cord */}
              <path
                d="M-40,22 Q-46,34 -34,36 Q-22,38 -30,48"
                fill="none"
                stroke="#8ec6e6"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            </g>

            {/* Recorded audio waveform bar */}
            <g transform="translate(0,50)">
              <rect x={-72} y={-24} width={144} height={48} rx={4} fill="#030a17" stroke="#1e4269" strokeWidth={1.6} />
              {phoneWave.map((bar, idx) => (
                <line
                  key={idx}
                  x1={bar.px}
                  y1={-bar.h}
                  x2={bar.px}
                  y2={bar.h}
                  stroke={CYAN}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
              ))}
            </g>
            <text x={0} y={94} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={11.5} fill={CREAM} letterSpacing={1.2}>
              RECORDED CLUE
            </text>
          </g>

          {/* 3. Onion / Tor Doorway Glow Card (right) */}
          <g transform={`translate(554,${776 + floatY})`} opacity={torIn}>
            <rect x={-84} y={-102} width={174} height={210} rx={10} fill="#01030a" opacity={0.82} />
            <rect x={-88} y={-106} width={176} height={212} rx={8} fill="#071329" stroke={CYAN} strokeWidth={2.8} />
            <rect x={-88} y={-106} width={176} height={30} rx={5} fill="#0f2142" />
            <text x={0} y={-86} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={13} fill={CYAN} letterSpacing={1.4}>
              TOR DOORWAY
            </text>

            {/* Glowing arched doorway */}
            <g transform="translate(0,8)">
              <circle cx={0} cy={-4} r={66} fill="url(#ciOnionGlow)" opacity={onionPulse} />
              <path
                d="M-46,66 L-46,-14 A46,46 0 0 1 46,-14 L46,66 Z"
                fill="#041c24"
                stroke={CYAN}
                strokeWidth={3}
              />
              <path
                d="M-34,66 L-34,-12 A34,34 0 0 1 34,-12 L34,66 Z"
                fill="#0c3c45"
                opacity={0.78}
              />
              {/* Stylized layered onion emblem inside doorway */}
              <g transform="translate(0,12)">
                <path d="M0,-34 C18,-18 22,6 0,24 C-22,6 -18,-18 0,-34 Z" fill="none" stroke={GOLD} strokeWidth={2.6} />
                <path d="M0,-24 C12,-12 14,4 0,16 C-14,4 -12,-12 0,-24 Z" fill="none" stroke={CYAN} strokeWidth={2.2} />
                <circle cx={0} cy={-2} r={5} fill={CREAM} />
                <path d="M0,-34 L-4,-42 M0,-34 L4,-42" stroke={GOLD} strokeWidth={2} strokeLinecap="round" />
              </g>
            </g>
            <text x={0} y={94} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={11.5} fill={GOLD} letterSpacing={1.4}>
              .ONION HIDDEN
            </text>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="night" fogOpacity={0.26} fogY={875} />

        <DateStamp line1="GLOBAL TRAIL" line2="COOPERATING SOLVERS" />

        <BigText y={236} text="POSTERS AROUND THE WORLD" size={37} color={GOLD} />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (40.5 - 64.3s | frames 1215 - 1930): ROUNDS AND THE BOOK
// Three year cards 2012 SOLVED / 2013 SOLVED stamps, then 2014 opening runic
// book LIBER PRIMUS with most pages dark, text MOSTLY UNREAD.
// Camera: Right-to-left pan (+54 -> -54), gentle downward settle (-14 -> +14), dolly-in (-0.02 -> +0.08)
// ============================================================================
const Scene4RoundsAndBook = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1215, 1226, 1918, 1930);
  const cam = makeCam(frame, 1215, 1930, 54, -54, -14, 14, -0.02, 0.08);

  // Headers: THREE ROUNDS (f1222-1340) -> LIBER PRIMUS (f1340-1435) -> MOSTLY UNREAD (f1435-1930)
  const roundsHdrOp = fadeWin(frame, 1222, 1246, 1326, 1350);
  const bookHdrOp = fadeWin(frame, 1344, 1368, 1424, 1448);
  const unreadHdrOp = interpolate(frame, [1442, 1470], [0, 1], clamp);

  // Year cards stagger smoothly
  const y2012In = interpolate(frame, [1226, 1252], [0, 1], clamp);
  const s2012Scale = interpolate(frame, [1238, 1266], [1.45, 1], clamp);
  const y2013In = interpolate(frame, [1262, 1290], [0, 1], clamp);
  const s2013Scale = interpolate(frame, [1274, 1304], [1.45, 1], clamp);
  const y2014In = interpolate(frame, [1302, 1332], [0, 1], clamp);

  // Liber Primus book smoothly opens (~f1325 -> f1415)
  const bookIn = interpolate(frame, [1316, 1352], [0, 1], clamp);
  const bookSpread = smoothGlide(interpolate(frame, [1325, 1412], [0.12, 1], clamp));
  const unreadStampIn = interpolate(frame, [1450, 1482], [0, 1], clamp);
  const unreadStampScale = interpolate(frame, [1450, 1486], [1.38, 1], clamp);
  const skillsBarIn = interpolate(frame, [1525, 1558], [0, 1], clamp);

  const floatY = Math.sin(frame * 0.042) * 3;
  const glowPulse = 0.8 + Math.sin(frame * 0.04) * 0.14;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={605} moonY={150} moonR={34} mode="deep" horizonY={755} />
        <MidCityLayer cam={cam} frame={frame} baseY={790} rimTint="#2a558c" />

        {/* Main layer (1.0x): Three year cards (2012/2013 SOLVED, 2014) + opening Liber Primus runic book */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* ROW OF THREE YEAR CARDS */}
          <g transform={`translate(0,${372 + floatY})`}>
            {/* 2012 Card + SOLVED Stamp */}
            <g transform="translate(166,0) rotate(-1.5)" opacity={y2012In}>
              <rect x={-82} y={-68} width={170} height={140} rx={8} fill="#01030a" opacity={0.82} />
              <rect x={-86} y={-72} width={172} height={142} rx={7} fill={CREAM} stroke="#10203d" strokeWidth={3.2} />
              <rect x={-86} y={-72} width={172} height={28} rx={4} fill="#0b1833" />
              <text x={0} y={-53} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={13} fill={CYAN} letterSpacing={1.6}>
                ROUND 1 • 4CHAN
              </text>
              <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill="#0b162e" letterSpacing={2}>
                2012
              </text>
              {/* SOLVED stamp */}
              <g transform={`translate(0,34) rotate(-5) scale(${s2012Scale})`}>
                <rect x={-64} y={-20} width={128} height={38} rx={5} fill={CREAM} fillOpacity={0.94} stroke={CYAN_DIM} strokeWidth={3.8} />
                <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={CYAN_DIM} letterSpacing={2.5}>
                  SOLVED
                </text>
              </g>
            </g>

            {/* 2013 Card + SOLVED Stamp */}
            <g transform="translate(360,0) rotate(0.8)" opacity={y2013In}>
              <rect x={-82} y={-68} width={170} height={140} rx={8} fill="#01030a" opacity={0.82} />
              <rect x={-86} y={-72} width={172} height={142} rx={7} fill={CREAM} stroke="#10203d" strokeWidth={3.2} />
              <rect x={-86} y={-72} width={172} height={28} rx={4} fill="#0b1833" />
              <text x={0} y={-53} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={13} fill={CYAN} letterSpacing={1.6}>
                ROUND 2 • JAN 4
              </text>
              <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill="#0b162e" letterSpacing={2}>
                2013
              </text>
              {/* SOLVED stamp */}
              <g transform={`translate(0,34) rotate(4) scale(${s2013Scale})`}>
                <rect x={-64} y={-20} width={128} height={38} rx={5} fill={CREAM} fillOpacity={0.94} stroke={CYAN_DIM} strokeWidth={3.8} />
                <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={CYAN_DIM} letterSpacing={2.5}>
                  SOLVED
                </text>
              </g>
            </g>

            {/* 2014 Card (Twitter -> Liber Primus) */}
            <g transform="translate(554,0) rotate(1.6)" opacity={y2014In}>
              <rect x={-82} y={-68} width={170} height={140} rx={8} fill="#01030a" opacity={0.82} />
              <rect x={-86} y={-72} width={172} height={142} rx={7} fill="#08152e" stroke={GOLD} strokeWidth={3.2} />
              <rect x={-86} y={-72} width={172} height={28} rx={4} fill="#12274f" />
              <text x={0} y={-53} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={13} fill={GOLD} letterSpacing={1.5}>
                ROUND 3 • TWITTER
              </text>
              <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={CREAM} letterSpacing={2}>
                2014
              </text>
              <rect x={-70} y={14} width={140} height={38} rx={5} fill="#040b18" stroke={RED} strokeWidth={3} />
              <text x={0} y={39} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={15} fill={GOLD} letterSpacing={1.4}>
                LIBER PRIMUS
              </text>
            </g>
          </g>

          {/* OPENING RUNIC BOOK: LIBER PRIMUS (mostly dark pages) */}
          <g transform={`translate(360,${676 + floatY})`} opacity={bookIn}>
            {/* Subtle glowing aura behind open book */}
            <ellipse cx={0} cy={-10} rx={300} ry={170} fill="url(#ciBookGlow)" opacity={glowPulse} />

            {/* Book title banner above spine */}
            <rect x={-236} y={-194} width={472} height={34} rx={6} fill="#0b1833" stroke={GOLD} strokeWidth={2.2} />
            <text x={0} y={-172} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.6}>
              LIBER PRIMUS • &quot;FIRST BOOK&quot;
            </text>

            {/* Open book spread scaled smoothly horizontally from spine */}
            <g transform={`scale(${bookSpread}, 1)`}>
              {/* Outer dark leather cover */}
              <rect x={-288} y={-148} width={576} height={320} rx={10} fill="#0b1326" stroke="#3c4d70" strokeWidth={3.5} />
              {/* Gold corner clasps */}
              <path d="M-288,-122 L-288,-148 L-262,-148" fill="none" stroke={GOLD} strokeWidth={4} />
              <path d="M262,-148 L288,-148 L288,-122" fill="none" stroke={GOLD} strokeWidth={4} />
              <path d="M-288,146 L-288,172 L-262,172" fill="none" stroke={GOLD} strokeWidth={4} />
              <path d="M262,172 L288,172 L288,146" fill="none" stroke={GOLD} strokeWidth={4} />

              {/* Left Page: top half dimly lit (partly decrypted), bottom half dark */}
              <rect x={-272} y={-134} width={266} height={292} rx={3} fill="#141e33" stroke="#2d4063" strokeWidth={1.8} />
              {/* Partly decrypted soft top glow zone */}
              <rect x={-270} y={-132} width={262} height={114} rx={2} fill="#1b2d47" />
              <rect x={-270} y={-132} width={262} height={114} rx={2} fill="url(#ciBookGlow)" opacity={0.9} />

              {/* Rows of simple rune-like geometric strokes on Left Page */}
              {/* Top 3 rows: partly decrypted (lit cyan/gold) */}
              <RuneRow x={-246} y={-104} count={12} step={19} seed={11} color={GOLD} opacity={0.92} />
              <RuneRow x={-246} y={-72} count={12} step={19} seed={12} color={CYAN} opacity={0.86} />
              <RuneRow x={-246} y={-40} count={12} step={19} seed={13} color={CREAM} opacity={0.78} />

              {/* Lower 5 rows on left page: dark / unread */}
              <rect x={-270} y={-16} width={262} height={172} fill="#070d1c" opacity={0.88} />
              {[0, 1, 2, 3, 4].map((r) => (
                <RuneRow
                  key={r}
                  x={-246}
                  y={10 + r * 32}
                  count={12}
                  step={19}
                  seed={20 + r}
                  color="#39527a"
                  opacity={0.44}
                />
              ))}

              {/* Right Page: completely dark / shadowed unread runic page */}
              <rect x={6} y={-134} width={266} height={292} rx={3} fill="#060c1a" stroke="#1e2d4d" strokeWidth={1.8} />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => (
                <RuneRow
                  key={r}
                  x={32}
                  y={-104 + r * 34}
                  count={12}
                  step={19}
                  seed={40 + r}
                  color="#2f4569"
                  opacity={0.38}
                />
              ))}

              {/* Central binding spine shadow */}
              <rect x={-8} y={-136} width={16} height={296} fill="#02050d" opacity={0.9} />
              <line x1={0} y1={-136} x2={0} y2={160} stroke="#283c63" strokeWidth={1.6} />

              {/* Small status label on left decrypted corner */}
              <rect x={-262} y={-15} width={168} height={22} rx={3} fill="#0b1f2e" stroke={CYAN} strokeWidth={1.4} />
              <text x={-178} y={0} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={11.5} fill={CYAN} letterSpacing={1.3}>
                PARTLY DECRYPTED
              </text>
            </g>

            {/* Red Stamp over dark pages: MOSTLY UNREAD */}
            <g transform={`translate(128,44) rotate(-6) scale(${unreadStampScale})`} opacity={unreadStampIn}>
              <rect x={-134} y={-32} width={268} height={64} rx={7} fill={CREAM} fillOpacity={0.94} stroke={RED} strokeWidth={5} />
              <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED} letterSpacing={2.5}>
                MOSTLY UNREAD
              </text>
            </g>
          </g>

          {/* Bottom Context Strip (aligns with privacy/security/cryptography narration) */}
          <g transform={`translate(360,${902 + floatY})`} opacity={skillsBarIn}>
            <rect x={-282} y={-28} width={564} height={56} rx={8} fill="#071329" fillOpacity={0.92} stroke={GOLD} strokeWidth={2.5} />
            <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17.5} fill={CREAM} letterSpacing={1.6}>
              PRIVACY • CRYPTOGRAPHY • ANONYMITY
            </text>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="heavy" fogOpacity={0.26} fogY={880} />

        <DateStamp line1="2012 – 2014" line2="THREE ROUNDS" />

        {/* Dynamic Beat Headers: THREE ROUNDS -> LIBER PRIMUS -> MOSTLY UNREAD */}
        <BigText y={236} text="THREE ROUNDS • 2012–2014" size={36} color={CREAM} opacity={roundsHdrOp} />
        <BigText y={236} text="LIBER PRIMUS" size={48} color={GOLD} opacity={bookHdrOp} />
        <BigText y={236} text="MOSTLY UNREAD" size={48} color={GOLD} opacity={unreadHdrOp} />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (63.8 - 80.0s | frames 1915 - 2400): ARCHIVE NOTES
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps PRIVACY? / AGENCY?,
// text STILL UNKNOWN, question WHO WAS BEHIND CICADA 3301?
// Camera: Left-to-right drift (-40 -> +40), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene5ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1915, 1926, 2388, 2400);
  const cam = makeCam(frame, 1915, 2400, -40, 40, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [1924, 1954], [0, 1], clamp);
  // Stamp 1: PRIVACY? (~f1965)
  const stamp1In = interpolate(frame, [1965, 1995], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [1965, 1999], [1.4, 1], clamp);
  // Stamp 2: AGENCY? (~f2012)
  const stamp2In = interpolate(frame, [2012, 2042], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2012, 2046], [1.4, 1], clamp);
  // Banner: STILL UNKNOWN inside folder (~f2094)
  const unknownBannerIn = interpolate(frame, [2094, 2126], [0, 1], clamp);

  // Top BigText: STILL UNKNOWN (~f2088 - f2308) -> Question (~f2314 - f2400)
  const unknownTopOp = fadeWin(frame, 2088, 2116, 2296, 2320);
  const questionOp = interpolate(frame, [2316, 2344], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={40} mode="deep" showHorizon={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm desk lamp pool */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="url(#ciWallGrad)" opacity={0.86} />
          {/* Tall window blinds revealing deep digital night sky */}
          <g transform="translate(525,165)">
            <rect x={-110} y={-80} width={220} height={290} fill="#081633" stroke="#254878" strokeWidth={4} />
            {Array.from({length: 11}).map((_, i) => (
              <line key={i} x1={-106} y1={-60 + i * 24} x2={106} y2={-60 + i * 24} stroke="#142d59" strokeWidth={5} />
            ))}
          </g>
          {/* Steel archive filing cabinets */}
          {[-190, -20, 150, 560, 730].map((cx, idx) => (
            <g key={idx} transform={`translate(${cx},310)`}>
              <rect x={0} y={0} width={145} height={740} fill="#071126" stroke="#1a345e" strokeWidth={3} />
              {[0, 1, 2, 3].map((d) => (
                <g key={d} transform={`translate(14,${24 + d * 172})`}>
                  <rect width={117} height={152} rx={3} fill="#0a1836" stroke="#204070" strokeWidth={2} />
                  <rect x={36} y={24} width={45} height={20} rx={2} fill="#1a345e" />
                  <rect x={42} y={76} width={33} height={9} rx={4} fill="#5c8ab5" />
                </g>
              ))}
            </g>
          ))}
          <circle cx={360} cy={560} r={340} fill="url(#ciLampPool)" />
        </ParallaxLayer>

        {/* Main layer (1.0x): Archive case-file folder + PRIVACY? / AGENCY? stamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-320,875 L1040,875 L1040,1360 L-320,1360 Z" fill="#040b1a" stroke="#1d3861" strokeWidth={3} />

          {/* Manila Case-File Folder */}
          <g transform={`translate(360,${660 + floatY}) rotate(-1.1)`} opacity={folderIn}>
            <rect x={-292} y={-236} width={604} height={512} rx={12} fill="#010308" opacity={0.78} />
            {/* Back folder tab */}
            <path
              d="M-300,-244 L-300,-284 Q-300,-296 -288,-296 L46,-296 Q62,-296 72,-282 L94,-244 L300,-244 L300,264 L-300,264 Z"
              fill="#c9b896"
              stroke="#78694e"
              strokeWidth={3}
            />
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={20} fill="#0f1d36" letterSpacing={2}>
              FILE # CICADA • 3301
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#0a1630" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={2.8}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Factual Cicada 3301 summary metadata */}
            <g fontFamily={MONO} fontWeight={700} fontSize={19} fill="#101f38">
              <text x={-246} y={-124}>FIRST POST: JAN 4, 2012 (4CHAN)</text>
              <text x={-246} y={-84}>ROUNDS:     2012, 2013, 2014</text>
              <text x={-246} y={-44}>BOOK:       LIBER PRIMUS (RUNIC)</text>
              <text x={-246} y={-4}>LAST PGP:   2016 &amp; 2017 SIGNED</text>
              <text x={-246} y={36}>IDENTITY:   NO MEMBER CONFIRMED</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: PRIVACY? */}
            <g transform={`translate(-126,114) rotate(-4.5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-122} y={-34} width={244} height={68} rx={8} fill={CREAM} fillOpacity={0.9} stroke={RED} strokeWidth={5.5} />
              <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={RED} letterSpacing={2.5}>
                PRIVACY?
              </text>
            </g>

            {/* Stamp 2: AGENCY? */}
            <g transform={`translate(130,114) rotate(3.8) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-116} y={-34} width={232} height={68} rx={8} fill={CREAM} fillOpacity={0.9} stroke="#0d1f40" strokeWidth={5.5} />
              <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill="#0d1f40" letterSpacing={3}>
                AGENCY?
              </text>
            </g>

            {/* Bottom Summary Banner: STILL UNKNOWN */}
            <g transform="translate(0,206) rotate(0.8)" opacity={unknownBannerIn}>
              <rect x={-254} y={-40} width={508} height={80} rx={8} fill="#0a1630" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={3.5}>
                STILL UNKNOWN
              </text>
              <text y={25} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={CREAM} letterSpacing={1.5}>
                NO AUTHENTICATED POST SINCE 2017
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — CICADA 3301" />

        {/* Text: STILL UNKNOWN */}
        <g opacity={unknownTopOp}>
          <BigText y={248} text="STILL UNKNOWN" size={46} color={GOLD} />
        </g>

        {/* Key Open Question: WHO WAS BEHIND CICADA 3301? */}
        <g opacity={questionOp}>
          <BigText y={226} text="WHO WAS BEHIND" size={38} color={CREAM} />
          <BigText y={276} text="CICADA 3301?" size={44} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (79.5 - 87.5s | frames 2385 - 2625): END CARD
// Thirteenth drawer opening gold light, dark digital city behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle right-to-left drift (+28 -> -28), downward settle (-14 -> +14), dolly-in (-0.01 -> +0.07)
// ============================================================================
const Scene6EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2385, 2396], [0, 1], clamp);
  const cam = makeCam(frame, 2385, 2625, 28, -28, -14, 14, -0.01, 0.07);

  const qIn = interpolate(frame, [2394, 2422], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2404, 2535], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2420, 2454], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={170} moonR={40} mode="night" horizonY={770} />
        <MidCityLayer cam={cam} frame={frame} baseY={810} rimTint="#2a558c" />

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif + subtle cicada sky echo */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g opacity={0.28}>
            <CicadaSilhouette x={360} y={450} s={0.9} fill="#061426" stroke={CYAN} wingFill={CYAN} wingOpacity={0.2} />
          </g>

          <g transform="translate(360,645)">
            {/* Cabinet outer housing */}
            <rect x={-236} y={-146} width={472} height={292} rx={10} fill="#071226" stroke="#2c5587" strokeWidth={4} />
            <rect x={-216} y={-126} width={432} height={252} rx={4} fill="#020612" />

            {/* Warm golden mystery light rising out of the opening drawer */}
            <polygon
              points={`-200,${-28 + drawerSlide * 22} 200,${-28 + drawerSlide * 22} 274,-236 -274,-236`}
              fill="url(#ciDrawerGlow)"
              opacity={0.28 + 0.72 * drawerSlide}
            />

            {/* Manila case file peeking out inside the drawer */}
            <g transform={`translate(0,${-42 - drawerSlide * 26})`}>
              <path d="M-164,34 L-164,-28 L120,-28 L138,-10 L164,-10 L164,34 Z" fill={CREAM} opacity={0.92} />
              <text x={-148} y={-4} fontFamily={MONO} fontWeight={900} fontSize={15} fill="#0d1b36">
                EP. 35 — THE PUZZLE
              </text>
            </g>

            {/* Sliding Drawer #13 front panel */}
            <g transform={`translate(0,${drawerSlide * 46})`}>
              <polygon points="-208,-46 -188,-92 188,-92 208,-46" fill="#0d1d3d" stroke="#36649c" strokeWidth={2.5} />
              <rect x={-212} y={-46} width={424} height={154} rx={6} fill="#091630" stroke={GOLD} strokeWidth={3.5} />
              <rect x={-196} y={-32} width={392} height={126} rx={4} fill="#050e21" stroke="#234878" strokeWidth={2} />

              {/* Brass label holder */}
              <rect x={-94} y={-16} width={188} height={42} rx={4} fill="#0f2145" stroke={GOLD} strokeWidth={2.5} />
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

        <ForegroundLayer cam={cam} frame={frame} mode="night" fogOpacity={0.22} fogY={825} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 35 — THE PUZZLE" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={260} text="WHO WAS BEHIND" size={38} color={CREAM} />
          <BigText y={320} text="CICADA 3301?" size={44} color={GOLD} />
        </g>

        {/* CTA Banner */}
        <g transform="translate(360,910)" opacity={ctaIn}>
          <rect x={-286} y={-52} width={572} height={106} rx={12} fill="#061126" fillOpacity={0.92} stroke={RED} strokeWidth={4} />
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

export const ZelvaCicada = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#020510'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-cicada.mp3')} />
      {frame < 262 && <Scene1Hook />}
      {frame >= 245 && frame < 762 && <Scene2Post />}
      {frame >= 745 && frame < 1232 && <Scene3Trail />}
      {frame >= 1215 && frame < 1932 && <Scene4RoundsAndBook />}
      {frame >= 1915 && frame < 2402 && <Scene5ArchiveNotes />}
      {frame >= 2385 && <Scene6EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
