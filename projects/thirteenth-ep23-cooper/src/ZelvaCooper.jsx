import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_cooper';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep23 THE JUMP — D. B. Cooper (88.5s, 2655 frames @30fps)
// Night File 2.5D parallax edition: dark blue night palette, cream/gold/red accents,
// monospace date stamps, deep layered parallax in every beat, clean two-arm/two-leg
// silhouettes, zero flicker, overlapping crossfades (never a black frame).
// Beats:
//   1 Hook (0-6.2s):           0 - 214
//   2 Airport & Ticket (7-24.4s): 196 - 758
//   3 Cabin & Briefcase (25.3-37.7s): 742 - 1152
//   4 Seattle Tarmac (38.4-48.9s): 1136 - 1490
//   5 The Jump (49.8-59.4s):   1474 - 1798
//   6 Columbia River 1980 (60-71s): 1782 - 2148
//   7 Archive Notes (71.7-80.7s): 2132 - 2438
//   8 End Card (81.5-88.5s):   2422 - 2655

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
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
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#03050d" />
        <stop offset="52%" stopColor="#091326" />
        <stop offset="100%" stopColor="#142642" />
      </linearGradient>
      <linearGradient id="nfHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#26436b" stopOpacity="0" />
        <stop offset="55%" stopColor="#2c4c78" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#0b172b" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#8ca9c9" stopOpacity="0" />
        <stop offset="28%" stopColor="#a7c2de" stopOpacity="0.82" />
        <stop offset="72%" stopColor="#94b2d1" stopOpacity="0.76" />
        <stop offset="100%" stopColor="#8ca9c9" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfRiverGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0b1a30" />
        <stop offset="50%" stopColor="#071121" />
        <stop offset="100%" stopColor="#040812" />
      </linearGradient>
      <linearGradient id="nfTarmacGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0b1526" />
        <stop offset="50%" stopColor="#070e1a" />
        <stop offset="100%" stopColor="#03060d" />
      </linearGradient>
      <linearGradient id="nfCabinGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0c1628" />
        <stop offset="55%" stopColor="#111d32" />
        <stop offset="100%" stopColor="#070c17" />
      </linearGradient>
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.78" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="nfVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
      </radialGradient>
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e8f1ff" stopOpacity="0.44" />
        <stop offset="38%" stopColor="#8fb2db" stopOpacity="0.15" />
        <stop offset="100%" stopColor="#5d82b0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.34" />
        <stop offset="50%" stopColor="#ffaa3b" stopOpacity="0.11" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfRedGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.45" />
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

// FAR LAYER (0.15x): Overscanned night sky, static stars (no flicker), pale moon, slow clouds
const FarSkyLayer = ({cam, frame, moonX = 560, moonY = 230, moonR = 54, storm = 0.25}) => {
  const cloud1 = ((frame * (0.28 + storm * 0.22)) % 1360) - 260;
  const cloud2 = ((frame * (0.18 + storm * 0.16) + 640) % 1360) - 260;
  const cloud3 = ((frame * (0.34 + storm * 0.24) + 320) % 1360) - 260;
  const cloudFill = storm > 0.55 ? '#122038' : '#182b47';
  const cloudRim = storm > 0.55 ? '#263d5e' : '#314d75';

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill="url(#nfSky)" />
      <g opacity={storm > 0.6 ? 0.54 : 0.85}>
        {Array.from({length: 96}).map((_, i) => {
          const sx = -200 + rnd(i, 11) * 1120;
          const sy = -140 + rnd(i, 12) * 860;
          const r = 0.7 + rnd(i, 13) * 1.4;
          const baseOp = 0.24 + rnd(i, 15) * 0.55;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#cfe4ff" opacity={baseOp} />;
        })}
      </g>

      <g transform={`translate(${moonX},${moonY})`}>
        <circle r={moonR * 3.1} fill="url(#nfMoonHalo)" opacity={storm > 0.65 ? 0.68 : 0.96} />
        <circle r={moonR} fill="#e3ecf8" opacity={storm > 0.65 ? 0.66 : 0.88} />
        <circle cx={-moonR * 0.26} cy={-moonR * 0.18} r={moonR * 0.22} fill="#b8c9e0" opacity={0.32} />
        <circle cx={moonR * 0.28} cy={moonR * 0.2} r={moonR * 0.16} fill="#b8c9e0" opacity={0.28} />
        <circle cx={-moonR * 0.1} cy={moonR * 0.34} r={moonR * 0.13} fill="#b8c9e0" opacity={0.22} />
      </g>

      <g opacity={storm > 0.5 ? 0.76 : 0.5}>
        {[
          {x: cloud1, y: 210, s: 1.05},
          {x: cloud1 - 1360, y: 210, s: 1.05},
          {x: cloud2, y: 345, s: 0.92},
          {x: cloud2 - 1360, y: 345, s: 0.92},
          {x: cloud3, y: 495, s: 1.15},
          {x: cloud3 - 1360, y: 495, s: 1.15},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-215,18 Q-152,-28 -75,-12 Q-10,-46 72,-18 Q145,-34 218,8 Q242,26 208,36 L-218,36 Q-246,28 -215,18 Z"
              fill={cloudFill}
            />
            <path
              d="M-188,12 Q-132,-20 -70,-8 Q-5,-38 70,-14 Q134,-26 192,6"
              fill="none"
              stroke={cloudRim}
              strokeWidth={2.4}
              opacity={0.48}
            />
          </g>
        ))}
      </g>

      <rect x={-260} y={640} width={1240} height={260} fill="url(#nfHorizonHaze)" />
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Pacific Northwest Cascade mountains & distant evergreen ridgelines
const MidMountainLayer = ({cam, horizonY = 890, variant = 0}) => {
  const shift = variant * 48;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      <g transform={`translate(${shift},0)`}>
        <path
          d={`M-320,${horizonY + 120} L-320,${horizonY - 35} L-190,${horizonY - 115} L-60,${horizonY - 68} L95,${horizonY - 155} L245,${horizonY - 78} L410,${horizonY - 142} L560,${horizonY - 82} L715,${horizonY - 160} L885,${horizonY - 76} L1060,${horizonY - 110} L1060,${horizonY + 120} Z`}
          fill="#0c192f"
          opacity={0.84}
        />
        <path
          d={`M-320,${horizonY + 280} L-320,${horizonY + 8} L-140,${horizonY - 58} L20,${horizonY - 22} L175,${horizonY - 84} L335,${horizonY - 28} L495,${horizonY - 74} L655,${horizonY - 32} L840,${horizonY - 88} L1060,${horizonY - 20} L1060,${horizonY + 280} Z`}
          fill="#091325"
          stroke="#1f3554"
          strokeWidth={2}
        />
      </g>
      <rect x={-320} y={horizonY + 20} width={1380} height={580} fill="#060d1a" opacity={0.94} />
    </ParallaxLayer>
  );
};

// Reusable evergreen pine tree silhouette
const PineTree = ({x, y, h = 180, w = 78, fill = '#040912', stroke = 'none'}) => {
  const d = [
    `M${x},${y - h}`,
    `L${x - w * 0.28},${y - h * 0.68}`,
    `L${x - w * 0.14},${y - h * 0.7}`,
    `L${x - w * 0.42},${y - h * 0.42}`,
    `L${x - w * 0.24},${y - h * 0.44}`,
    `L${x - w * 0.56},${y - h * 0.16}`,
    `L${x - w * 0.32},${y - h * 0.18}`,
    `L${x - w * 0.62},${y}`,
    `L${x + w * 0.62},${y}`,
    `L${x + w * 0.32},${y - h * 0.18}`,
    `L${x + w * 0.56},${y - h * 0.16}`,
    `L${x + w * 0.24},${y - h * 0.44}`,
    `L${x + w * 0.42},${y - h * 0.42}`,
    `L${x + w * 0.14},${y - h * 0.7}`,
    `L${x + w * 0.28},${y - h * 0.68}`,
    'Z',
  ].join(' ');
  return <path d={d} fill={fill} stroke={stroke} strokeWidth={stroke === 'none' ? 0 : 1.5} />;
};

// FOREGROUND LAYER (1.72x blurred framing + 1.95x drifting fog in front of subject)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'pines',
  fogOpacity = 0.22,
  fogY = 760,
  rainOpacity = 0,
}) => {
  const fogX1 = -340 + ((frame * 1.35) % 1560);
  const fogX2 = -340 + ((frame * 0.92 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 1.08 + 420) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.9}>
          {mode === 'pines' && (
            <g>
              <PineTree x={-95} y={1360} h={490} w={215} fill="#02050b" />
              <PineTree x={25} y={1360} h={370} w={175} fill="#02050b" />
              <PineTree x={130} y={1375} h={245} w={135} fill="#030710" />
              <PineTree x={815} y={1360} h={510} w={225} fill="#02050b" />
              <PineTree x={695} y={1360} h={385} w={180} fill="#02050b" />
              <PineTree x={588} y={1375} h={255} w={140} fill="#030710" />
              <rect x={-320} y={1190} width={1360} height={320} fill="#02050b" />
            </g>
          )}
          {mode === 'airport' && (
            <g>
              <path d="M-320,1480 L-320,860 L-100,960 L75,1120 L165,1480 Z" fill="#02050b" />
              <path d="M1040,1480 L1040,840 L835,950 L650,1115 L555,1480 Z" fill="#02050b" />
              <rect x={-95} y={-140} width={52} height={1540} fill="#02050b" opacity={0.55} />
              <rect x={765} y={-140} width={52} height={1540} fill="#02050b" opacity={0.55} />
              <rect x={-320} y={1180} width={1360} height={320} fill="#02050b" />
            </g>
          )}
          {mode === 'cabin' && (
            <g>
              <path
                d="M-300,1500 L-300,920 Q-160,845 -35,915 Q45,960 95,1125 L140,1500 Z"
                fill="#02050b"
              />
              <path
                d="M1020,1500 L1020,910 Q875,838 748,912 Q668,960 622,1125 L580,1500 Z"
                fill="#02050b"
              />
              <path d="M-280,-120 L1000,-120 L1000,72 Q360,12 -280,72 Z" fill="#02050b" opacity={0.78} />
            </g>
          )}
          {mode === 'river' && (
            <g>
              <path
                d="M-320,1500 L-320,1010 L-155,955 L-30,1015 L95,1095 L185,1500 Z"
                fill="#02050b"
              />
              <path
                d="M1040,1500 L1040,990 L865,945 L735,1015 L620,1105 L535,1500 Z"
                fill="#02050b"
              />
              {[-60, -24, 18, 685, 725, 760].map((rx, idx) => (
                <path
                  key={idx}
                  d={`M${rx},1260 Q${rx + (idx % 2 ? 18 : -16)},1065 ${rx + (idx % 2 ? 32 : -28)},915`}
                  fill="none"
                  stroke="#030710"
                  strokeWidth={14}
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}
          {mode === 'archive' && (
            <g>
              <rect x={-310} y={-120} width={255} height={1580} fill="#02050b" opacity={0.86} />
              <rect x={775} y={-120} width={255} height={1580} fill="#02050b" opacity={0.86} />
              <path d="M-320,1500 L-320,1070 L185,1135 L235,1500 Z" fill="#02050b" />
              <path d="M1040,1500 L1040,1065 L540,1135 L485,1500 Z" fill="#02050b" />
            </g>
          )}
        </g>

        {rainOpacity > 0.01 && (
          <g stroke="#b8cde3" strokeWidth={3.8} strokeLinecap="round" opacity={rainOpacity}>
            {Array.from({length: 22}).map((_, i) => {
              const x = -220 + i * 54;
              const y = -80 + ((i * 113 + frame * 15) % 1080);
              return <line key={i} x1={x} y1={y} x2={x - 24} y2={y + 64} />;
            })}
          </g>
        )}
      </ParallaxLayer>

      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#nfFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={340} ry={46} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={340} ry={46} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 120} rx={390} ry={56} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 120} rx={390} ry={56} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
            <ellipse cx={fogX3} cy={fogY - 95} rx={270} ry={34} fill="url(#nfFogBand)" opacity={fogOpacity * 0.58} />
          </g>
        </ParallaxLayer>
      )}
    </>
  );
};

// Authentic Boeing 727 tri-jet silhouette with T-tail and optional ventral rear airstair
const Boeing727 = ({
  x = 360,
  y = 500,
  s = 1,
  rot = 0,
  flip = false,
  airstair = 0,
  gear = false,
  cabinLights = true,
  navLights = true,
}) => {
  const stairAngle = 4 + airstair * 34;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${flip ? -s : s},${s})`}>
      {/* Warm light spilling out of lowered rear airstair */}
      {airstair > 0.08 && (
        <polygon
          points="-135,14 -215,96 -140,122 -96,18"
          fill="#ffd27d"
          opacity={0.22 * airstair}
        />
      )}

      {/* Rear ventral airstair door & stairs */}
      {airstair > 0.02 && (
        <g transform={`translate(-108,16) rotate(${-stairAngle})`}>
          <path d="M0,0 L-108,8 L-108,22 L0,14 Z" fill="#131f33" stroke="#5d7899" strokeWidth={2.2} />
          <line x1={-6} y1={-10} x2={-102} y2={-2} stroke="#8aa5c4" strokeWidth={2} />
          {[-18, -36, -54, -72, -90].map((sx, idx) => (
            <line key={idx} x1={sx} y1={-6} x2={sx} y2={10} stroke="#6984a3" strokeWidth={1.8} />
          ))}
        </g>
      )}

      {/* Landing gear if parked/taxiing */}
      {gear && (
        <g stroke="#506885" strokeWidth={4} strokeLinecap="round">
          <line x1={125} y1={22} x2={125} y2={48} />
          <circle cx={125} cy={52} r={7} fill="#080e18" stroke="#6f87a3" strokeWidth={2.5} />
          <line x1={-12} y1={24} x2={-12} y2={52} />
          <circle cx={-18} cy={56} r={8.5} fill="#080e18" stroke="#6f87a3" strokeWidth={2.5} />
          <circle cx={-4} cy={56} r={8.5} fill="#080e18" stroke="#6f87a3" strokeWidth={2.5} />
        </g>
      )}

      {/* Far wing */}
      <path d="M22,-6 L-64,-52 L-92,-48 L-28,-4 Z" fill="#0d1729" stroke="#314968" strokeWidth={2} />

      {/* T-Tail vertical fin + #2 S-duct intake + high horizontal stabilizer */}
      <path
        d="M-118,-10 L-196,-116 L-148,-116 L-82,-12 Z"
        fill="#101c30"
        stroke="#4f6c8f"
        strokeWidth={2.5}
      />
      {/* Top T-tail horizontal stabilizer */}
      <path d="M-212,-116 L-134,-116 L-146,-106 L-204,-106 Z" fill="#182a45" stroke="#6f8fb3" strokeWidth={2} />
      {/* Center engine #2 intake at base of fin */}
      <path d="M-108,-18 L-68,-18 L-62,-8 L-112,-8 Z" fill="#1a2c47" stroke="#5b7899" strokeWidth={2} />

      {/* Main sleek fuselage */}
      <path
        d="M-156,2 C-145,-12 -112,-18 -64,-18 L122,-18 C156,-18 188,-6 206,8 C196,18 166,22 122,22 L-92,22 C-122,22 -148,14 -156,2 Z"
        fill="#0d1729"
        stroke="#577596"
        strokeWidth={2.8}
      />
      {/* Subtle upper moonlight highlight along spine */}
      <path
        d="M-100,-15 L120,-15 C152,-15 178,-6 196,4"
        fill="none"
        stroke="#9bb8d9"
        strokeWidth={2.2}
        opacity={0.62}
      />
      {/* Northwest Orient red tail/cheatline accent */}
      <line x1={-122} y1={5} x2={166} y2={5} stroke={RED} strokeWidth={3} opacity={0.76} />

      {/* Cockpit windows */}
      <path d="M168,-10 L185,-5 L182,1 L166,-2 Z" fill="#d9e8fa" opacity={0.78} />

      {/* Cabin window row */}
      {cabinLights && (
        <g fill="#ffe194" opacity={0.86}>
          {Array.from({length: 17}).map((_, i) => (
            <rect key={i} x={-66 + i * 13} y={-7} width={6} height={5} rx={1.5} />
          ))}
        </g>
      )}

      {/* Side rear-mounted engine nacelle (#1/#3) */}
      <rect x={-136} y={-5} width={52} height={17} rx={6} fill="#14233b" stroke="#6482a6" strokeWidth={2.2} />
      <ellipse cx={-85} cy={3.5} rx={3.5} ry={7.5} fill="#070d17" stroke="#7d99ba" strokeWidth={1.5} />

      {/* Near swept wing */}
      <path
        d="M46,6 L-58,48 L-86,44 L-12,8 Z"
        fill="#132238"
        stroke="#6280a3"
        strokeWidth={2.4}
      />

      {/* Steady navigation lights (no flicker) */}
      {navLights && (
        <g>
          <circle cx={-74} cy={46} r={10} fill="url(#nfRedGlow)" />
          <circle cx={-74} cy={46} r={3.4} fill={RED} />
          <circle cx={-78} cy={-49} r={3.2} fill="#38d97c" opacity={0.9} />
          <circle cx={-196} cy={-111} r={3} fill={CREAM} opacity={0.85} />
        </g>
      )}
    </g>
  );
};

// Clean anatomically correct suited silhouette (two distinct legs + shoes, two distinct arms)
const SuitFigure = ({
  x = 360,
  y = 850,
  s = 1,
  rot = 0,
  flip = false,
  subject = true,
  stride = 0,
  armL = 14,
  armR = -14,
  briefcase = false,
  parachute = false,
  seated = false,
  pose = 'stand',
  opacity = 1,
}) => {
  const fill = '#080e19';
  const stroke = subject ? 'rgba(225,29,46,0.72)' : 'rgba(143,174,209,0.52)';
  const legL = pose === 'jump' ? 22 : pose === 'chute' ? 8 : stride;
  const legR = pose === 'jump' ? -28 : pose === 'chute' ? -10 : -stride;
  const aL = pose === 'jump' ? -52 : pose === 'chute' ? -145 : armL;
  const aR = pose === 'jump' ? 48 : pose === 'chute' ? 145 : armR;

  return (
    <g
      transform={`translate(${x},${y}) rotate(${rot}) scale(${flip ? -s : s},${s})`}
      opacity={opacity}
    >
      {/* Parachute back pack */}
      {parachute && (
        <rect
          x={-30}
          y={-152}
          width={24}
          height={56}
          rx={6}
          fill="#1b2a40"
          stroke={CREAM}
          strokeWidth={2.2}
        />
      )}

      {/* Two distinct legs with loafers */}
      {seated ? (
        <g>
          {/* Seated thighs & calves (two clear legs) */}
          <path
            d="M-12,-76 L34,-76 Q48,-76 48,-60 L48,-4 L32,-4 L32,-58 L-12,-58 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={2.5}
          />
          <ellipse cx={46} cy={-2} rx={15} ry={6.5} fill="#050911" stroke={stroke} strokeWidth={2} />
          <path
            d="M-2,-72 L46,-72 Q60,-72 60,-56 L60,-2 L44,-2 L44,-54 L-2,-54 Z"
            fill="#0b1322"
            stroke={stroke}
            strokeWidth={2.5}
          />
          <ellipse cx={58} cy={0} rx={15} ry={6.5} fill="#050911" stroke={stroke} strokeWidth={2} />
        </g>
      ) : (
        <g>
          {/* Left leg + loafer */}
          <g transform={`translate(-12,-86) rotate(${legL})`}>
            <rect x={-9} y={0} width={18} height={82} rx={7} fill={fill} stroke={stroke} strokeWidth={2.4} />
            <ellipse cx={3} cy={84} rx={14} ry={6} fill="#04070e" stroke={stroke} strokeWidth={2} />
          </g>
          {/* Right leg + loafer */}
          <g transform={`translate(12,-86) rotate(${legR})`}>
            <rect x={-9} y={0} width={18} height={82} rx={7} fill={fill} stroke={stroke} strokeWidth={2.4} />
            <ellipse cx={3} cy={84} rx={14} ry={6} fill="#04070e" stroke={stroke} strokeWidth={2} />
          </g>
        </g>
      )}

      {/* Left arm (back) */}
      <g transform={`translate(-24,-146) rotate(${aL})`}>
        <rect x={-7.5} y={0} width={15} height={64} rx={7} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <circle cx={0} cy={66} r={7} fill="#141e30" stroke={stroke} strokeWidth={1.8} />
      </g>

      {/* Suit torso / trenchcoat jacket */}
      <path
        d="M-26,-154 Q0,-164 26,-154 L30,-74 L-30,-74 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={2.6}
      />
      {/* Subtle white shirt collar & dark tie */}
      <polygon points="-7,-156 7,-156 0,-136" fill={CREAM} opacity={0.85} />
      <polygon points="-2.5,-150 2.5,-150 4,-120 0,-113 -4,-120" fill={subject ? RED : '#24354d'} opacity={0.9} />

      {/* Right arm (front) + optional briefcase */}
      <g transform={`translate(24,-146) rotate(${aR})`}>
        <rect x={-7.5} y={0} width={15} height={64} rx={7} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <circle cx={0} cy={66} r={7} fill="#141e30" stroke={stroke} strokeWidth={1.8} />
        {briefcase && (
          <g transform="translate(0,70)">
            <rect x={-22} y={4} width={44} height={30} rx={4} fill="#1a1412" stroke={GOLD} strokeWidth={2.2} />
            <path d="M-8,4 L-8,-3 L8,-3 L8,4" fill="none" stroke={GOLD} strokeWidth={2.2} />
          </g>
        )}
      </g>

      {/* Neck & head silhouette */}
      <rect x={-6.5} y={-168} width={13} height={14} fill={fill} />
      <circle cx={0} cy={-186} r={22} fill={fill} stroke={stroke} strokeWidth={2.6} />
      {/* Subtle wraparound sunglasses bar */}
      {subject && <rect x={-14} y={-191} width={28} height={7} rx={2.5} fill="#1c2a40" stroke={CREAM} strokeWidth={1} opacity={0.65} />}
    </g>
  );
};

// Clean anatomically correct flight attendant silhouette (two arms, two legs, 1971 airline cap)
const AttendantFigure = ({x = 460, y = 850, s = 1, flip = false, armL = 22, armR = -16, opacity = 1}) => {
  const fill = '#0b1424';
  const stroke = 'rgba(243,234,216,0.52)';
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
      {/* Two distinct legs */}
      <rect x={-16} y={-76} width={12} height={74} rx={5.5} fill={fill} stroke={stroke} strokeWidth={2} />
      <rect x={4} y={-76} width={12} height={74} rx={5.5} fill={fill} stroke={stroke} strokeWidth={2} />
      <ellipse cx={-10} cy={-1} rx={11} ry={5} fill="#04070e" stroke={stroke} strokeWidth={1.8} />
      <ellipse cx={10} cy={-1} rx={11} ry={5} fill="#04070e" stroke={stroke} strokeWidth={1.8} />

      {/* Left arm */}
      <g transform={`translate(-21,-142) rotate(${armL})`}>
        <rect x={-6.5} y={0} width={13} height={58} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={60} r={6} fill="#18253a" stroke={stroke} strokeWidth={1.5} />
      </g>
      {/* Right arm */}
      <g transform={`translate(21,-142) rotate(${armR})`}>
        <rect x={-6.5} y={0} width={13} height={58} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={60} r={6} fill="#18253a" stroke={stroke} strokeWidth={1.5} />
      </g>

      {/* Uniform dress / blazer silhouette */}
      <path d="M-21,-150 Q0,-158 21,-150 L29,-68 L-29,-68 Z" fill={fill} stroke={stroke} strokeWidth={2.4} />
      {/* Airline scarf accent */}
      <polygon points="-8,-149 8,-149 2,-132 -4,-132" fill={RED} opacity={0.82} />

      {/* Head & pillbox cap */}
      <rect x={-5.5} y={-164} width={11} height={14} fill={fill} />
      <circle cx={0} cy={-181} r={20} fill={fill} stroke={stroke} strokeWidth={2.4} />
      <path d="M-16,-196 L16,-196 L12,-208 L-12,-208 Z" fill="#17243b" stroke={CREAM} strokeWidth={2} />
    </g>
  );
};

// Parachute canopy with ribs and shroud lines
const ParachuteCanopy = ({x, y, s = 1, open = 1, sway = 0}) => {
  const spread = 0.28 + 0.72 * open;
  return (
    <g transform={`translate(${x},${y}) rotate(${sway}) scale(${s})`} opacity={open}>
      {/* Shroud lines */}
      {[-88, -52, -18, 18, 52, 88].map((lx, idx) => (
        <line
          key={idx}
          x1={lx * spread}
          y1={-66}
          x2={lx * 0.14}
          y2={18}
          stroke={CREAM}
          strokeWidth={1.8}
          opacity={0.72}
        />
      ))}
      {/* Canopy dome */}
      <path
        d={`M${-96 * spread},-64 C${-90 * spread},-136 ${90 * spread},-136 ${96 * spread},-64 Q${56 * spread},-74 ${32 * spread},-64 Q0,-74 ${-32 * spread},-64 Q${-56 * spread},-74 ${-96 * spread},-64 Z`}
        fill={CREAM}
        fillOpacity={0.9}
        stroke="#9fb3c8"
        strokeWidth={2.5}
      />
      {/* Panel seams */}
      <path
        d={`M${-32 * spread},-64 C${-28 * spread},-112 ${-14 * spread},-118 0,-118`}
        fill="none"
        stroke="#7b8fa6"
        strokeWidth={1.8}
      />
      <path
        d={`M${32 * spread},-64 C${28 * spread},-112 ${14 * spread},-118 0,-118`}
        fill="none"
        stroke="#7b8fa6"
        strokeWidth={1.8}
      />
    </g>
  );
};

const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={32} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={138} fontSize={24} fill="#9fb3c8" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={156} x2={348} y2={156} stroke={RED} strokeWidth={4} />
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
    stroke="#04060f"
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
// BEAT 1 (0 - 6.2s | frames 0 - 214): HOOK
// Boeing 727 silhouette crossing moon, tiny suited figure drops from rear airstair,
// big title THE JUMP.
// Camera: Left-to-right pan (-55 -> +55), upward tilt (+14 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [202, 214], [1, 0], clamp);
  const cam = makeCam(frame, 0, 214, -55, 55, 14, -14, -0.02, 0.09);

  const planeX = interpolate(frame, [0, 214], [160, 555], clamp);
  const planeY = interpolate(frame, [0, 214], [485, 430], clamp);
  const stairOpen = interpolate(frame, [28, 78], [0.25, 1], clamp);
  const dropT = interpolate(frame, [88, 198], [0, 1], clamp);
  const jumperOp = interpolate(frame, [82, 94], [0, 1], clamp) * interpolate(frame, [182, 206], [1, 0.25], clamp);
  const jumperX = planeX - 185 - dropT * 70;
  const jumperY = planeY + 95 + dropT * dropT * 390;
  const jumperRot = 12 + dropT * 22;

  const titleIn = interpolate(frame, [16, 40], [0, 1], clamp);
  const titleScale = interpolate(frame, [16, 44], [1.14, 1], clamp);
  const subIn = interpolate(frame, [42, 66], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={385} moonY={465} moonR={108} storm={0.38} />
        <MidMountainLayer cam={cam} horizonY={895} variant={0} />

        {/* Main layer (1.0x): Boeing 727 crossing the moon + tiny suited jumper */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Boeing727 x={planeX} y={planeY} s={1.18} rot={-6} airstair={stairOpen} />
          <SuitFigure
            x={jumperX}
            y={jumperY}
            s={0.34}
            rot={jumperRot}
            pose="jump"
            parachute
            opacity={jumperOp}
          />
          {/* Mid-forest treeline below the jump */}
          <g opacity={0.92}>
            {[-120, -40, 35, 110, 185, 260, 340, 420, 500, 580, 660, 745, 830].map((px, i) => (
              <PineTree
                key={i}
                x={px}
                y={1090}
                h={155 + (i % 3) * 45}
                w={82 + (i % 2) * 24}
                fill="#060e1c"
                stroke="#162742"
              />
            ))}
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.24} fogY={780} rainOpacity={0.28} />

        <DateStamp line1="NOV 24, 1971" line2="PACIFIC NORTHWEST" />

        <g transform={`translate(360,290) scale(${titleScale}) translate(-360,-290)`} opacity={titleIn}>
          <text
            x={360}
            y={292}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={92}
            letterSpacing={4}
            fill={GOLD}
            stroke="#04060f"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE JUMP
          </text>
        </g>
        <text
          x={360}
          y={346}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={26}
          letterSpacing={4}
          fill={CREAM}
          opacity={subIn}
        >
          FLIGHT 305 • D. B. COOPER
        </text>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (7.0 - 24.4s | frames 196 - 758): AIRPORT & TICKET
// Ticket stub 'DAN COOPER' stamped, name glitches cleanly to 'D. B. COOPER',
// date stamp NOVEMBER 24 1971, plane taking off.
// Camera: Right-to-left pan (+52 -> -52), downward tilt (-10 -> +12), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2Airport = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 196, 210, 746, 758);
  const cam = makeCam(frame, 196, 758, 52, -52, -10, 12, 0, 0.08);

  // Boarding silhouette walking toward jetway
  const walkX = interpolate(frame, [240, 470], [115, 395], clamp);
  const walkStride = Math.sin(frame * 0.22) * 18;
  const walkOp = interpolate(frame, [235, 255], [0, 1], clamp) * interpolate(frame, [450, 485], [1, 0], clamp);

  // Boeing 727 taxiing & taking off across the lower runway sky (clear below ticket stub)
  const takeoffT = interpolate(frame, [450, 750], [0, 1], clamp);
  const planeX = interpolate(frame, [200, 450, 750], [180, 290, 940], clamp);
  const planeY = 875 - Math.pow(takeoffT, 1.7) * 195;
  const planeRot = -takeoffT * 14;

  // Ticket stub appears & gets stamped
  const ticketIn = interpolate(frame, [285, 315], [0, 1], clamp);
  const ticketY = interpolate(frame, [285, 318], [505, 468], clamp) + Math.sin(frame * 0.04) * 3;
  const stampIn = interpolate(frame, [385, 405], [0, 1], clamp);
  const stampScale = interpolate(frame, [385, 408], [1.45, 1], clamp);

  // Clean horizontal chromatic/slice glitch: DAN COOPER -> D. B. COOPER around f638..692 (21.3s..23.1s)
  const glitchEnv = fadeWin(frame, 636, 654, 676, 696);
  const isDB = frame >= 666;
  const glitchShift = Math.sin((frame - 636) * 0.36) * 14 * glitchEnv;
  const pressNoteIn = interpolate(frame, [675, 698], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={580} moonY={155} moonR={44} storm={0.22} />

        {/* Mid layer (0.45x): Portland PDX night terminal, control tower & runway horizon */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={850} width={1380} height={540} fill="url(#nfTarmacGrad)" />
          {/* Control tower silhouette */}
          <g transform="translate(565,852)">
            <rect x={-22} y={-215} width={44} height={215} fill="#0c172b" stroke="#284061" strokeWidth={2.5} />
            <polygon points="-46,-215 46,-215 36,-258 -36,-258" fill="#132440" stroke="#45658a" strokeWidth={2.5} />
            <rect x={-34} y={-246} width={68} height={18} fill="#ffd98a" opacity={0.55} />
            <line x1={0} y1={-258} x2={0} y2={-298} stroke="#6382a6" strokeWidth={3} />
            <circle cx={0} cy={-298} r={4} fill={RED} />
          </g>
          {/* Low terminal buildings */}
          <rect x={-240} y={765} width={460} height={88} fill="#0b1526" stroke="#253b59" strokeWidth={2.5} />
          {Array.from({length: 12}).map((_, i) => (
            <rect key={i} x={-210 + i * 36} y={788} width={22} height={24} fill="#ffd580" opacity={0.34} />
          ))}
          <rect x={630} y={785} width={360} height={68} fill="#0b1526" stroke="#253b59" strokeWidth={2.5} />
          {/* Steady blue/gold runway edge lights */}
          {Array.from({length: 16}).map((_, i) => (
            <circle key={i} cx={-260 + i * 84} cy={854} r={3.8} fill={i % 3 === 0 ? GOLD : '#5da6ff'} opacity={0.82} />
          ))}
        </ParallaxLayer>

        {/* Main layer (1.0x): Runway deck, Boeing 727 takeoff, boarding passenger */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Perspective tarmac lane */}
          <path d="M-320,888 L1040,888 L1040,1260 L-320,1260 Z" fill="#060c17" opacity={0.82} />
          <line x1={-320} y1={912} x2={1040} y2={912} stroke={GOLD} strokeWidth={4} strokeDasharray="36 28" opacity={0.42} />

          {/* Boeing 727 taking off */}
          <Boeing727 x={planeX} y={planeY} s={0.96} rot={planeRot} gear={takeoffT < 0.25} />

          {/* Suited passenger with briefcase heading to gate */}
          <SuitFigure
            x={walkX}
            y={945}
            s={0.78}
            stride={walkStride}
            armL={-walkStride * 0.8}
            armR={walkStride * 0.5}
            briefcase
            opacity={walkOp}
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="airport" fogOpacity={0.2} fogY={845} rainOpacity={0.18} />

        {/* Screen-space Archive Boarding Ticket Stub */}
        <g transform={`translate(${360 - cam.x * 0.08},${ticketY}) rotate(-1.6)`} opacity={ticketIn}>
          {/* Drop shadow */}
          <rect x={-292} y={-158} width={600} height={332} rx={10} fill="#02050b" opacity={0.68} />
          {/* Cream ticket paper with perforated tear notch */}
          <path
            d="M-300,-166 L300,-166 L300,-18 A16,16 0 0 0 300,14 L300,166 L-300,166 L-300,14 A16,16 0 0 0 -300,-18 Z"
            fill={CREAM}
          />
          {/* Top airline banner */}
          <rect x={-300} y={-166} width={600} height={58} rx={4} fill="#141e30" />
          <rect x={-300} y={-114} width={600} height={6} fill={RED} />
          <text
            x={-274}
            y={-128}
            fontFamily={MONO}
            fontWeight={900}
            fontSize={22}
            fill={CREAM}
            letterSpacing={2}
          >
            NORTHWEST ORIENT AIRLINES
          </text>
          <text
            x={274}
            y={-128}
            textAnchor="end"
            fontFamily={MONO}
            fontWeight={900}
            fontSize={22}
            fill={GOLD}
          >
            FLT 305
          </text>

          {/* Route & fare metadata */}
          <text x={-272} y={-74} fontFamily={MONO} fontWeight={700} fontSize={19} fill="#5e6878">
            PASSENGER NAME (CASH FARE $20.00)
          </text>

          {/* Passenger name with clean chromatic horizontal glitch transition */}
          <g transform="translate(-272,-20)">
            {glitchEnv > 0.02 && (
              <>
                <text
                  x={glitchShift}
                  y={-2}
                  fontFamily={MONO}
                  fontWeight={900}
                  fontSize={46}
                  fill={RED}
                  opacity={0.72 * glitchEnv}
                  letterSpacing={2}
                >
                  {isDB ? 'D. B. COOPER' : 'DAN COOPER'}
                </text>
                <text
                  x={-glitchShift}
                  y={2}
                  fontFamily={MONO}
                  fontWeight={900}
                  fontSize={46}
                  fill="#2d8cff"
                  opacity={0.62 * glitchEnv}
                  letterSpacing={2}
                >
                  {isDB ? 'DAN COOPER' : 'D. B. COOPER'}
                </text>
              </>
            )}
            <text
              x={0}
              y={0}
              fontFamily={MONO}
              fontWeight={900}
              fontSize={46}
              fill={isDB ? RED : '#131b29'}
              letterSpacing={2}
            >
              {isDB ? 'D. B. COOPER' : 'DAN COOPER'}
            </text>
            {/* Subtle horizontal scan slice during glitch */}
            {glitchEnv > 0.05 && (
              <rect x={-4} y={-24} width={410} height={5} fill={CREAM} opacity={0.75 * glitchEnv} />
            )}
          </g>

          <line x1={-272} y1={8} x2={272} y2={8} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />

          {/* Flight details row */}
          <text x={-272} y={48} fontFamily={MONO} fontWeight={700} fontSize={20} fill="#5e6878">FROM</text>
          <text x={-272} y={80} fontFamily={MONO} fontWeight={900} fontSize={28} fill="#162030">PORTLAND (PDX)</text>

          <text x={45} y={48} fontFamily={MONO} fontWeight={700} fontSize={20} fill="#5e6878">TO</text>
          <text x={45} y={80} fontFamily={MONO} fontWeight={900} fontSize={28} fill="#162030">SEATTLE (SEA)</text>

          <text x={-272} y={134} fontFamily={MONO} fontWeight={700} fontSize={22} fill="#253142">
            BOEING 727-100 • SEAT 18E • NOV 24 1971
          </text>

          {/* Red rubber stamp */}
          <g transform={`translate(160,-52) rotate(-12) scale(${stampScale})`} opacity={stampIn}>
            <rect x={-114} y={-32} width={228} height={60} rx={6} fill="none" stroke={RED} strokeWidth={5.5} />
            <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={RED} letterSpacing={3}>
              BOARDED
            </text>
          </g>

          {/* Press mishearing correction tag */}
          <g transform="translate(0,188)" opacity={pressNoteIn}>
            <rect x={-240} y={-26} width={480} height={46} rx={6} fill="#121c2e" stroke={GOLD} strokeWidth={2.5} />
            <text y={5} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={GOLD} letterSpacing={2}>
              MISHEARD BY PRESS AS D. B. COOPER
            </text>
          </g>
        </g>

        <DateStamp line1="NOVEMBER 24, 1971" line2="PORTLAND, OREGON — PDX" />
        <BigText y={248} text="FLIGHT 305 • BOEING 727" size={38} color={CREAM} opacity={interpolate(frame, [215, 240], [0, 1], clamp)} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (25.3 - 37.7s | frames 742 - 1152): CABIN
// Note handed over, open briefcase with red sticks/wires/battery,
// demand cards $200,000 and 4 PARACHUTES.
// Camera: Diagonal tilt-down & push-in (-24 -> +28, -22 -> +18, zoom -0.02 -> +0.09)
// ============================================================================
const Scene3Cabin = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 742, 756, 1140, 1152);
  const cam = makeCam(frame, 742, 1152, -24, 28, -22, 18, -0.02, 0.09);

  // Sub-beats inside cabin
  const noteHand = interpolate(frame, [785, 835], [0, 1], clamp);
  const noteCardOp = fadeWin(frame, 800, 820, 886, 904);
  const briefcaseOp = fadeWin(frame, 896, 916, 986, 1004);
  const demandsOp = interpolate(frame, [996, 1018], [0, 1], clamp);
  const card2Op = interpolate(frame, [1068, 1094], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.05) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        {/* Far layer (0.15x): Night sky & moon visible outside oval cabin windows */}
        <FarSkyLayer cam={cam} frame={frame} moonX={545} moonY={385} moonR={46} storm={0.35} />

        {/* Mid layer (0.45x): Wingtip silhouette & night cloud deck outside windows */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <path d="M-260,640 L1020,575 L1020,760 L-260,760 Z" fill="#0d1a30" opacity={0.7} />
          <path d="M-120,615 L440,565 L495,585 L-120,655 Z" fill="#13233b" stroke="#3c5a7d" strokeWidth={2.5} />
          <circle cx={462} cy={576} r={5} fill={RED} />
        </ParallaxLayer>

        {/* Main layer (1.0x): Boeing 727 cabin interior wall with window cutouts, seat 18E & figures */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Interior cabin bulkhead with 3 oval window cutouts (via even-odd path) */}
          <path
            fillRule="evenodd"
            fill="url(#nfCabinGrad)"
            d="M-260,-140 L980,-140 L980,1360 L-260,1360 Z
               M130,360 A54,74 0 1 0 238,360 A54,74 0 1 0 130,360 Z
               M306,360 A54,74 0 1 0 414,360 A54,74 0 1 0 306,360 Z
               M482,360 A54,74 0 1 0 590,360 A54,74 0 1 0 482,360 Z"
          />
          {/* Window trim frames */}
          {[184, 360, 536].map((wx, idx) => (
            <ellipse
              key={idx}
              cx={wx}
              cy={360}
              rx={56}
              ry={76}
              fill="none"
              stroke="#3b5373"
              strokeWidth={7}
            />
          ))}

          {/* Overhead bin rail & reading light pools */}
          <rect x={-260} y={182} width={1240} height={62} fill="#142138" stroke="#2c4363" strokeWidth={3} />
          <circle cx={245} cy={520} r={190} fill="url(#nfLampPool)" />
          <circle cx={475} cy={520} r={160} fill="url(#nfLampPool)" opacity={0.65} />

          {/* Cabin floor & seat 18E */}
          <rect x={-260} y={848} width={1240} height={380} fill="#080f1d" stroke="#223552" strokeWidth={3} />
          {/* Seat 18E backrest & cushion */}
          <g transform="translate(178,665)">
            <rect x={-36} y={-24} width={44} height={198} rx={12} fill="#182740" stroke="#3f597d" strokeWidth={3} />
            <rect x={-20} y={120} width={128} height={42} rx={10} fill="#182740" stroke="#3f597d" strokeWidth={3} />
            <rect x={-10} y={162} width={16} height={38} fill="#0d1626" />
            <rect x={82} y={162} width={16} height={38} fill="#0d1626" />
          </g>

          {/* Cooper seated in 18E handing folded note */}
          <SuitFigure
            x={222}
            y={852}
            s={1.08}
            seated
            armL={-10}
            armR={-38 - noteHand * 46}
          />
          {/* Note passing between hands */}
          <g
            transform={`translate(${295 + noteHand * 82},${705 - noteHand * 16}) rotate(${-14 + noteHand * 20})`}
            opacity={interpolate(frame, [765, 785], [0, 1], clamp)}
          >
            <rect x={-22} y={-13} width={44} height={26} rx={2} fill={CREAM} stroke="#8f8370" strokeWidth={2} />
            <line x1={-14} y1={-4} x2={14} y2={-4} stroke="#475060" strokeWidth={2} />
            <line x1={-14} y1={4} x2={10} y2={4} stroke="#475060" strokeWidth={2} />
          </g>

          {/* Flight attendant standing in aisle receiving note */}
          <AttendantFigure
            x={476}
            y={868}
            s={1.08}
            armL={26 + noteHand * 38}
            armR={-12}
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="cabin" fogOpacity={0.14} fogY={780} />

        {/* Insert 1: Handed Note Card */}
        <g transform={`translate(360,${482 + floatY}) rotate(-2)`} opacity={noteCardOp}>
          <rect x={-258} y={-102} width={532} height={218} rx={8} fill="#02050b" opacity={0.68} />
          <rect x={-266} y={-110} width={532} height={218} rx={6} fill={CREAM} stroke="#9c907b" strokeWidth={3} />
          <line x1={-236} y1={-56} x2={236} y2={-56} stroke="#c9bfa9" strokeWidth={2} />
          <line x1={-236} y1={-6} x2={236} y2={-6} stroke="#c9bfa9" strokeWidth={2} />
          <line x1={-236} y1={44} x2={236} y2={44} stroke="#c9bfa9" strokeWidth={2} />
          <text x={0} y={-68} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill="#1e2736">
            MISS — YOU&apos;D BETTER LOOK
          </text>
          <text x={0} y={-18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED}>
            I HAVE A BOMB
          </text>
          <text x={0} y={32} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill="#1e2736">
            IN MY BRIEFCASE.
          </text>
          <text x={0} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill="#665d4f" letterSpacing={2}>
            PASSED TO FLIGHT ATTENDANT • SEAT 18E
          </text>
        </g>

        {/* Insert 2: Open Briefcase with red sticks, wires, and battery */}
        <g transform={`translate(360,${520 + floatY})`} opacity={briefcaseOp}>
          <rect x={-282} y={-188} width={580} height={392} rx={16} fill="#02050b" opacity={0.76} />
          {/* Open lid (upper half) */}
          <rect x={-278} y={-194} width={556} height={154} rx={12} fill="#1b1514" stroke="#634d42" strokeWidth={5} />
          <rect x={-258} y={-176} width={516} height={120} rx={6} fill="#261d1a" stroke="#45352d" strokeWidth={2} />
          {/* Metal clasp latches */}
          <rect x={-160} y={-198} width={38} height={14} rx={3} fill={GOLD} />
          <rect x={122} y={-198} width={38} height={14} rx={3} fill={GOLD} />
          <text x={0} y={-110} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={CREAM} opacity={0.78} letterSpacing={3}>
            ATTACHE CASE — OPENED
          </text>

          {/* Briefcase base tray (lower half) */}
          <rect x={-278} y={-36} width={556} height={224} rx={12} fill="#161110" stroke="#755c4f" strokeWidth={5} />
          <rect x={-258} y={-18} width={516} height={188} rx={6} fill="#0f0c0b" />

          {/* 8 Red sticks bundled together (left/center) */}
          <g transform="translate(-145,76)">
            {[-48, -24, 0, 24].map((ry, i) => (
              <g key={i}>
                <rect x={-86} y={ry - 10} width={172} height={20} rx={8} fill={RED} stroke="#8f0d19" strokeWidth={2.5} />
                <line x1={-76} y1={ry - 3} x2={76} y2={ry - 3} stroke="#ff6b78" strokeWidth={2.5} opacity={0.55} />
              </g>
            ))}
            {/* Black tape straps */}
            <rect x={-48} y={-60} width={16} height={96} fill="#1a1d24" stroke="#454e5e" strokeWidth={1.5} />
            <rect x={32} y={-60} width={16} height={96} fill="#1a1d24" stroke="#454e5e" strokeWidth={1.5} />
          </g>

          {/* Cylindrical battery (right side) */}
          <g transform="translate(152,78)">
            <rect x={-56} y={-52} width={112} height={106} rx={10} fill="#1c3554" stroke="#789cc4" strokeWidth={3} />
            <rect x={-56} y={-24} width={112} height={36} fill={GOLD} opacity={0.85} />
            <text x={0} y={0} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill="#111824">
              BATTERY
            </text>
            {/* Terminals */}
            <rect x={-32} y={-64} width={16} height={14} rx={2} fill="#cfd8e3" />
            <rect x={16} y={-64} width={16} height={14} rx={2} fill="#cfd8e3" />
          </g>

          {/* Tangled connecting wires (red, gold, copper) */}
          <g fill="none" strokeLinecap="round">
            <path d="M-56,42 C-12,18 28,96 72,48 C98,20 112,2 128,14" stroke={RED} strokeWidth={5} />
            <path d="M-56,74 C-8,118 44,18 88,88 C110,122 146,12 176,14" stroke={GOLD} strokeWidth={4.5} />
            <path d="M-56,96 C12,138 58,92 104,116 C126,126 144,18 128,16" stroke="#d98a4e" strokeWidth={4} />
          </g>
        </g>

        {/* Insert 3: Demand Cards ($200,000 + 4 PARACHUTES) */}
        <g opacity={demandsOp}>
          {/* Card A: $200,000 */}
          <g transform={`translate(360,${398 + floatY}) rotate(-1.5)`}>
            <rect x={-264} y={-76} width={544} height={164} rx={10} fill="#02050b" opacity={0.72} />
            <rect x={-272} y={-84} width={544} height={164} rx={8} fill={CREAM} stroke="#1a2436" strokeWidth={4} />
            <rect x={-272} y={-84} width={544} height={42} rx={4} fill="#141f33" />
            <text x={0} y={-56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} fill={GOLD} letterSpacing={3}>
              DEMAND 01 • RANSOM
            </text>
            <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={62} fill={RED} letterSpacing={2}>
              $200,000
            </text>
            <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill="#253142" letterSpacing={2}>
              IN NEGOTIABLE $20 BILLS
            </text>
          </g>

          {/* Card B: 4 PARACHUTES */}
          <g transform={`translate(360,${592 + floatY}) rotate(1.5)`} opacity={card2Op}>
            <rect x={-264} y={-76} width={544} height={164} rx={10} fill="#02050b" opacity={0.72} />
            <rect x={-272} y={-84} width={544} height={164} rx={8} fill="#121c2e" stroke={GOLD} strokeWidth={4} />
            <rect x={-272} y={-84} width={544} height={42} rx={4} fill={RED} />
            <text x={0} y={-56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} fill={CREAM} letterSpacing={3}>
              DEMAND 02 • EQUIPMENT
            </text>
            <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={54} fill={GOLD} letterSpacing={2}>
              4 PARACHUTES
            </text>
            <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={CREAM} letterSpacing={2}>
              2 BACKPACK • 2 FRONT RESERVE
            </text>
          </g>
        </g>

        <DateStamp line1="FLIGHT 305" line2="IN FLIGHT — SEAT 18E" />
        <BigText y={240} text="BRIEFCASE BOMB THREAT" size={38} color={RED} opacity={interpolate(frame, [785, 810], [0, 1], clamp)} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (38.4 - 48.9s | frames 1136 - 1490): SEATTLE TARMAC AT NIGHT
// Passengers walking away, plane departing low toward MEXICO CITY stamp,
// below 10,000 ft, slower than 200 knots.
// Camera: Tracking left-to-right pan (-60 -> +60), gentle rise (+10 -> -10), dolly-out (+0.06 -> -0.01)
// ============================================================================
const Scene4Seattle = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1136, 1150, 1478, 1490);
  const cam = makeCam(frame, 1136, 1490, -60, 60, 10, -10, 0.06, -0.01);

  const departT = interpolate(frame, [1285, 1485], [0, 1], clamp);
  const passOp = interpolate(frame, [1145, 1165], [0, 1], clamp) * interpolate(frame, [1278, 1306], [1, 0], clamp);
  const passShift = interpolate(frame, [1145, 1300], [0, 225], clamp);

  const planeX = interpolate(frame, [1140, 1285, 1485], [205, 225, 760], clamp);
  const planeY = interpolate(frame, [1285, 1485], [755, 635], clamp);
  const planeRot = interpolate(frame, [1285, 1365, 1485], [0, -7, -3], clamp);

  const releasedOp = fadeWin(frame, 1158, 1180, 1275, 1295);
  const mexicoIn = interpolate(frame, [1305, 1328], [0, 1], clamp);
  const mexicoScale = interpolate(frame, [1305, 1330], [1.35, 1], clamp);
  const limitsIn = interpolate(frame, [1372, 1396], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={590} moonY={155} moonR={46} storm={0.32} />

        {/* Mid layer (0.45x): Sea-Tac airport hangars, floodlight masts, city glow */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={810} width={1380} height={600} fill="url(#nfTarmacGrad)" />
          {/* Hangars & terminal silhouettes */}
          <path d="M-240,812 L-240,700 Q-80,662 80,700 L80,812 Z" fill="#0b1526" stroke="#284061" strokeWidth={2.5} />
          <rect x={390} y={725} width={480} height={88} fill="#0c172b" stroke="#284061" strokeWidth={2.5} />
          {Array.from({length: 11}).map((_, i) => (
            <rect key={i} x={415 + i * 40} y={746} width={22} height={24} fill="#ffe194" opacity={0.36} />
          ))}
          {/* Tarmac floodlight towers with warm downward pools */}
          {[140, 620].map((tx, idx) => (
            <g key={idx} transform={`translate(${tx},812)`}>
              <line x1={0} y1={0} x2={0} y2={-220} stroke="#364f70" strokeWidth={6} />
              <rect x={-26} y={-226} width={52} height={12} fill="#1c2c45" stroke="#7c98ba" strokeWidth={2} />
              <polygon points="-24,-214 24,-214 140,12 -140,12" fill="#ffe194" opacity={0.09} />
            </g>
          ))}
          {/* Wet runway reflections */}
          {Array.from({length: 14}).map((_, i) => (
            <ellipse key={i} cx={-210 + i * 88} cy={834} rx={18} ry={3} fill={i % 2 ? '#5da6ff' : GOLD} opacity={0.42} />
          ))}
        </ParallaxLayer>

        {/* Main layer (1.0x): Boeing 727, released passengers walking away, low departure */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Wet tarmac surface */}
          <rect x={-320} y={836} width={1380} height={460} fill="#050b16" opacity={0.86} />
          <line x1={-320} y1={876} x2={1040} y2={876} stroke={CREAM} strokeWidth={3} strokeDasharray="34 26" opacity={0.28} />

          {/* Boeing 727 parked then departing low */}
          <Boeing727 x={planeX} y={planeY} s={1.06} rot={planeRot} gear={departT < 0.2} />

          {/* 36 Passengers walking away across the wet tarmac (clean two-arm, two-leg silhouettes) */}
          <g opacity={passOp}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const px = 295 + i * 54 + passShift * (0.75 + (i % 2) * 0.14);
              const py = 892 + (i % 3) * 18;
              const stride = Math.sin(frame * 0.2 + i * 1.4) * 16;
              return (
                <SuitFigure
                  key={i}
                  x={px}
                  y={py}
                  s={0.54 + (i % 2) * 0.05}
                  subject={false}
                  stride={stride}
                  armL={-stride * 0.7}
                  armR={stride * 0.7}
                />
              );
            })}
          </g>

          {/* Low-altitude flight ceiling dashed guide line when departing */}
          {departT > 0.08 && (
            <g opacity={departT * 0.75}>
              <line x1={-220} y1={525} x2={980} y2={525} stroke={RED} strokeWidth={3} strokeDasharray="16 12" />
              <text x={55} y={512} fontFamily={MONO} fontWeight={700} fontSize={20} fill={RED} letterSpacing={2}>
                CEILING: 10,000 FT MAX
              </text>
            </g>
          )}
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="airport" fogOpacity={0.22} fogY={820} rainOpacity={0.32} />

        {/* Phase A badge: 36 Passengers Released */}
        <g opacity={releasedOp}>
          <BigText y={260} text="36 PASSENGERS RELEASED" size={38} color={CREAM} />
          <BigText y={312} text="CREW STAYED ABOARD" size={34} color={GOLD} />
        </g>

        {/* Phase B: MEXICO CITY destination stamp + altitude/airspeed specs */}
        <g transform={`translate(360,335) rotate(-5) scale(${mexicoScale})`} opacity={mexicoIn}>
          <rect x={-232} y={-58} width={464} height={116} rx={10} fill="#091224" fillOpacity={0.85} stroke={RED} strokeWidth={6} />
          <text y={-10} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={CREAM} letterSpacing={4}>
            ORDERED HEADING →
          </text>
          <text y={38} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={48} fill={RED} letterSpacing={5}>
            MEXICO CITY
          </text>
        </g>

        <g transform="translate(360,468)" opacity={limitsIn}>
          <rect x={-268} y={-36} width={536} height={74} rx={8} fill="#0c172b" fillOpacity={0.88} stroke={GOLD} strokeWidth={3} />
          <text x={-130} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={GOLD}>
            &lt; 10,000 FT
          </text>
          <line x1={0} y1={-22} x2={0} y2={24} stroke="#3c5575" strokeWidth={2.5} />
          <text x={134} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={CREAM}>
            &lt; 200 KNOTS
          </text>
        </g>

        <DateStamp line1="SEATTLE-TACOMA" line2="NOV 24, 1971 • NIGHT" />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (49.8 - 59.4s | frames 1474 - 1798): THE JUMP
// Airstair lowers, figure steps into dark, parachute canopy opens over pine forest,
// cooper-sim.jpg inset archive-photo card (NO SIMULATION label), text NEVER IDENTIFIED.
// Camera: Diagonal plunge Right-to-Left + Tilt-Down (+48 -> -48, -26 -> +30, zoom -0.02 -> +0.10)
// ============================================================================
const Scene5Jump = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1474, 1488, 1786, 1798);
  const cam = makeCam(frame, 1474, 1798, 48, -48, -26, 30, -0.02, 0.1);

  // Plane crosses upper sky while lowering rear airstair
  const planeX = interpolate(frame, [1474, 1798], [220, 620], clamp);
  const planeY = interpolate(frame, [1474, 1798], [295, 238], clamp);
  const stairOpen = interpolate(frame, [1498, 1608], [0.08, 1], clamp);

  // Jumper steps out on left side and drops, then parachute canopy opens over pines
  const stepT = interpolate(frame, [1595, 1672], [0, 1], clamp);
  const chuteOpen = interpolate(frame, [1655, 1690], [0, 1], clamp);
  const jumperX = interpolate(frame, [1595, 1672, 1798], [215, 178, 155], clamp);
  const jumperY = interpolate(frame, [1595, 1672, 1798], [372, 650, 790], clamp);
  const chuteSway = Math.sin(frame * 0.08) * 6 * chuteOpen;

  // Inset archive-photo card positioned cleanly on right so jumper + canopy stay unobstructed on left
  const photoOp = fadeWin(frame, 1532, 1554, 1716, 1738);
  const photoZoom = 1.04 + interpolate(frame, [1532, 1738], [0, 0.08], clamp);
  const photoPanY = interpolate(frame, [1532, 1738], [-6, 8], clamp);

  // NEVER IDENTIFIED text
  const neverIn = interpolate(frame, [1720, 1744], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={195} moonR={52} storm={0.82} />
        <MidMountainLayer cam={cam} horizonY={845} variant={2} />

        {/* Main layer (1.0x): Boeing 727 lowering airstair, jumper, parachute canopy, dense pine forest */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Boeing727 x={planeX} y={planeY} s={1.08} rot={-5} airstair={stairOpen} />

          {/* Jumping figure -> parachute canopy opening */}
          {frame >= 1592 && (
            <g>
              <ParachuteCanopy x={jumperX} y={jumperY - 120} s={0.92} open={chuteOpen} sway={chuteSway} />
              <SuitFigure
                x={jumperX}
                y={jumperY}
                s={0.54}
                rot={chuteOpen > 0.2 ? chuteSway * 0.8 : 14 + stepT * 10}
                pose={chuteOpen > 0.35 ? 'chute' : 'jump'}
                parachute
              />
            </g>
          )}

          {/* Dense Cascade pine forest canopy beneath */}
          <g>
            {Array.from({length: 16}).map((_, i) => (
              <PineTree
                key={i}
                x={-160 + i * 72}
                y={1070 + (i % 2) * 24}
                h={175 + (i % 4) * 42}
                w={88 + (i % 3) * 20}
                fill="#050c19"
                stroke="#182c4a"
              />
            ))}
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.28} fogY={785} rainOpacity={0.48} />

        <DateStamp line1="8:00 PM • NOV 24" line2="NEAR ARIEL, WASHINGTON" />

        <g opacity={neverIn}>
          <BigText y={268} text="NEVER IDENTIFIED" size={48} color={RED} />
          <BigText y={326} text="OR CAUGHT." size={44} color={CREAM} />
        </g>
        <Grain frame={frame} />
      </svg>

      {/* Inset archive-photo card (cooper-sim.jpg, clean cream frame, no label) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'flex-end',
          paddingTop: 428,
          paddingRight: 30,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '10px 10px 34px 10px',
            borderRadius: 8,
            boxShadow: '0 18px 46px rgba(0,0,0,0.84)',
            transform: 'rotate(1.4deg)',
          }}
        >
          <div
            style={{
              width: 392,
              height: 342,
              overflow: 'hidden',
              borderRadius: 3,
              backgroundColor: '#050b16',
            }}
          >
            <Img
              src={staticFile('cooper-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 27%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
              }}
            />
          </div>
          <div
            style={{
              marginTop: 8,
              textAlign: 'center',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 16,
              letterSpacing: 2.5,
              color: '#1b2433',
            }}
          >
            FLIGHT 305 • ARIEL, WA • 8:00 PM
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (60.0 - 71.0s | frames 1782 - 2148): COLUMBIA RIVER BANK 1980
// Decaying bundle of twenty-dollar bills in mud, serial numbers highlighted.
// Camera: Slow left-to-right sweep (-44 -> +48), upward rise (+18 -> -14), dolly-in (0 -> +0.085)
// ============================================================================
const Scene6River = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1782, 1796, 2136, 2148);
  const cam = makeCam(frame, 1782, 2148, -44, 48, 18, -14, 0, 0.085);

  const ripple = Math.sin(frame * 0.07) * 8;
  const serialCardIn = fadeWin(frame, 1985, 2008, 2136, 2148);
  const serialHl = interpolate(frame, [2025, 2052], [0, 1], clamp);
  const restNeverIn = interpolate(frame, [2078, 2102], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={580} moonY={155} moonR={44} storm={0.22} />

        {/* Mid layer (0.45x): Opposite river bluff + dark Columbia River water + moon glint */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <path
            d="M-320,685 L-180,628 L25,650 L210,612 L435,642 L680,605 L960,645 L1060,685 Z"
            fill="#0c192e"
          />
          <rect x={-320} y={680} width={1380} height={680} fill="url(#nfRiverGrad)" />
          <line x1={-320} y1={680} x2={1060} y2={680} stroke="#2e4f78" strokeWidth={2.5} opacity={0.55} />

          {/* Calm moon glints on Columbia River */}
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse
              key={i}
              cx={555 + Math.sin(frame * 0.05 + i) * 10}
              cy={704 + i * 24}
              rx={28 + i * 14}
              ry={2.8}
              fill="#b8d4f2"
              opacity={0.44 - i * 0.06}
            />
          ))}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M-320,${735 + i * 38} Q${120 + ripple},${724 + i * 38} 480,${735 + i * 38} T1060,${735 + i * 38}`}
              fill="none"
              stroke="#2a486b"
              strokeWidth={3}
              opacity={0.48}
            />
          ))}
        </ParallaxLayer>

        {/* Main layer (1.0x): Muddy Tena Bar sandy bank + decaying bundles of $20 bills */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Wet river sand & mud bank */}
          <path
            d="M-320,810 Q140,762 415,786 Q720,812 1060,770 L1060,1320 L-320,1320 Z"
            fill="#141820"
            stroke="#36465c"
            strokeWidth={3}
          />
          <path
            d="M-320,842 Q180,806 460,828 Q750,848 1060,818 L1060,1320 L-320,1320 Z"
            fill="#0d1118"
          />

          {/* Small silhouette of boy standing/crouching on left bank discovering the cash */}
          <SuitFigure
            x={145}
            y={848}
            s={0.56}
            subject={false}
            armL={-18}
            armR={38}
            stride={8}
          />

          {/* Decaying ransom bundles of $20 bills half-buried in wet mud */}
          <g transform="translate(385,876)">
            {/* Dark mud puddle hollow */}
            <ellipse cx={0} cy={14} rx={198} ry={58} fill="#070a0f" stroke="#222d3d" strokeWidth={2.5} />

            {/* Bundle 1 (back angled) */}
            <g transform="translate(-52,-18) rotate(-14)">
              <rect x={-96} y={-40} width={192} height={82} rx={5} fill="#5e6b58" stroke="#30382d" strokeWidth={3} />
              <rect x={-86} y={-30} width={172} height={62} rx={3} fill="#76856e" stroke="#454f40" strokeWidth={2} />
              {/* Frayed/rotted edges */}
              <polygon points="86,-30 98,-18 82,-6 96,12 80,26 96,36 74,40" fill="#141820" />
              <text x={-64} y={8} fontFamily={MONO} fontWeight={900} fontSize={26} fill="#253022">$20</text>
              <text x={24} y={8} fontFamily={MONO} fontWeight={900} fontSize={26} fill="#253022">20</text>
              {/* Decaying rubber band */}
              <rect x={-12} y={-42} width={18} height={86} fill="#3a2f22" opacity={0.88} />
            </g>

            {/* Bundle 2 (center-front hero $20 stack) */}
            <g transform="translate(26,6) rotate(7)">
              <rect x={-106} y={-44} width={212} height={92} rx={5} fill="#4d5948" stroke="#242b22" strokeWidth={3} />
              <rect x={-102} y={-50} width={204} height={88} rx={4} fill="#697862" stroke="#364033" strokeWidth={2.5} />
              <rect x={-90} y={-38} width={180} height={64} rx={2} fill="#82917a" stroke="#4b5746" strokeWidth={2} />
              {/* Oval portrait medallion */}
              <ellipse cx={0} cy={-6} rx={22} ry={26} fill="#63705d" stroke="#394235" strokeWidth={2} />
              <text x={-76} y={-14} fontFamily={MONO} fontWeight={900} fontSize={22} fill="#1f291c">$20</text>
              <text x={44} y={18} fontFamily={MONO} fontWeight={900} fontSize={22} fill="#1f291c">$20</text>
              {/* Serial number printed on bill */}
              <text x={-76} y={16} fontFamily={MONO} fontWeight={700} fontSize={12} fill="#1a2417">
                L35461411B
              </text>
              {/* Rotted corner & mud smear */}
              <polygon points="-102,-50 -80,-50 -92,-34 -102,-22" fill="#141820" />
              <ellipse cx={64} cy={22} rx={36} ry={14} fill="#1b1815" opacity={0.68} />
              {/* Disintegrating band */}
              <rect x={-8} y={-52} width={16} height={94} fill="#3d3021" opacity={0.9} />
            </g>

            {/* Mud clumps & pebbles overlapping edges of bills */}
            <ellipse cx={-125} cy={32} rx={42} ry={15} fill="#171b22" />
            <ellipse cx={128} cy={38} rx={48} ry={16} fill="#141820" />
            <ellipse cx={-28} cy={46} rx={34} ry={11} fill="#181c24" />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="river" fogOpacity={0.24} fogY={765} rainOpacity={0.14} />

        {/* Forensic Serial Number Verification Card */}
        <g transform="translate(360,485) rotate(-1.2)" opacity={serialCardIn}>
          <rect x={-278} y={-118} width={572} height={252} rx={10} fill="#02050b" opacity={0.74} />
          <rect x={-286} y={-126} width={572} height={252} rx={8} fill={CREAM} stroke="#1d283b" strokeWidth={4} />
          <rect x={-286} y={-126} width={572} height={46} rx={4} fill="#141f33" />
          <text x={0} y={-95} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={GOLD} letterSpacing={2.5}>
            FBI SERIAL LEDGER • $5,800 RECOVERED
          </text>

          {/* Serial number rows with gold highlight sweep */}
          {[
            {sn: 'L35461411B', tag: 'MATCH'},
            {sn: 'L35461412B', tag: 'MATCH'},
            {sn: 'G38764301A', tag: 'MATCH'},
          ].map((row, idx) => (
            <g key={idx} transform={`translate(0,${-40 + idx * 50})`}>
              <rect
                x={-248}
                y={-24}
                width={318 * serialHl}
                height={36}
                rx={4}
                fill={GOLD}
                opacity={0.42}
              />
              <text x={-236} y={4} fontFamily={MONO} fontWeight={900} fontSize={30} fill="#152030" letterSpacing={3}>
                {row.sn}
              </text>
              <rect x={112} y={-22} width={132} height={34} rx={4} fill="none" stroke={RED} strokeWidth={3} opacity={serialHl} />
              <text x={178} y={3} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={RED} opacity={serialHl}>
                {row.tag}
              </text>
            </g>
          ))}
        </g>

        <DateStamp line1="FEBRUARY 1980" line2="TENA BAR • COLUMBIA RIVER" />
        <BigText y={248} text="$5,800 FOUND IN THE MUD" size={38} color={GOLD} opacity={interpolate(frame, [1835, 1860], [0, 1], clamp)} />
        <BigText y={302} text="THE REST WAS NEVER FOUND." size={36} color={RED} opacity={restNeverIn} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (71.7 - 80.7s | frames 2132 - 2438): ARCHIVE NOTES CARD SEGMENT
// Case-file folder, stamps FBI CLOSED 2016 / ONLY UNSOLVED AIR PIRACY CASE.
// Camera: Right-to-left drift (+42 -> -42), downward tilt (-12 -> +14), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene7Archive = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 2132, 2146, 2426, 2438);
  const cam = makeCam(frame, 2132, 2438, 42, -42, -12, 14, 0.08, -0.01);

  const folderIn = interpolate(frame, [2138, 2166], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2188, 2212], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2188, 2216], [1.48, 1], clamp);

  const stamp2In = interpolate(frame, [2278, 2306], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2278, 2310], [1.22, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={42} storm={0.2} />

        {/* Mid layer (0.45x): Tall archive room filing cabinets & warm banker-lamp cone */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="#070e1b" opacity={0.78} />
          {/* Tall window blinds revealing moonlit sky */}
          <g transform="translate(520,165)">
            <rect x={-110} y={-80} width={220} height={290} fill="#0c1b33" stroke="#2c4363" strokeWidth={4} />
            {Array.from({length: 11}).map((_, i) => (
              <line key={i} x1={-106} y1={-60 + i * 24} x2={106} y2={-60 + i * 24} stroke="#1a2c47" strokeWidth={5} />
            ))}
          </g>
          {/* Background steel filing cabinets */}
          {[-190, -20, 150, 560, 730].map((cx, idx) => (
            <g key={idx} transform={`translate(${cx},310)`}>
              <rect x={0} y={0} width={145} height={740} fill="#0b1526" stroke="#1e324f" strokeWidth={3} />
              {[0, 1, 2, 3].map((d) => (
                <g key={d} transform={`translate(14,${24 + d * 172})`}>
                  <rect width={117} height={152} rx={3} fill="#0f1c32" stroke="#253b5c" strokeWidth={2} />
                  <rect x={36} y={24} width={45} height={20} rx={2} fill="#1f314d" />
                  <rect x={42} y={76} width={33} height={9} rx={4} fill="#5c7696" />
                </g>
              ))}
            </g>
          ))}
          {/* Warm overhead desk lamp glow */}
          <circle cx={360} cy={560} r={340} fill="url(#nfLampPool)" />
        </ParallaxLayer>

        {/* Main layer (1.0x): Archive case-file folder + FBI stamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Archive desk surface */}
          <path d="M-320,860 L1040,860 L1040,1360 L-320,1360 Z" fill="#09101c" stroke="#253854" strokeWidth={3} />

          {/* Manila Case-File Folder */}
          <g transform={`translate(360,${615 + floatY}) rotate(-1.2)`} opacity={folderIn}>
            {/* Shadow */}
            <rect x={-292} y={-236} width={604} height={512} rx={12} fill="#02050b" opacity={0.76} />
            {/* Back folder tab */}
            <path
              d="M-300,-244 L-300,-284 Q-300,-296 -288,-296 L-44,-296 Q-28,-296 -18,-282 L4,-244 L300,-244 L300,264 L-300,264 Z"
              fill="#c9b896"
              stroke="#78694e"
              strokeWidth={3}
            />
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={22} fill="#1b2433" letterSpacing={2}>
              FILE # NORJAK • 1971
            </text>

            {/* Cream dossier sheet clipped inside folder */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            {/* Folder header */}
            <rect x={-274} y={-220} width={548} height={58} fill="#141e30" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={GOLD} letterSpacing={4}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Case metadata lines */}
            <g fontFamily={MONO} fontWeight={700} fontSize={22} fill="#1f2a3b">
              <text x={-246} y={-124}>SUBJECT:    DAN / D. B. COOPER</text>
              <text x={-246} y={-84}>INCIDENT:   NORTHWEST FLIGHT 305</text>
              <text x={-246} y={-44}>DATE:       NOVEMBER 24, 1971</text>
              <text x={-246} y={-4}>SUSPECTS:   800+ INVESTIGATED</text>
              <text x={-246} y={36}>VERDICT:    ZERO IDENTIFIED</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: FBI CLOSED 2016 */}
            <g transform={`translate(0,112) rotate(-6) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-216} y={-38} width={432} height={74} rx={8} fill={CREAM} fillOpacity={0.7} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
                FBI CLOSED 2016
              </text>
            </g>

            {/* Stamp 2: ONLY UNSOLVED AIR PIRACY CASE */}
            <g transform={`translate(0,210) rotate(1.5) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-258} y={-46} width={516} height={92} rx={8} fill="#101a2c" stroke={GOLD} strokeWidth={4} />
              <text y={-4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={GOLD} letterSpacing={2}>
                ONLY UNSOLVED AIR PIRACY CASE
              </text>
              <text y={28} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} fill={CREAM} letterSpacing={2}>
                IN COMMERCIAL AVIATION HISTORY
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.16} fogY={820} />

        <DateStamp line1="ARCHIVE NOTES" line2="FBI CASE FILE — NORJAK" />
        <BigText y={232} text="45 YEARS OF INVESTIGATION" size={34} color={CREAM} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 8 (81.5 - 88.5s | frames 2422 - 2655): END CARD
// Question DID COOPER SURVIVE THE JUMP? + CTA SUBSCRIBE TO OPEN THE NEXT DRAWER
// with a Thirteenth Drawer motif.
// Camera: Gentle left-to-right drift (-28 -> +28), upward rise (+18 -> -18), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene8EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2422, 2436], [0, 1], clamp);
  const cam = makeCam(frame, 2422, 2655, -28, 28, 18, -18, 0.07, -0.02);

  const qIn = interpolate(frame, [2438, 2464], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2492, 2568], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2505, 2534], [0, 1], clamp);
  const planeX = interpolate(frame, [2422, 2655], [460, 760], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={165} moonR={52} storm={0.24} />
        <MidMountainLayer cam={cam} horizonY={895} variant={1} />

        {/* Distant 727 silhouette vanishing into the night */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <Boeing727 x={planeX} y={405} s={0.46} rot={-6} airstair={0} />
        </ParallaxLayer>

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g transform="translate(360,645)">
            {/* Cabinet outer wooden housing */}
            <rect x={-236} y={-146} width={472} height={292} rx={10} fill="#0c1424" stroke="#3c5475" strokeWidth={4} />
            <rect x={-216} y={-126} width={432} height={252} rx={4} fill="#050912" />

            {/* Warm golden mystery light rising out of the opening drawer */}
            <polygon
              points={`-200,${-28 + drawerSlide * 22} 200,${-28 + drawerSlide * 22} 270,-230 -270,-230`}
              fill="url(#nfDrawerGlow)"
              opacity={0.25 + 0.75 * drawerSlide}
            />

            {/* Manila case file peeking out inside the drawer */}
            <g transform={`translate(0,${-42 - drawerSlide * 26})`}>
              <path d="M-158,34 L-158,-28 L-36,-28 L-18,-10 L158,-10 L158,34 Z" fill={CREAM} opacity={0.9} />
              <text x={-136} y={-4} fontFamily={MONO} fontWeight={900} fontSize={18} fill="#182233">
                EP. 23 — THE JUMP
              </text>
            </g>

            {/* Sliding Drawer #13 front panel */}
            <g transform={`translate(0,${drawerSlide * 46})`}>
              {/* Drawer side walls giving 2.5D depth as it slides open */}
              <polygon points="-208,-46 -188,-92 188,-92 208,-46" fill="#162238" stroke="#476285" strokeWidth={2.5} />
              {/* Drawer front face */}
              <rect x={-212} y={-46} width={424} height={154} rx={6} fill="#141e30" stroke={GOLD} strokeWidth={3.5} />
              <rect x={-196} y={-32} width={392} height={126} rx={4} fill="#0e1726" stroke="#354d6e" strokeWidth={2} />

              {/* Brass label holder */}
              <rect x={-94} y={-16} width={188} height={42} rx={4} fill="#1f2c42" stroke={GOLD} strokeWidth={2.5} />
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

        <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.22} fogY={805} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 23 — THE JUMP" />

        {/* Big Question */}
        <g opacity={qIn}>
          <BigText y={266} text="DID COOPER SURVIVE" size={44} color={CREAM} />
          <BigText y={334} text="THE JUMP?" size={66} color={GOLD} />
        </g>

        {/* CTA Banner */}
        <g transform="translate(360,910)" opacity={ctaIn}>
          <rect x={-286} y={-52} width={572} height={106} rx={12} fill="#0c1526" fillOpacity={0.92} stroke={RED} strokeWidth={4} />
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

// Word-by-word captions at bottom (current/spoken words highlighted gold, like reference)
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
          const tight = next.startsWith(',') || next.startsWith('-');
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

export const ZelvaCooper = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-cooper.mp3')} />
      {frame < 216 && <Scene1Hook />}
      {frame >= 196 && frame < 760 && <Scene2Airport />}
      {frame >= 742 && frame < 1154 && <Scene3Cabin />}
      {frame >= 1136 && frame < 1492 && <Scene4Seattle />}
      {frame >= 1474 && frame < 1800 && <Scene5Jump />}
      {frame >= 1782 && frame < 2150 && <Scene6River />}
      {frame >= 2132 && frame < 2440 && <Scene7Archive />}
      {frame >= 2422 && <Scene8EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
