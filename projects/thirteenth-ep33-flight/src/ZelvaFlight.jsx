import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_flight';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep33 THE LOST SQUADRON — Flight 19 (84.5s, 2535 frames @30fps)
// Night File 2.5D parallax edition: deep blue Atlantic dusk sea, cream/gold/amber accents,
// clean five-Avenger formation silhouettes (fuselage, two wings, tail, propeller blur disc),
// PBM Mariner flying-boat fading into fog, wandering compass needle, nautical map & search grid,
// deep layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// slow sin motion only (zero flicker), overlapping crossfades (never a black frame),
// respectful memorial tone (no crash depiction, no supernatural imagery).
// Beats (frames):
//   1 Hook (0.0 - 8.3s):                 0 - 250
//   2 Departure (7.8 - 15.0s):         235 - 450
//   3 Compasses Out (14.5 - 26.7s):    435 - 800
//   4 The Turn East (26.2 - 42.3s):    785 - 1270
//   5 Rescue & Search (41.8 - 57.3s): 1255 - 1720
//   6 Archive Notes (56.8 - 77.3s):   1705 - 2320
//   7 End Card (76.8 - 84.5s):        2305 - 2535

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
      {/* Deep blue Atlantic dusk sky */}
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#020814" />
        <stop offset="34%" stopColor="#071b33" />
        <stop offset="68%" stopColor="#103252" />
        <stop offset="100%" stopColor="#1b486b" />
      </linearGradient>
      {/* Slightly brighter late-afternoon coastal dusk sky for departure */}
      <linearGradient id="nfDuskBright" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#040d1e" />
        <stop offset="36%" stopColor="#0d2542" />
        <stop offset="70%" stopColor="#184063" />
        <stop offset="100%" stopColor="#28587a" />
      </linearGradient>
      {/* Deep Atlantic twilight/night sky for search, archive & late flight */}
      <linearGradient id="nfDeepNightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02060f" />
        <stop offset="48%" stopColor="#061426" />
        <stop offset="100%" stopColor="#0e2640" />
      </linearGradient>
      {/* Deep blue dusk Atlantic ocean surface */}
      <linearGradient id="nfOceanGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#102e4a" />
        <stop offset="28%" stopColor="#091d33" />
        <stop offset="66%" stopColor="#051224" />
        <stop offset="100%" stopColor="#020812" />
      </linearGradient>
      {/* Subtle Atlantic marine sky veil */}
      <linearGradient id="nfNightVeil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#286487" stopOpacity="0" />
        <stop offset="34%" stopColor="#3c7ea6" stopOpacity="0.14" />
        <stop offset="68%" stopColor="#5897b8" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#286487" stopOpacity="0" />
      </linearGradient>
      {/* Warm dusk amber horizon strip */}
      <linearGradient id="nfHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3d6e8f" stopOpacity="0" />
        <stop offset="48%" stopColor="#d9944a" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#08192b" stopOpacity="0" />
      </linearGradient>
      {/* Western sunset glow on left side (Beat 4: The Turn East) */}
      <radialGradient id="nfWestSunset" cx="8%" cy="56%" r="62%">
        <stop offset="0%" stopColor="#ffd77a" stopOpacity="0.88" />
        <stop offset="24%" stopColor="#f29b38" stopOpacity="0.54" />
        <stop offset="56%" stopColor="#9e4d26" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#07172b" stopOpacity="0" />
      </radialGradient>
      {/* Lit western Florida coastline amber glow */}
      <linearGradient id="nfCoastGlow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffd670" stopOpacity="0.82" />
        <stop offset="45%" stopColor="#ffaa3b" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </linearGradient>
      {/* Marine fog band */}
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#82b0c9" stopOpacity="0" />
        <stop offset="28%" stopColor="#a6cde0" stopOpacity="0.72" />
        <stop offset="72%" stopColor="#8bb7cf" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#82b0c9" stopOpacity="0" />
      </linearGradient>
      {/* Pale moon halo */}
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e3f3ff" stopOpacity="0.44" />
        <stop offset="42%" stopColor="#7cb4cc" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#4c849e" stopOpacity="0" />
      </radialGradient>
      {/* Archive wall background */}
      <linearGradient id="nfWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#091524" />
        <stop offset="55%" stopColor="#0d1f33" />
        <stop offset="100%" stopColor="#060d18" />
      </linearGradient>
      {/* Desk lamp warm pool */}
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.42" />
        <stop offset="48%" stopColor="#f59e33" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#f59e33" stopOpacity="0" />
      </radialGradient>
      {/* Search corridor sweep highlight */}
      <linearGradient id="nfSearchSweep" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0" />
        <stop offset="50%" stopColor="#ffd21f" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Drawer glow */}
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.84" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Vignette */}
      <radialGradient id="nfVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
      </radialGradient>
      <filter id="nfFgBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.6" />
      </filter>
      <filter id="nfFogSoft" x="-20%" y="-45%" width="140%" height="190%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  </svg>
);

// Clean TBM Avenger torpedo bomber silhouette:
// sturdy radial-engine fuselage + canopy, two distinct wings, vertical + horizontal tail, propeller blur disc.
// Slow smooth sin shimmer on propeller disc only (zero flicker).
const AvengerSilhouette = ({
  x = 0,
  y = 0,
  s = 1,
  dir = 1, // 1 facing right, -1 facing left
  bank = 0,
  frame = 0,
  phase = 0,
  rim = '#7fa9c4',
  opacity = 1,
}) => {
  const bob = Math.sin(frame * 0.045 + phase) * 3.5;
  const propPulse = 0.24 + Math.sin(frame * 0.14 + phase) * 0.06;
  const fill = '#06111e';

  return (
    <g
      transform={`translate(${x},${y + bob}) rotate(${bank}) scale(${dir * s},${s})`}
      opacity={opacity}
    >
      {/* Far wing (upper/back wing clearly separated from fuselage) */}
      <polygon
        points="16,-7 -16,-31 -32,-27 -6,-4"
        fill="#081626"
        stroke={rim}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      {/* Horizontal tailplane stabilizer */}
      <polygon
        points="-42,-4 -60,-10 -65,-7 -46,-1"
        fill="#081626"
        stroke={rim}
        strokeWidth={1.2}
      />
      {/* Vertical tail fin */}
      <path
        d="M-36,-4 L-52,-25 L-60,-23 L-56,-2 Z"
        fill={fill}
        stroke={rim}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Fuselage: blunt radial engine cowling, long Avenger greenhouse canopy, tapered tail */}
      <path
        d="M46,-9 C50,-6 50,5 46,8 L24,10 C4,12 -22,8 -57,2 L-58,-4 L-26,-8 L-10,-14 L18,-14 L28,-9 Z"
        fill={fill}
        stroke={rim}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      {/* Subtle cockpit greenhouse glint */}
      <path
        d="M-7,-12 L16,-12 L22,-8 L-11,-8 Z"
        fill="#8cb8d1"
        opacity={0.28}
      />
      {/* Near wing (swept outward & slightly down in clean 3/4 view) */}
      <polygon
        points="24,1 -18,26 -38,23 -4,-1"
        fill="#0a1a2d"
        stroke={rim}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Propeller blur disc at radial nose */}
      <ellipse
        cx={52}
        cy={-1}
        rx={4.8}
        ry={22}
        fill="#d6ecf7"
        fillOpacity={propPulse}
        stroke="#e6f5ff"
        strokeOpacity={propPulse + 0.16}
        strokeWidth={1.2}
      />
      <ellipse
        cx={52}
        cy={-1}
        rx={2.2}
        ry={14}
        fill="#ffffff"
        fillOpacity={propPulse * 0.7}
      />
      <circle cx={49.5} cy={-1} r={2.6} fill="#9fc2d9" />
    </g>
  );
};

// Reusable EXACTLY FIVE TBM Avengers formation in classic Naval echelon/V layout
const FiveAvengerFormation = ({
  x = 360,
  y = 660,
  s = 1,
  dir = 1,
  bank = -4,
  frame = 0,
  rim = '#86b2cc',
  spread = 1,
  opacity = 1,
}) => {
  // Strictly 5 aircraft: Flight Leader + 4 wingmen
  const planes = [
    {dx: 138 * spread, dy: -62 * spread, ps: 0.94, ph: 0.0},
    {dx: 42 * spread, dy: -18 * spread, ps: 1.06, ph: 1.1},
    {dx: -64 * spread, dy: 24 * spread, ps: 1.16, ph: 2.3},
    {dx: 18 * spread, dy: 64 * spread, ps: 0.98, ph: 3.4},
    {dx: -146 * spread, dy: -14 * spread, ps: 0.86, ph: 4.5},
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {planes.map((p, idx) => (
        <AvengerSilhouette
          key={idx}
          x={p.dx * dir}
          y={p.dy}
          s={p.ps}
          dir={dir}
          bank={bank}
          frame={frame}
          phase={p.ph}
          rim={rim}
        />
      ))}
    </g>
  );
};

// Clean PBM Mariner flying-boat silhouette (Beat 5 rescue plane fading into fog):
// deep flying-boat hull, high gull wings with twin engines & twin prop blur discs, twin-fin H-tail.
const MarinerSilhouette = ({
  x = 360,
  y = 460,
  s = 1,
  bank = -2,
  frame = 0,
  opacity = 1,
}) => {
  const bob = Math.sin(frame * 0.04) * 3;
  const propPulse = 0.24 + Math.sin(frame * 0.13) * 0.06;
  const fill = '#071322';
  const rim = '#97bfd6';

  return (
    <g transform={`translate(${x},${y + bob}) rotate(${bank}) scale(${s})`} opacity={opacity}>
      {/* Far gull wing + far engine nacelle + far propeller blur disc */}
      <polygon
        points="22,-18 -26,-52 -46,-47 -4,-13"
        fill="#09182b"
        stroke={rim}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <rect x={-4} y={-40} width={22} height={9} rx={3} fill={fill} stroke={rim} strokeWidth={1.3} />
      <ellipse
        cx={21}
        cy={-35.5}
        rx={3.6}
        ry={16}
        fill="#d6ecf7"
        fillOpacity={propPulse}
        stroke="#e6f5ff"
        strokeOpacity={propPulse + 0.15}
        strokeWidth={1.1}
      />

      {/* Far twin tail fin & horizontal stabilizer */}
      <polygon points="-58,-12 -86,-28 -94,-24 -70,-8" fill="#09182b" stroke={rim} strokeWidth={1.3} />
      <polygon points="-64,-12 -84,-8 -90,-13 -68,-16" fill="#081626" stroke={rim} strokeWidth={1.2} />

      {/* Deep PBM Mariner flying-boat hull */}
      <path
        d="M66,-8 C74,-4 76,6 68,14 C50,20 12,21 -22,15 L-74,4 L-76,-4 L-32,-12 L16,-20 L48,-16 Z"
        fill={fill}
        stroke={rim}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
      {/* Nose cockpit glass highlight */}
      <path d="M36,-15 L54,-11 L52,-6 L34,-8 Z" fill="#9bc7de" opacity={0.32} />

      {/* Near twin vertical tail fin (canted PBM dihedral fin) */}
      <polygon points="-64,-6 -82,-32 -92,-28 -76,-3" fill={fill} stroke={rim} strokeWidth={1.6} />

      {/* Near gull wing + near engine nacelle + near propeller blur disc + wingtip float */}
      <polygon
        points="28,-6 -24,26 -48,22 -6,-10"
        fill="#0b1d32"
        stroke={rim}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <rect x={4} y={0} width={25} height={11} rx={3.5} fill={fill} stroke={rim} strokeWidth={1.4} />
      <ellipse
        cx={32}
        cy={5.5}
        rx={4.4}
        ry={19}
        fill="#d6ecf7"
        fillOpacity={propPulse}
        stroke="#e6f5ff"
        strokeOpacity={propPulse + 0.16}
        strokeWidth={1.2}
      />
      {/* Underwing stabilizing pontoon float */}
      <ellipse cx={-28} cy={29} rx={12} ry={3.5} fill={fill} stroke={rim} strokeWidth={1.2} />
    </g>
  );
};

// FAR LAYER (0.15x): Overscanned Atlantic dusk sky, static stars (zero flicker),
// optional western sunset glow, pale moon with halo, slow dusk clouds, far ocean horizon.
const FarSkyLayer = ({
  cam,
  frame,
  moonX = 560,
  moonY = 195,
  moonR = 38,
  mode = 'dusk', // 'dusk' | 'bright' | 'night'
  showMoon = true,
  showHorizon = true,
  sunsetWest = false,
  horizonY = 740,
}) => {
  const cloud1 = ((frame * 0.22) % 1360) - 260;
  const cloud2 = ((frame * 0.15 + 640) % 1360) - 260;
  const veilDrift = Math.sin(frame * 0.02) * 30;
  const skyGrad =
    mode === 'bright'
      ? 'url(#nfDuskBright)'
      : mode === 'night'
        ? 'url(#nfDeepNightSky)'
        : 'url(#nfSky)';
  const cloudFill = mode === 'night' ? '#091627' : '#0f2740';
  const cloudRim = sunsetWest ? '#b87b46' : mode === 'night' ? '#1e3957' : '#315d80';
  const starOp = mode === 'night' ? 0.88 : sunsetWest ? 0.56 : 0.74;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Optional warm amber sunset glow on western/left horizon (Beat 4) */}
      {sunsetWest && (
        <rect x={-260} y={-120} width={1180} height={1160} fill="url(#nfWestSunset)" opacity={0.95} />
      )}

      {/* Static starfield (zero flicker) */}
      <g opacity={starOp}>
        {Array.from({length: 92}).map((_, i) => {
          const sx = -200 + rnd(i, 11) * 1120;
          const sy = -140 + rnd(i, 12) * 580;
          const r = 0.7 + rnd(i, 13) * 1.4;
          const baseOp = 0.24 + rnd(i, 15) * 0.56;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#d6efff" opacity={baseOp} />;
        })}
      </g>

      {/* Subtle slow-drifting marine twilight veil */}
      <path
        d={`M${-240 + veilDrift},265 Q140,205 390,248 Q670,295 980,220 L980,325 Q660,390 380,340 Q120,300 ${-240 + veilDrift},365 Z`}
        fill="url(#nfNightVeil)"
        opacity={mode === 'night' ? 0.45 : 0.8}
      />

      {/* Pale moon over the Atlantic */}
      {showMoon && (
        <g transform={`translate(${moonX},${moonY})`}>
          <circle r={moonR * 3.1} fill="url(#nfMoonHalo)" opacity={0.86} />
          <circle r={moonR} fill="#e6f0f8" opacity={0.84} />
          <circle cx={-moonR * 0.22} cy={-moonR * 0.16} r={moonR * 0.22} fill="#aec4d6" opacity={0.28} />
          <circle cx={moonR * 0.24} cy={moonR * 0.18} r={moonR * 0.15} fill="#aec4d6" opacity={0.24} />
        </g>
      )}

      {/* Slow drifting upper Atlantic clouds */}
      <g opacity={0.54}>
        {[
          {x: cloud1, y: 240, s: 1.06},
          {x: cloud1 - 1360, y: 240, s: 1.06},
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

      {/* Far Atlantic dusk ocean & horizon glow */}
      {showHorizon && (
        <g>
          <rect x={-260} y={horizonY - 125} width={1240} height={210} fill="url(#nfHorizonHaze)" />
          <rect x={-260} y={horizonY} width={1240} height={820} fill="url(#nfOceanGrad)" />
          <line
            x1={-260}
            y1={horizonY}
            x2={980}
            y2={horizonY}
            stroke={sunsetWest ? '#e8a258' : '#4a7fa3'}
            strokeWidth={2}
            opacity={0.62}
          />
          {/* Slow sinusoidal moonlight / dusk shimmer reflections on far sea (no flicker) */}
          {Array.from({length: 10}).map((_, i) => {
            const ry = horizonY + 18 + i * 28;
            const drift = Math.sin(frame * 0.03 + i * 1.1) * 14;
            const cx = sunsetWest ? 110 + i * 12 : moonX + drift;
            const rw = 120 - i * 5;
            return (
              <ellipse
                key={i}
                cx={cx + drift * 0.5}
                cy={ry}
                rx={Math.max(24, rw)}
                ry={3.2}
                fill={sunsetWest ? '#ffbf66' : '#8bc1de'}
                opacity={0.22 - i * 0.015}
              />
            );
          })}
        </g>
      )}
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Distant cloud banks, low island / key silhouettes, optional lit western Florida coastline,
// and rolling deep blue Atlantic dusk swells.
const MidOceanLayer = ({
  cam,
  frame,
  baseY = 775,
  showIslands = true,
  showLitCoast = false,
  sunsetWest = false,
}) => {
  const bankDrift = Math.sin(frame * 0.018) * 26;
  const swellShift1 = Math.sin(frame * 0.032) * 32;
  const swellShift2 = Math.sin(frame * 0.026 + 1.8) * 38;
  const coastBreathe = 1 + Math.sin(frame * 0.038) * 0.04;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Mid-distance towering Atlantic dusk cloud banks along horizon */}
      <g opacity={0.68} transform={`translate(${bankDrift},0)`}>
        <path
          d={`M-300,${baseY - 4} Q-200,${baseY - 96} -70,${baseY - 62} Q45,${baseY - 122} 175,${baseY - 56}
              Q295,${baseY - 104} 425,${baseY - 50} Q560,${baseY - 118} 700,${baseY - 58}
              Q840,${baseY - 98} 1020,${baseY - 38} L1020,${baseY + 24} L-300,${baseY + 24} Z`}
          fill="#0a1f36"
          stroke={sunsetWest ? '#9e6c3f' : '#254c6e'}
          strokeWidth={1.8}
        />
      </g>

      {/* Distant flat Atlantic islands / cays silhouettes */}
      {showIslands && (
        <g>
          <path
            d={`M-240,${baseY + 12} Q-140,${baseY - 16} -20,${baseY + 12} Z`}
            fill="#051120"
            stroke="#1d3c57"
            strokeWidth={1.4}
          />
          <path
            d={`M460,${baseY + 16} Q545,${baseY - 10} 650,${baseY + 16} Z`}
            fill="#051120"
            stroke="#1d3c57"
            strokeWidth={1.4}
          />
          <path
            d={`M720,${baseY + 14} Q815,${baseY - 18} 940,${baseY + 14} Z`}
            fill="#051120"
            stroke="#1d3c57"
            strokeWidth={1.4}
          />
        </g>
      )}

      {/* Optional lit Florida coastline strip on west/left edge (Beat 4) */}
      {showLitCoast && (
        <g>
          {/* Warm coastal horizon glow spreading off the western shore */}
          <rect
            x={-260}
            y={baseY - 46}
            width={480}
            height={102}
            fill="url(#nfCoastGlow)"
            opacity={0.78 * coastBreathe}
          />
          {/* Low Florida mainland silhouette on left */}
          <path
            d={`M-280,${baseY + 22} L-280,${baseY - 16} Q-120,${baseY - 22} 28,${baseY - 10}
                Q125,${baseY - 4} 194,${baseY + 16} L194,${baseY + 26} Z`}
            fill="#0b1826"
            stroke="#e09c46"
            strokeWidth={2}
          />
          {/* Steady warm coastal town lights along the western shoreline */}
          {[-140, -98, -62, -24, 12, 46, 78, 108, 138, 162].map((lx, i) => (
            <g key={i} transform={`translate(${lx},${baseY + 4 - (i % 3) * 2})`}>
              <circle r={8} fill={AMBER} opacity={0.22} />
              <circle r={2.4} fill="#fff2c2" opacity={0.92} />
            </g>
          ))}
          <text
            x={92}
            y={baseY - 26}
            fontFamily={MONO}
            fontWeight={900}
            fontSize={15}
            fill={GOLD}
            letterSpacing={1.8}
            opacity={0.86}
          >
            WEST • LIT COAST
          </text>
        </g>
      )}

      {/* Midground rolling Atlantic dusk ocean waves */}
      <g>
        <path
          d={`M${-340 + swellShift1},${baseY + 42} Q-140,${baseY + 24} 60,${baseY + 44}
              Q260,${baseY + 64} 460,${baseY + 40} Q660,${baseY + 18} 860,${baseY + 42}
              Q1020,${baseY + 60} 1120,${baseY + 42} L1120,1480 L-340,1480 Z`}
          fill="#07192c"
          stroke={sunsetWest ? '#5e564a' : '#234c6b'}
          strokeWidth={2}
        />
        <path
          d={`M${-340 - swellShift2},${baseY + 116} Q-120,${baseY + 92} 110,${baseY + 118}
              Q340,${baseY + 144} 570,${baseY + 112} Q800,${baseY + 86} 1120,${baseY + 120}
              L1120,1480 L-340,1480 Z`}
          fill="#051324"
          stroke="#1b3e59"
          strokeWidth={2}
        />
        <path
          d={`M${-340 + swellShift1 * 0.8},${baseY + 215} Q-90,${baseY + 190} 170,${baseY + 218}
              Q420,${baseY + 244} 680,${baseY + 210} Q910,${baseY + 185} 1120,${baseY + 215}
              L1120,1480 L-340,1480 Z`}
          fill="#030d1a"
          stroke="#15324a"
          strokeWidth={1.8}
        />
      </g>
    </ParallaxLayer>
  );
};

// FOREGROUND LAYER (1.72x blurred foreground dusk clouds/fog banks + 1.95x fog crossing in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'clouds', // 'clouds' | 'fog' | 'archive'
  fogOpacity = 0.28,
  fogY = 820,
}) => {
  const fogX1 = -340 + ((frame * 1.18) % 1560);
  const fogX2 = -340 + ((frame * 0.82 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 0.96 + 420) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.9}>
          {mode === 'clouds' && (
            <g>
              {/* Blurred upper dusk cloud wisps framing corners */}
              <path
                d="M-280,-120 L225,-120 Q130,22 -12,86 Q-130,132 -280,152 Z"
                fill="#030b16"
                opacity={0.84}
              />
              <path
                d="M1000,-120 L505,-120 Q600,28 742,94 Q858,138 1000,158 Z"
                fill="#030b16"
                opacity={0.84}
              />
              {/* Blurred lower marine fog / cloud bank framing edges */}
              <path d="M-320,1500 L-320,1045 Q-105,990 105,1125 L175,1500 Z" fill="#030a15" opacity={0.88} />
              <path d="M1040,1500 L1040,1040 Q825,990 615,1125 L545,1500 Z" fill="#030a15" opacity={0.88} />
            </g>
          )}
          {mode === 'fog' && (
            <g>
              {/* Heavier Atlantic sea-fog banks framing rescue beat */}
              <path d="M-280,-120 L185,-120 Q85,38 -55,116 L-280,158 Z" fill="#051120" opacity={0.86} />
              <path d="M1000,-120 L545,-120 Q645,38 785,116 L1000,158 Z" fill="#051120" opacity={0.86} />
              <ellipse cx={-60} cy={620} rx={180} ry={290} fill="#142d42" opacity={0.34} />
              <ellipse cx={780} cy={580} rx={190} ry={300} fill="#142d42" opacity={0.36} />
              <path d="M-320,1500 L-320,1075 L165,1140 L215,1500 Z" fill="#020812" />
              <path d="M1040,1500 L1040,1075 L555,1140 L505,1500 Z" fill="#020812" />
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

      {/* Atlantic sea fog crossing in front of subject (1.95x depth) */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#nfFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={360} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={360} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 122} rx={400} ry={56} fill="url(#nfFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 122} rx={400} ry={56} fill="url(#nfFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX3} cy={fogY - 94} rx={290} ry={36} fill="url(#nfFogBand)" opacity={fogOpacity * 0.58} />
          </g>
        </ParallaxLayer>
      )}
    </>
  );
};

// Monospace Night File DateStamp (verbatim from reference)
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
// BEAT 1 (0.0 - 8.3s | frames 0 - 250): HOOK
// Five Avenger silhouettes over dark ocean at dusk, THE LOST SQUADRON big title,
// card FLIGHT 19 / ATLANTIC.
// Camera: Left-to-right pan (-54 -> +54), gentle upward tilt (+18 -> -16), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [240, 250], [1, 0], clamp);
  const cam = makeCam(frame, 0, 250, -54, 54, 18, -16, -0.02, 0.09);

  const titleIn = interpolate(frame, [8, 34], [0, 1], clamp);
  const titleScale = interpolate(frame, [8, 38], [1.14, 1], clamp);
  const subIn = interpolate(frame, [34, 60], [0, 1], clamp);
  const cardIn = interpolate(frame, [62, 94], [0, 1], clamp);
  const cardY = interpolate(frame, [62, 96], [462, 428], clamp) + Math.sin(frame * 0.045) * 3;
  const formDriftX = interpolate(frame, [0, 250], [-36, 48], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={195} moonR={38} mode="dusk" horizonY={745} />
        <MidOceanLayer cam={cam} frame={frame} baseY={785} showIslands />

        {/* Main layer (1.0x): Exactly FIVE TBM Avenger silhouettes over dark Atlantic dusk ocean */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <FiveAvengerFormation
            x={365 + formDriftX}
            y={715}
            s={1.06}
            dir={1}
            bank={-4}
            frame={frame}
            rim="#92bdd6"
            spread={1.05}
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="clouds" fogOpacity={0.3} fogY={840} />

        <DateStamp line1="DECEMBER 5, 1945" line2="ATLANTIC OCEAN" />

        {/* Big Title: THE LOST SQUADRON */}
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
            stroke="#040812"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE LOST SQUADRON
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
          FIVE NAVY BOMBERS VANISHED AT DUSK
        </text>

        {/* Case Card: FLIGHT 19 / ATLANTIC */}
        <g transform={`translate(360,${cardY}) rotate(-1.2)`} opacity={cardIn}>
          <rect x={-214} y={-62} width={440} height={134} rx={10} fill="#02060d" opacity={0.78} />
          <rect x={-220} y={-68} width={440} height={134} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
          <rect x={-220} y={-68} width={440} height={34} rx={4} fill="#102030" />
          <text x={0} y={-45} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.5}>
            U.S. NAVY TRAINING SQUADRON
          </text>
          <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38} fill="#122030" letterSpacing={3}>
            FLIGHT 19
          </text>
          <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED} letterSpacing={4}>
            ATLANTIC
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (7.8 - 15.0s | frames 235 - 450): DEPARTURE
// Insert flight-archive.jpg as framed photo card mid-beat,
// DateStamp DECEMBER 5 1945 / FORT LAUDERDALE,
// text FIVE PLANES, ROUTINE FLIGHT.
// Camera: Right-to-left pan (+54 -> -54), gentle downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2Departure = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 235, 246, 440, 450);
  const cam = makeCam(frame, 235, 450, 54, -54, -12, 14, 0, 0.08);

  const headerIn = interpolate(frame, [244, 270], [0, 1], clamp);
  const noteIn = interpolate(frame, [268, 296], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;
  const formDriftX = interpolate(frame, [235, 450], [-42, 46], clamp);

  // Framed public-domain archive photo card (flight-archive.jpg) mid-beat
  const photoOp = fadeWin(frame, 266, 290, 412, 436);
  const photoZoom = 1.02 + interpolate(frame, [266, 436], [0, 0.07], clamp);
  const photoPanY = interpolate(frame, [266, 436], [-6, 8], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={160} moonY={190} moonR={36} mode="bright" horizonY={750} />
        <MidOceanLayer cam={cam} frame={frame} baseY={790} showIslands />

        {/* Main layer (1.0x): Exactly FIVE TBM Avengers departing Fort Lauderdale over Atlantic dusk sea */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <FiveAvengerFormation
            x={365 + formDriftX}
            y={860}
            s={0.96}
            dir={1}
            bank={-5}
            frame={frame}
            rim="#9dc6de"
            spread={1.08}
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="clouds" fogOpacity={0.26} fogY={830} />

        <DateStamp line1="DECEMBER 5 1945" line2="FORT LAUDERDALE" />
        <BigText y={238} text="FIVE PLANES, ROUTINE FLIGHT" size={34} color={GOLD} opacity={headerIn} />

        {/* Sub-note strip below photo card */}
        <g transform={`translate(360,${738 + floatY})`} opacity={noteIn}>
          <rect x={-278} y={-28} width={556} height={56} rx={8} fill="#081626" fillOpacity={0.88} stroke={GOLD} strokeWidth={2.5} />
          <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={1.6}>
            NAS FORT LAUDERDALE • LT. CHARLES TAYLOR
          </text>
        </g>

        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (flight-archive.jpg — five Avengers formation) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 268,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '10px 10px 34px 10px',
            borderRadius: 8,
            boxShadow: '0 20px 50px rgba(0,0,0,0.86)',
            transform: 'rotate(-1.1deg)',
          }}
        >
          <div
            style={{
              width: 432,
              height: 364,
              overflow: 'hidden',
              borderRadius: 3,
              backgroundColor: '#06121f',
            }}
          >
            <Img
              src={staticFile('flight-archive.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 48%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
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
              color: '#182433',
            }}
          >
            TBM AVENGERS • U.S. NAVY ARCHIVE
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (14.5 - 26.7s | frames 435 - 800): COMPASSES OUT
// Large compass card with needle slowly wandering, radio card CANNOT SEE LAND,
// map card FLORIDA KEYS? vs BAHAMAS, text BOTH COMPASSES OUT.
// Camera: Diagonal push-in Left-to-right (-46 -> +46), upward rise (+16 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene3CompassesOut = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 435, 446, 790, 800);
  const cam = makeCam(frame, 435, 800, -46, 46, 16, -14, -0.02, 0.09);

  const headerIn = interpolate(frame, [444, 472], [0, 1], clamp);
  const compassIn = interpolate(frame, [450, 480], [0, 1], clamp);
  const radioIn = interpolate(frame, [522, 552], [0, 1], clamp);
  const mapIn = interpolate(frame, [582, 614], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  // Slow continuous wandering compass needle (pure smooth sin motion — zero flicker)
  const localT = (frame - 435) * 0.026;
  const needleAngle = Math.sin(localT) * 68 + Math.sin(localT * 0.47 + 1.2) * 38;
  const formDriftX = interpolate(frame, [435, 800], [-30, 44], clamp);

  // Smooth static-free radio waveform points (fits cleanly inside [-230..-56] box)
  const wavePath = Array.from({length: 21})
    .map((_, i) => {
      const wx = -226 + i * 8;
      const wy = 10 + Math.sin(i * 0.55 + frame * 0.09) * (6 + Math.sin(i * 0.25) * 4.5);
      return `${i === 0 ? 'M' : 'L'}${wx},${wy.toFixed(1)}`;
    })
    .join(' ');

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={185} moonR={36} mode="dusk" horizonY={748} />
        <MidOceanLayer cam={cam} frame={frame} baseY={790} showIslands />

        {/* Main layer (1.0x): Five Avengers drifting over open Atlantic dusk swells */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <FiveAvengerFormation
            x={360 + formDriftX}
            y={715}
            s={0.92}
            dir={1}
            bank={-3}
            frame={frame}
            rim="#8ab6cf"
            spread={1.06}
            opacity={0.78}
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="clouds" fogOpacity={0.28} fogY={835} />

        <DateStamp line1="FLIGHT 19" line2="NAVIGATION FAILURE" />
        <BigText y={236} text="BOTH COMPASSES OUT" size={43} color={GOLD} opacity={headerIn} />

        {/* Large Compass Card with Slowly Wandering Needle */}
        <g transform={`translate(360,${430 + floatY}) rotate(-1)`} opacity={compassIn}>
          <rect x={-216} y={-126} width={444} height={264} rx={10} fill="#02060d" opacity={0.82} />
          <rect x={-222} y={-132} width={444} height={264} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
          <rect x={-222} y={-132} width={444} height={36} rx={4} fill="#102030" />
          <text x={0} y={-108} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.4}>
            MAGNETIC &amp; GYRO COMPASS • INOP
          </text>

          {/* Left/center large compass dial */}
          <g transform="translate(-82,18)">
            <circle r={92} fill="#091828" stroke="#2c4e6b" strokeWidth={5} />
            <circle r={82} fill="none" stroke="#4f7c9e" strokeWidth={1.6} strokeDasharray="3 5" />
            {/* 12 degree ticks */}
            {Array.from({length: 12}).map((_, i) => {
              const ang = (i * 30 * Math.PI) / 180;
              const inner = i % 3 === 0 ? 64 : 72;
              return (
                <line
                  key={i}
                  x1={Math.sin(ang) * inner}
                  y1={-Math.cos(ang) * inner}
                  x2={Math.sin(ang) * 80}
                  y2={-Math.cos(ang) * 80}
                  stroke={i % 3 === 0 ? GOLD : '#84aec9'}
                  strokeWidth={i % 3 === 0 ? 2.6 : 1.5}
                />
              );
            })}
            {/* Cardinal labels */}
            <text x={0} y={-46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={GOLD}>N</text>
            <text x={52} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={CREAM}>E</text>
            <text x={0} y={58} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={CREAM}>S</text>
            <text x={-52} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={CREAM}>W</text>

            {/* Slowly wandering compass needle */}
            <g transform={`rotate(${needleAngle})`}>
              <polygon points="0,-68 9,0 0,10 -9,0" fill={RED} stroke="#ff9ea8" strokeWidth={1} />
              <polygon points="0,68 9,0 0,-10 -9,0" fill={CREAM} stroke="#8aa5b8" strokeWidth={1} />
              <circle r={6.5} fill={GOLD} stroke="#102030" strokeWidth={2} />
            </g>
          </g>

          {/* Right status readout beside dial */}
          <g transform="translate(114,6)" fontFamily={MONO}>
            <rect x={-86} y={-76} width={172} height={154} rx={6} fill="#0b1a2b" stroke="#2d4c66" strokeWidth={2} />
            <text x={0} y={-44} textAnchor="middle" fontWeight={700} fontSize={14} fill="#9ec2d4" letterSpacing={1.5}>
              HEADING
            </text>
            <text x={0} y={-10} textAnchor="middle" fontWeight={900} fontSize={26} fill={AMBER} letterSpacing={2}>
              DRIFTING
            </text>
            <line x1={-66} y1={12} x2={66} y2={12} stroke="#284661" strokeWidth={1.5} />
            <text x={0} y={40} textAnchor="middle" fontWeight={700} fontSize={15} fill={CREAM} letterSpacing={1.2}>
              NO VISUAL
            </text>
            <text x={0} y={62} textAnchor="middle" fontWeight={900} fontSize={15} fill={RED} letterSpacing={1.5}>
              LANDMARK
            </text>
          </g>
        </g>

        {/* Radio Card: CANNOT SEE LAND */}
        <g transform={`translate(360,${638 + floatY}) rotate(0.9)`} opacity={radioIn}>
          <rect x={-254} y={-52} width={520} height={114} rx={10} fill="#02060d" opacity={0.82} />
          <rect x={-260} y={-58} width={520} height={114} rx={8} fill="#0c1c2e" stroke={GOLD} strokeWidth={3.5} />
          {/* Radio frequency waveform box on left */}
          <rect x={-240} y={-36} width={188} height={72} rx={5} fill="#06101c" stroke="#2f5473" strokeWidth={2} />
          <path d={wavePath} fill="none" stroke={AMBER} strokeWidth={2.8} strokeLinecap="round" />
          <text x={-146} y={-16} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill="#89b5cf" letterSpacing={1.4}>
            VHF RADIO SIGNAL
          </text>
          {/* Radio transmission quote on right */}
          <text x={106} y={-10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={CREAM} letterSpacing={1.4}>
            CANNOT SEE LAND
          </text>
          <text x={106} y={24} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={1.6}>
            LT. TAYLOR TO LT. COX
          </text>
        </g>

        {/* Map Card: FLORIDA KEYS? vs BAHAMAS */}
        <g transform={`translate(360,${834 + floatY}) rotate(-0.8)`} opacity={mapIn}>
          <rect x={-284} y={-108} width={580} height={226} rx={10} fill="#02060d" opacity={0.84} />
          <rect x={-290} y={-114} width={580} height={226} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
          <rect x={-290} y={-114} width={580} height={34} rx={4} fill="#102030" />
          <text x={0} y={-91} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.2}>
            POSITION UNCERTAINTY • NAUTICAL CHART
          </text>

          {/* Dark ocean chart area inside card */}
          <rect x={-272} y={-70} width={544} height={168} rx={4} fill="#091b2e" stroke="#2c4e6b" strokeWidth={2} />
          {/* Subtle chart grid lines */}
          {[-180, -90, 0, 90, 180].map((gx) => (
            <line key={gx} x1={gx} y1={-70} x2={gx} y2={98} stroke="#1a3b57" strokeWidth={1.2} />
          ))}
          {[-20, 38].map((gy) => (
            <line key={gy} x1={-272} y1={gy} x2={272} y2={gy} stroke="#1a3b57" strokeWidth={1.2} />
          ))}

          {/* Schematic South Florida Peninsula on upper left */}
          <path
            d="M-270,-68 L-156,-68 L-142,-20 L-160,24 L-198,38 L-248,20 L-270,4 Z"
            fill="#1e3c54"
            stroke="#6ea1bf"
            strokeWidth={2}
          />
          <text x={-216} y={-24} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={13} fill={CREAM} letterSpacing={1.2}>
            FLORIDA
          </text>
          {/* Fort Lauderdale departure dot */}
          <circle cx={-148} cy={-16} r={5} fill={GOLD} />

          {/* Florida Keys arc (lower left — believed location) */}
          <path
            d="M-162,36 Q-188,50 -230,58"
            fill="none"
            stroke={AMBER}
            strokeWidth={4}
            strokeDasharray="6 5"
          />
          <circle cx={-194} cy={46} r={20} fill={AMBER} fillOpacity={0.18} stroke={AMBER} strokeWidth={2.2} strokeDasharray="5 4" />
          <text x={-136} y={86} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={AMBER} letterSpacing={1.4}>
            FLORIDA KEYS?
          </text>

          {/* VS divider */}
          <text x={4} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={CREAM} opacity={0.75}>
            VS
          </text>

          {/* Bahamas islands (right — actual drift area) */}
          <path
            d="M-142,-16 Q-20,-34 148,-6"
            fill="none"
            stroke={RED}
            strokeWidth={3.5}
            strokeDasharray="8 6"
          />
          <polygon points="148,-6 134,-14 136,2" fill={RED} />
          {/* Grand Bahama / Abaco / Andros schematic cays */}
          <ellipse cx={126} cy={-26} rx={26} ry={8} fill="#1e3c54" stroke="#7fb0cc" strokeWidth={1.6} />
          <ellipse cx={182} cy={-8} rx={16} ry={22} fill="#1e3c54" stroke="#7fb0cc" strokeWidth={1.6} />
          <ellipse cx={138} cy={30} rx={22} ry={16} fill="#1e3c54" stroke="#7fb0cc" strokeWidth={1.6} />
          <circle cx={154} cy={4} r={44} fill={RED} fillOpacity={0.16} stroke={RED} strokeWidth={2.4} strokeDasharray="6 4" />
          <text x={156} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={RED} letterSpacing={2}>
            BAHAMAS
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (26.2 - 42.3s | frames 785 - 1270): THE TURN EAST
// Sunset glow west left, formation (5 Avengers) turning east right away from lit coastline strip,
// clock card 6:04 PM, quote card WHITE WATER / COMPLETELY LOST.
// Camera: Wide tracking Right-to-left (+56 -> -56), downward settle (-14 -> +14), dolly-out (+0.08 -> -0.02)
// ============================================================================
const Scene4TurnEast = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 785, 796, 1260, 1270);
  const cam = makeCam(frame, 785, 1270, 56, -56, -14, 14, 0.08, -0.02);

  const headerIn = interpolate(frame, [796, 824], [0, 1], clamp);
  const clockIn = interpolate(frame, [890, 922], [0, 1], clamp);
  const clockY = interpolate(frame, [890, 926], [428, 396], clamp) + Math.sin(frame * 0.042) * 3;

  // Quote card WHITE WATER / COMPLETELY LOST aligned to narration (~f1080-f1245)
  const quoteIn = interpolate(frame, [1074, 1106], [0, 1], clamp);
  const quoteY = interpolate(frame, [1074, 1110], [892, 858], clamp) + Math.sin(frame * 0.045) * 3;

  // Five Avengers steadily flying east (rightward) away from Florida's lit coastline on the left
  const flyT = smoothGlide(interpolate(frame, [785, 1270], [0, 1], clamp));
  const formX = 248 + flyT * 270;
  const formY = 635 - flyT * 24;
  const bankAng = interpolate(frame, [880, 1020], [-2, 6], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        {/* Sunset glow west left */}
        <FarSkyLayer
          cam={cam}
          frame={frame}
          moonX={610}
          moonY={175}
          moonR={32}
          mode="dusk"
          showMoon={false}
          sunsetWest
          horizonY={745}
        />
        {/* Lit coastline strip on left (west) */}
        <MidOceanLayer cam={cam} frame={frame} baseY={785} showIslands={false} showLitCoast sunsetWest />

        {/* Main layer (1.0x): Exactly FIVE Avengers turning east right away from the lit coastline */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Subtle eastbound heading vector indicator */}
          <g opacity={0.62}>
            <line
              x1={220}
              y1={538}
              x2={628}
              y2={538}
              stroke={GOLD}
              strokeWidth={2}
              strokeDasharray="10 10"
            />
            <polygon points="638,538 622,531 622,545" fill={GOLD} />
            <text
              x={548}
              y={522}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={900}
              fontSize={16}
              fill={GOLD}
              letterSpacing={2}
            >
              EAST • OPEN SEA
            </text>
          </g>

          <FiveAvengerFormation
            x={formX}
            y={formY}
            s={0.98}
            dir={1}
            bank={bankAng}
            frame={frame}
            rim="#f0c384"
            spread={0.96}
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="clouds" fogOpacity={0.26} fogY={845} />

        <DateStamp line1="6:04 PM • DUSK" line2="TURNING EAST" />
        <BigText y={238} text="AWAY FROM THE COAST" size={40} color={GOLD} opacity={headerIn} />

        {/* Archival Clock Card: 6:04 PM */}
        <g transform={`translate(360,${clockY}) rotate(1.1)`} opacity={clockIn}>
          <rect x={-214} y={-86} width={440} height={182} rx={10} fill="#02060d" opacity={0.82} />
          <rect x={-220} y={-92} width={440} height={182} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4.5} />
          <rect x={-220} y={-92} width={440} height={38} rx={4} fill="#102030" />
          <text x={0} y={-67} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.4}>
            FINAL HEADING CHANGE • DUSK
          </text>

          <rect x={-182} y={-38} width={364} height={78} rx={6} fill="#081320" stroke="#2d4c66" strokeWidth={2.5} />
          <text x={0} y={19} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={58} fill={AMBER} letterSpacing={4}>
            6:04 PM
          </text>

          <text x={0} y={68} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#26384a" letterSpacing={1.8}>
            TURNED EAST AWAY FROM FLORIDA
          </text>
        </g>

        {/* Final Radio Quote Card: WHITE WATER / COMPLETELY LOST */}
        <g transform={`translate(360,${quoteY}) rotate(-1)`} opacity={quoteIn}>
          <rect x={-268} y={-86} width={548} height={182} rx={10} fill="#02060d" opacity={0.84} />
          <rect x={-274} y={-92} width={548} height={182} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
          <rect x={-274} y={-92} width={548} height={36} rx={4} fill="#102030" />
          <text x={0} y={-68} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.4}>
            LAST RECORDED TRANSMISSION
          </text>

          <text x={0} y={-10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill="#122030" letterSpacing={2.2}>
            &quot;WHITE WATER&quot;
          </text>
          <line x1={-196} y1={12} x2={196} y2={12} stroke="#bfb29a" strokeWidth={2} />
          <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={RED} letterSpacing={2.5}>
            COMPLETELY LOST
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (41.8 - 57.3s | frames 1255 - 1720): RESCUE AND SEARCH
// One flying-boat silhouette fading into fog, search grid over ocean,
// stamp 250,000 SQUARE MILES, text NOTHING WAS FOUND.
// Camera: Diagonal drift Left-to-right (-48 -> +48), upward rise (+14 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene5RescueSearch = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1255, 1266, 1710, 1720);
  const cam = makeCam(frame, 1255, 1720, -48, 48, 14, -14, -0.02, 0.09);

  // Header smoothly transitions from rescue title to NOTHING WAS FOUND at narration cue (~f1545)
  const rescueHdrOp = fadeWin(frame, 1264, 1290, 1524, 1546);
  const nothingHdrOp = interpolate(frame, [1542, 1568], [0, 1], clamp);

  // One PBM Mariner flying-boat gliding across dusk sky and fading into sea fog
  const marinerX = interpolate(frame, [1255, 1490], [150, 565], clamp);
  const marinerY = interpolate(frame, [1255, 1490], [452, 412], clamp);
  const marinerOp =
    interpolate(frame, [1260, 1288], [0, 0.96], clamp) *
    interpolate(frame, [1345, 1455], [1, 0.06], clamp);

  // Search grid fades in clearly over the dark Atlantic ocean (~f1405)
  const gridOp = interpolate(frame, [1400, 1445], [0, 0.92], clamp);
  const sweepX = 110 + ((Math.sin((frame - 1400) * 0.024) + 1) * 0.5) * 500;

  // Stamp 250,000 SQUARE MILES timed to narration (~f1468)
  const stampIn = interpolate(frame, [1458, 1488], [0, 1], clamp);
  const stampScale = interpolate(frame, [1458, 1492], [1.4, 1], clamp);
  const footerIn = interpolate(frame, [1572, 1604], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={175} moonR={36} mode="night" horizonY={640} />
        <MidOceanLayer cam={cam} frame={frame} baseY={675} showIslands={false} />

        {/* Main layer (1.0x): One PBM Mariner flying-boat fading into fog + Atlantic search grid */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Dense fog pocket on right that swallows the flying-boat */}
          <g filter="url(#nfFogSoft)" opacity={0.56}>
            <ellipse cx={545} cy={430} rx={240} ry={86} fill="url(#nfFogBand)" />
            <ellipse cx={470} cy={475} rx={220} ry={66} fill="url(#nfFogBand)" />
          </g>

          {/* One PBM Mariner flying-boat silhouette fading into fog */}
          <MarinerSilhouette
            x={marinerX}
            y={marinerY}
            s={1.22}
            bank={-3}
            frame={frame}
            opacity={marinerOp}
          />
          <text
            x={marinerX}
            y={marinerY + 62}
            textAnchor="middle"
            fontFamily={MONO}
            fontWeight={700}
            fontSize={16}
            fill={CREAM}
            letterSpacing={2}
            opacity={marinerOp * 0.85}
          >
            PBM MARINER • RESCUE
          </text>

          {/* Atlantic Five-Day Search Grid over the dark ocean */}
          <g opacity={gridOp}>
            {/* Perspective nautical search box over ocean */}
            <polygon
              points="72,620 648,620 740,1010 -20,1010"
              fill="#071a2d"
              fillOpacity={0.34}
              stroke={TEAL}
              strokeWidth={2.4}
            />
            {/* Horizontal latitude lines */}
            {[675, 735, 800, 870, 945].map((gy, i) => {
              const t = (gy - 620) / 390;
              const xl = 72 - t * 92;
              const xr = 648 + t * 92;
              return (
                <g key={i}>
                  <line x1={xl} y1={gy} x2={xr} y2={gy} stroke={TEAL} strokeWidth={1.6} opacity={0.62} />
                  {i < 3 && (
                    <text
                      x={Math.max(46, xl + 14)}
                      y={gy - 6}
                      fontFamily={MONO}
                      fontWeight={700}
                      fontSize={13}
                      fill="#8cc6e0"
                      opacity={0.78}
                    >
                      {`2${8 - i}°N`}
                    </text>
                  )}
                </g>
              );
            })}
            {/* Vertical longitude perspective grid lines */}
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((u, i) => {
              const xTop = 72 + u * 576;
              const xBot = -20 + u * 760;
              return (
                <line
                  key={i}
                  x1={xTop}
                  y1={620}
                  x2={xBot}
                  y2={1010}
                  stroke={TEAL}
                  strokeWidth={1.6}
                  opacity={0.58}
                />
              );
            })}
            {/* Slow smooth search sweep beam across ocean grid (no flicker) */}
            <rect
              x={sweepX - 85}
              y={620}
              width={170}
              height={390}
              fill="url(#nfSearchSweep)"
            />
            <line
              x1={sweepX}
              y1={620}
              x2={sweepX}
              y2={1010}
              stroke={GOLD}
              strokeWidth={2}
              opacity={0.58}
            />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="fog" fogOpacity={0.38} fogY={520} />

        <DateStamp line1="DEC 5–10, 1945" line2="ATLANTIC SEARCH" />

        {/* Dynamic beat header: RESCUE & FIVE-DAY SEARCH -> NOTHING WAS FOUND */}
        <BigText y={240} text="RESCUE & FIVE-DAY SEARCH" size={38} color={CREAM} opacity={rescueHdrOp} />
        <BigText y={240} text="NOTHING WAS FOUND" size={46} color={GOLD} opacity={nothingHdrOp} />

        {/* Red Stamp: 250,000 SQUARE MILES */}
        <g transform={`translate(360,${762 + floatY}) rotate(-3) scale(${stampScale})`} opacity={stampIn}>
          <rect x={-258} y={-38} width={516} height={76} rx={8} fill={CREAM} fillOpacity={0.92} stroke={RED} strokeWidth={5.5} />
          <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={31} fill={RED} letterSpacing={2.5}>
            250,000 SQUARE MILES
          </text>
        </g>

        {/* Factual search outcome bar */}
        <g transform={`translate(360,${874 + floatY})`} opacity={footerIn}>
          <rect x={-278} y={-28} width={556} height={56} rx={8} fill="#081626" fillOpacity={0.9} stroke={GOLD} strokeWidth={2.5} />
          <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={1.8}>
            NO WRECKAGE • NO RAFT • NO OIL SLICK
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (56.8 - 77.3s | frames 1705 - 2320): ARCHIVE NOTES CARD SEGMENT
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps 27 MEN LOST / NO TRACE FOUND,
// text NOT PROOF OF THE SUPERNATURAL, question COULD ONE TURN WEST HAVE SAVED THEM?
// Camera: Right-to-left drift (+40 -> -40), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene6ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1705, 1716, 2310, 2320);
  const cam = makeCam(frame, 1705, 2320, 40, -40, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [1714, 1744], [0, 1], clamp);
  // Stamp 1: 27 MEN LOST (~f1735)
  const stamp1In = interpolate(frame, [1734, 1764], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [1734, 1768], [1.44, 1], clamp);
  // Stamp 2: NO TRACE FOUND (~f1880)
  const stamp2In = interpolate(frame, [1876, 1906], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [1876, 1910], [1.24, 1], clamp);

  // Text NOT PROOF OF THE SUPERNATURAL (~f1965 - f2215)
  const rationalOp = fadeWin(frame, 1962, 1992, 2204, 2230);
  // Closing Question COULD ONE TURN WEST HAVE SAVED THEM? (~f2226 - f2320)
  const questionOp = interpolate(frame, [2226, 2258], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={40} mode="night" showHorizon={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm desk lamp pool */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="url(#nfWallGrad)" opacity={0.86} />
          {/* Tall window blinds revealing deep blue Atlantic night sky */}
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
          <g transform={`translate(360,${660 + floatY}) rotate(-1.1)`} opacity={folderIn}>
            <rect x={-292} y={-236} width={604} height={512} rx={12} fill="#02050b" opacity={0.76} />
            {/* Back folder tab */}
            <path
              d="M-300,-244 L-300,-284 Q-300,-296 -288,-296 L28,-296 Q44,-296 54,-282 L76,-244 L300,-244 L300,264 L-300,264 Z"
              fill="#c9b896"
              stroke="#78694e"
              strokeWidth={3}
            />
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={20} fill="#182433" letterSpacing={2}>
              FILE # FLIGHT 19 • USN
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#102030" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={2.8}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Factual naval board metadata (respectful memorial tone) */}
            <g fontFamily={MONO} fontWeight={700} fontSize={19} fill="#1c2a38">
              <text x={-246} y={-124}>DATE:      DECEMBER 5, 1945</text>
              <text x={-246} y={-84}>ORIGIN:    NAS FORT LAUDERDALE, FL</text>
              <text x={-246} y={-44}>CREW:      14 FLIGHT 19 • 13 RESCUE</text>
              <text x={-246} y={-4}>SEARCH:    250,000+ SQ. MILES</text>
              <text x={-246} y={36}>CAUSE:     DISORIENTATION &amp; FUEL LOSS</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: 27 MEN LOST */}
            <g transform={`translate(0,110) rotate(-4.2) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-214} y={-36} width={428} height={72} rx={8} fill={CREAM} fillOpacity={0.86} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
                27 MEN LOST
              </text>
            </g>

            {/* Stamp 2: NO TRACE FOUND */}
            <g transform={`translate(0,206) rotate(1.3) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-254} y={-42} width={508} height={84} rx={8} fill="#0f1e2e" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={3.5}>
                NO TRACE FOUND
              </text>
              <text y={26} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={CREAM} letterSpacing={1.8}>
                NO CONFIRMED WRECKAGE RECOVERED
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — FLIGHT 19" />

        {/* Text: NOT PROOF OF THE SUPERNATURAL */}
        <g opacity={rationalOp}>
          <BigText y={248} text="NOT PROOF OF THE SUPERNATURAL" size={29} color={GOLD} />
        </g>

        {/* Key Open Question: COULD ONE TURN WEST HAVE SAVED THEM? */}
        <g opacity={questionOp}>
          <BigText y={226} text="COULD ONE TURN WEST" size={36} color={CREAM} />
          <BigText y={274} text="HAVE SAVED THEM?" size={38} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (76.8 - 84.5s | frames 2305 - 2535): END CARD
// Thirteenth drawer opening with rising gold light, five Avenger silhouettes over dusk ocean behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle left-to-right drift (-28 -> +28), downward settle (-14 -> +14), dolly-in (-0.01 -> +0.07)
// ============================================================================
const Scene7EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2305, 2316], [0, 1], clamp);
  const cam = makeCam(frame, 2305, 2535, -28, 28, -14, 14, -0.01, 0.07);

  const qIn = interpolate(frame, [2314, 2342], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2326, 2450], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2340, 2374], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={170} moonR={40} mode="dusk" horizonY={770} />
        <MidOceanLayer cam={cam} frame={frame} baseY={810} showIslands />

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif + five Avengers silhouette behind */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g opacity={0.42}>
            <FiveAvengerFormation
              x={365}
              y={475}
              s={0.86}
              dir={1}
              bank={-3}
              frame={frame}
              rim="#86b2cc"
              spread={1.1}
            />
          </g>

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
              <path d="M-164,34 L-164,-28 L120,-28 L138,-10 L164,-10 L164,34 Z" fill={CREAM} opacity={0.92} />
              <text x={-148} y={-4} fontFamily={MONO} fontWeight={900} fontSize={15} fill="#142230">
                EP. 33 — THE LOST SQUADRON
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

        <ForegroundLayer cam={cam} frame={frame} mode="clouds" fogOpacity={0.22} fogY={820} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 33 — THE LOST SQUADRON" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={260} text="COULD ONE TURN WEST" size={38} color={CREAM} />
          <BigText y={322} text="HAVE SAVED THEM?" size={40} color={GOLD} />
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

export const ZelvaFlight = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#030812'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-flight.mp3')} />
      {frame < 252 && <Scene1Hook />}
      {frame >= 235 && frame < 452 && <Scene2Departure />}
      {frame >= 435 && frame < 802 && <Scene3CompassesOut />}
      {frame >= 785 && frame < 1272 && <Scene4TurnEast />}
      {frame >= 1255 && frame < 1722 && <Scene5RescueSearch />}
      {frame >= 1705 && frame < 2322 && <Scene6ArchiveNotes />}
      {frame >= 2305 && <Scene7EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
