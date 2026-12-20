import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_kaspar';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep25 THE DARK CELL — Kaspar Hauser (86.0s, 2580 frames @30fps)
// Night File 2.5D parallax edition: dark blue night palette, cream/gold/red accents,
// monospace date stamps, deep layered parallax in every beat (0.15/0.45/1.0/1.72/1.95),
// clean two-arm/two-leg silhouettes, zero flicker, overlapping crossfades (never a black frame).
// Beats:
//   1 Hook (0.0-9.1s):             0 - 272
//   2 Arrival (8.5-32.4s):       256 - 972
//   3 Dark Cell Claim (31.9-48.7s): 956 - 1462
//   4 Baden Theory (48.2-59.7s): 1446 - 1792
//   5 DNA + Death (59.2-74.7s):  1776 - 2242
//   6 Archive Notes (74.2-81.6s): 2226 - 2448
//   7 End Card (81.1-86.0s):     2432 - 2580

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
      <linearGradient id="nfStoneWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0a1220" />
        <stop offset="52%" stopColor="#111d30" />
        <stop offset="100%" stopColor="#070c16" />
      </linearGradient>
      <linearGradient id="nfCobbleGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0d192c" />
        <stop offset="48%" stopColor="#09111f" />
        <stop offset="100%" stopColor="#03060d" />
      </linearGradient>
      <linearGradient id="nfCellBeam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff1c4" stopOpacity="0.92" />
        <stop offset="35%" stopColor="#ffd77a" stopOpacity="0.48" />
        <stop offset="82%" stopColor="#b8cde6" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#8fb2db" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfCellShaft" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#cfe3ff" stopOpacity="0.34" />
        <stop offset="55%" stopColor="#89a9cf" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#4c6b94" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfTimberDoor" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#121822" />
        <stop offset="50%" stopColor="#1b2330" />
        <stop offset="100%" stopColor="#0e131c" />
      </linearGradient>
      <linearGradient id="nfParchment" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f5ecd8" />
        <stop offset="65%" stopColor="#eadcc0" />
        <stop offset="100%" stopColor="#dbc9a7" />
      </linearGradient>
      <linearGradient id="nfGoldMetal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffe566" />
        <stop offset="52%" stopColor="#e5b324" />
        <stop offset="100%" stopColor="#9c7212" />
      </linearGradient>
      <linearGradient id="nfDnaBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#040814" />
        <stop offset="50%" stopColor="#0a162b" />
        <stop offset="100%" stopColor="#060d1c" />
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
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.38" />
        <stop offset="48%" stopColor="#ffaa3b" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfGoldHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.36" />
        <stop offset="52%" stopColor="#ffb833" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfCyanGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#5db2ff" stopOpacity="0.38" />
        <stop offset="55%" stopColor="#2866a8" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#1b4675" stopOpacity="0" />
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

// MID LAYER (0.45x): Franconian / Bavarian rolling hills & distant fortress ridge
const MidBavarianHills = ({cam, horizonY = 890, variant = 0}) => {
  const shift = variant * 44;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      <g transform={`translate(${shift},0)`}>
        <path
          d={`M-320,${horizonY + 140} L-320,${horizonY - 25} Q-140,${horizonY - 120} 40,${horizonY - 62} Q225,${horizonY - 145} 415,${horizonY - 72} Q620,${horizonY - 150} 835,${horizonY - 68} L1060,${horizonY - 95} L1060,${horizonY + 140} Z`}
          fill="#0c192f"
          opacity={0.86}
        />
        <path
          d={`M-320,${horizonY + 290} L-320,${horizonY + 12} Q-110,${horizonY - 65} 120,${horizonY - 22} Q340,${horizonY - 82} 565,${horizonY - 30} Q790,${horizonY - 88} 1060,${horizonY - 18} L1060,${horizonY + 290} Z`}
          fill="#091325"
          stroke="#1f3554"
          strokeWidth={2}
        />
      </g>
      <rect x={-320} y={horizonY + 22} width={1380} height={580} fill="#060d1a" opacity={0.94} />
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

// Reusable winter bare-branched tree silhouette (for Nuremberg & Ansbach December 1833)
const WinterBareTree = ({x, y, s = 1, fill = '#060c18', stroke = '#1a2c47'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path
      d="M-12,0 L-8,-125 L-48,-182 L-42,-188 L-6,-142 L-2,-238 L6,-238 L8,-154 L52,-206 L58,-198 L10,-136 L14,0 Z"
      fill={fill}
      stroke={stroke}
      strokeWidth={1.6}
    />
    <path
      d="M-32,-160 L-72,-198 M-14,-192 L-56,-244 M8,-202 L48,-256 M28,-172 L78,-212 M-2,-234 L-22,-282 M4,-234 L26,-276"
      fill="none"
      stroke={stroke}
      strokeWidth={4}
      strokeLinecap="round"
    />
  </g>
);

// FOREGROUND LAYER (1.72x blurred framing + 1.95x drifting fog in front of subject)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'nuremberg',
  fogOpacity = 0.22,
  fogY = 780,
  dustOpacity = 0,
}) => {
  const fogX1 = -340 + ((frame * 1.28) % 1560);
  const fogX2 = -340 + ((frame * 0.88 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 1.04 + 420) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.9}>
          {mode === 'cellDoor' && (
            <g>
              {/* Massive dungeon stone archway framing left, right, and top */}
              <path
                d="M-320,-160 L1040,-160 L1040,1480 L815,1480 L815,310 Q815,120 630,68 L90,68 Q-95,120 -95,310 L-95,1480 L-320,1480 Z"
                fill="#02050b"
              />
              {/* Left & right heavy iron hanging chain links */}
              <path
                d="M-24,-100 L-24,295 M-34,60 L-14,60 M-34,125 L-14,125 M-34,190 L-14,190 M-34,255 L-14,255"
                stroke="#060c17"
                strokeWidth={12}
                strokeLinecap="round"
              />
              <path
                d="M744,-100 L744,240 M734,55 L754,55 M734,120 L754,120 M734,185 L754,185"
                stroke="#060c17"
                strokeWidth={12}
                strokeLinecap="round"
              />
              <rect x={-320} y={1185} width={1360} height={320} fill="#02050b" />
            </g>
          )}
          {mode === 'nuremberg' && (
            <g>
              {/* Foreground medieval overhanging eaves & timber posts */}
              <path d="M-320,-140 L-18,-140 L-18,1480 L-320,1480 Z" fill="#02050b" />
              <path d="M-40,-140 L155,-140 L48,145 L-40,185 Z" fill="#02050b" />
              <path d="M738,-140 L1040,-140 L1040,1480 L738,1480 Z" fill="#02050b" />
              <path d="M565,-140 L760,-140 L760,185 L672,145 Z" fill="#02050b" />
              {/* Lower cobblestone wall shadows */}
              <path d="M-320,1480 L-320,1040 L135,1125 L195,1480 Z" fill="#02050b" />
              <path d="M1040,1480 L1040,1030 L585,1120 L525,1480 Z" fill="#02050b" />
            </g>
          )}
          {mode === 'cellInterior' && (
            <g>
              {/* Cramped dark cell timber ceiling beam & stone corners */}
              <rect x={-320} y={-140} width={1360} height={210} fill="#02050b" />
              <path d="M-320,-100 L-58,-100 L-22,1480 L-320,1480 Z" fill="#02050b" />
              <path d="M778,-100 L1040,-100 L1040,1480 L742,1480 Z" fill="#02050b" />
              <path d="M-320,1480 L-320,1110 L175,1165 L235,1480 Z" fill="#02050b" />
              <path d="M1040,1480 L1040,1100 L545,1165 L485,1480 Z" fill="#02050b" />
            </g>
          )}
          {mode === 'palace' && (
            <g>
              {/* Wrought-iron palace garden gates & tall cypress silhouettes */}
              <PineTree x={-85} y={1360} h={520} w={175} fill="#02050b" />
              <PineTree x={805} y={1360} h={530} w={180} fill="#02050b" />
              {[-60, -18, 24, 696, 738, 780].map((px, i) => (
                <g key={i}>
                  <rect x={px} y={840} width={11} height={520} fill="#02050b" />
                  <polygon points={`${px + 5.5},808 ${px - 3},844 ${px + 14},844`} fill="#02050b" />
                </g>
              ))}
              <rect x={-320} y={1175} width={1360} height={320} fill="#02050b" />
            </g>
          )}
          {mode === 'dnaLab' && (
            <g>
              <rect x={-320} y={-140} width={245} height={1620} fill="#02050b" opacity={0.82} />
              <rect x={795} y={-140} width={245} height={1620} fill="#02050b" opacity={0.82} />
              <path d="M-320,1480 L-320,1085 L185,1145 L245,1480 Z" fill="#02050b" />
              <path d="M1040,1480 L1040,1085 L535,1145 L475,1480 Z" fill="#02050b" />
            </g>
          )}
          {mode === 'ansbach' && (
            <g>
              <WinterBareTree x={-40} y={1340} s={2.15} fill="#02050b" stroke="#040812" />
              <WinterBareTree x={760} y={1350} s={2.25} fill="#02050b" stroke="#040812" />
              <path d="M-320,1480 L-320,1035 L155,1120 L215,1480 Z" fill="#02050b" />
              <path d="M1040,1480 L1040,1035 L565,1120 L505,1480 Z" fill="#02050b" />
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
          {mode === 'hills' && (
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
        </g>

        {/* Slow floating dust / winter mist motes (no rapid flicker) */}
        {dustOpacity > 0.01 && (
          <g fill={CREAM} opacity={dustOpacity}>
            {Array.from({length: 28}).map((_, i) => {
              const mx = -140 + ((i * 89 + frame * (0.45 + (i % 3) * 0.2)) % 1020);
              const my = 120 + ((i * 137 + Math.sin(frame * 0.03 + i) * 24) % 940);
              const mr = 1.4 + (i % 3) * 0.85;
              return <circle key={i} cx={mx} cy={my} r={mr} opacity={0.35 + (i % 4) * 0.14} />;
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

// ============================================================================
// BESPOKE 19TH-CENTURY SILHOUETTE & ARCHITECTURE COMPONENTS
// Every human figure has exact two arms and two legs.
// ============================================================================

// Clean anatomically correct 16-year-old Kaspar Hauser silhouette (2 arms, 2 legs)
const BoyFigure = ({
  x = 360,
  y = 880,
  s = 1,
  rot = 0,
  flip = false,
  subject = true,
  stride = 0,
  armL = 12,
  armR = -12,
  letters = false,
  seated = false,
  opacity = 1,
}) => {
  const fill = '#070d18';
  const stroke = subject ? 'rgba(243,234,216,0.72)' : 'rgba(143,174,209,0.52)';
  const aL = letters ? -26 : armL;
  const aR = letters ? 30 : armR;

  return (
    <g
      transform={`translate(${x},${y}) rotate(${rot}) scale(${flip ? -s : s},${s})`}
      opacity={opacity}
    >
      {/* Two distinct legs with 1828 worn boots */}
      {seated ? (
        <g>
          {/* Seated back leg (thigh + calf + boot) */}
          <path
            d="M-12,-66 L26,-66 Q38,-66 38,-50 L44,-4 L29,-4 L24,-48 L-12,-48 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={2.3}
          />
          <ellipse cx={42} cy={-2} rx={14} ry={6} fill="#04070e" stroke={stroke} strokeWidth={1.8} />
          {/* Seated front leg (thigh + calf + boot) */}
          <path
            d="M-2,-60 L40,-60 Q54,-60 54,-44 L58,-2 L43,-2 L39,-44 L-2,-44 Z"
            fill="#0b1322"
            stroke={stroke}
            strokeWidth={2.3}
          />
          <ellipse cx={57} cy={0} rx={14} ry={6} fill="#04070e" stroke={stroke} strokeWidth={1.8} />
        </g>
      ) : (
        <g>
          {/* Left leg + boot */}
          <g transform={`translate(-10,-80) rotate(${stride})`}>
            <rect x={-8} y={0} width={16} height={76} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
            <ellipse cx={3} cy={78} rx={13} ry={5.8} fill="#04070e" stroke={stroke} strokeWidth={1.8} />
          </g>
          {/* Right leg + boot */}
          <g transform={`translate(10,-80) rotate(${-stride})`}>
            <rect x={-8} y={0} width={16} height={76} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
            <ellipse cx={3} cy={78} rx={13} ry={5.8} fill="#04070e" stroke={stroke} strokeWidth={1.8} />
          </g>
        </g>
      )}

      {/* Left arm (back) */}
      <g transform={`translate(-21,-136) rotate(${aL})`}>
        <rect x={-6.5} y={0} width={13} height={58} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={60} r={6.2} fill="#141e30" stroke={stroke} strokeWidth={1.6} />
      </g>

      {/* Youth peasant vest & loose 1828 linen shirt torso */}
      <path
        d="M-23,-144 Q0,-152 23,-144 L26,-70 L-26,-70 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={2.4}
      />
      {/* Open peasant shirt collar accent */}
      <polygon points="-8,-146 8,-146 0,-128" fill={CREAM} opacity={0.78} />
      {/* Satchel strap across chest */}
      <line x1={-19} y1={-142} x2={22} y2={-78} stroke="#6b5d4d" strokeWidth={3.2} opacity={0.72} />

      {/* Right arm (front) */}
      <g transform={`translate(21,-136) rotate(${aR})`}>
        <rect x={-6.5} y={0} width={13} height={58} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={60} r={6.2} fill="#141e30" stroke={stroke} strokeWidth={1.6} />
      </g>

      {/* Two folded letters clutched to chest if letters=true */}
      {letters && (
        <g transform="translate(8,-94) rotate(-8)">
          <rect x={-18} y={-14} width={32} height={22} rx={2} fill={CREAM} stroke="#8c7d66" strokeWidth={1.8} />
          <rect x={-10} y={-8} width={32} height={22} rx={2} fill="#f7efdc" stroke="#8c7d66" strokeWidth={1.8} />
          <circle cx={6} cy={3} r={3.5} fill={RED} />
        </g>
      )}

      {/* Neck & teenage head silhouette with tousled 1828 hair */}
      <rect x={-5.5} y={-158} width={11} height={14} fill={fill} />
      <circle cx={0} cy={-174} r={20} fill={fill} stroke={stroke} strokeWidth={2.4} />
      {/* Tousled hair crown silhouette */}
      <path
        d="M-21,-176 Q-22,-198 -6,-200 Q4,-204 16,-195 Q24,-186 20,-170 Q12,-182 -2,-183 Q-14,-184 -21,-176 Z"
        fill="#050912"
        stroke={stroke}
        strokeWidth={1.6}
      />
    </g>
  );
};

// Clean 19th-century Bavarian townsman / officer / shadowy figure (exact 2 arms, 2 legs)
const TownsmanFigure = ({
  x = 520,
  y = 880,
  s = 1,
  flip = false,
  stride = 0,
  armL = 10,
  armR = -10,
  hat = true,
  lantern = false,
  opacity = 1,
}) => {
  const fill = '#070d18';
  const stroke = 'rgba(143,174,209,0.52)';
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
      {/* Left leg + boot */}
      <g transform={`translate(-11,-84) rotate(${stride})`}>
        <rect x={-8.5} y={0} width={17} height={80} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <ellipse cx={3} cy={82} rx={13.5} ry={5.8} fill="#04070e" stroke={stroke} strokeWidth={1.8} />
      </g>
      {/* Right leg + boot */}
      <g transform={`translate(11,-84) rotate(${-stride})`}>
        <rect x={-8.5} y={0} width={17} height={80} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <ellipse cx={3} cy={82} rx={13.5} ry={5.8} fill="#04070e" stroke={stroke} strokeWidth={1.8} />
      </g>

      {/* Left arm */}
      <g transform={`translate(-24,-146) rotate(${armL})`}>
        <rect x={-7} y={0} width={14} height={62} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={64} r={6.5} fill="#141e30" stroke={stroke} strokeWidth={1.6} />
      </g>

      {/* 1828 Bavarian frock coat torso */}
      <path
        d="M-26,-154 Q0,-163 26,-154 L34,-66 L-34,-66 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={2.4}
      />

      {/* Right arm + optional handheld lantern */}
      <g transform={`translate(24,-146) rotate(${armR})`}>
        <rect x={-7} y={0} width={14} height={62} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={64} r={6.5} fill="#141e30" stroke={stroke} strokeWidth={1.6} />
        {lantern && (
          <g transform="translate(0,72)">
            <circle cx={0} cy={14} r={46} fill="url(#nfLampPool)" />
            <rect x={-8} y={2} width={16} height={22} rx={3} fill="#ffd580" stroke="#475970" strokeWidth={2.5} />
            <path d="M-10,2 L10,2 L5,-6 L-5,-6 Z" fill="#1b2a40" />
          </g>
        )}
      </g>

      {/* Neck & head + optional 1828 top hat */}
      <rect x={-6} y={-168} width={12} height={14} fill={fill} />
      <circle cx={0} cy={-185} r={20} fill={fill} stroke={stroke} strokeWidth={2.4} />
      {hat && (
        <g>
          <rect x={-26} y={-200} width={52} height={6} rx={2.5} fill="#09111f" stroke={stroke} strokeWidth={1.8} />
          <path d="M-17,-200 L-14,-226 L14,-226 L17,-200 Z" fill="#0b1526" stroke={stroke} strokeWidth={1.8} />
        </g>
      )}
    </g>
  );
};

// Medieval Nuremberg Gothic Church Tower (St. Lorenz / St. Sebald silhouette)
const NurembergChurchTower = ({x = 460, y = 780, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {/* Main masonry tower shaft */}
    <rect x={-62} y={-345} width={124} height={345} fill="#0b1629" stroke="#2c4566" strokeWidth={2.5} />
    {/* Corner buttresses */}
    <rect x={-72} y={-290} width={14} height={290} fill="#081120" stroke="#233a57" strokeWidth={2} />
    <rect x={58} y={-290} width={14} height={290} fill="#081120" stroke="#233a57" strokeWidth={2} />
    {/* Upper belfry gallery */}
    <rect x={-68} y={-362} width={136} height={20} fill="#112038" stroke="#3c5a80" strokeWidth={2} />
    {/* Tall pointed Gothic spire + side pinnacles */}
    <polygon points="0,-590 -54,-362 54,-362" fill="#0a1426" stroke="#45658a" strokeWidth={2.5} />
    <polygon points="-58,-442 -70,-362 -46,-362" fill="#0d1a30" stroke="#365173" strokeWidth={2} />
    <polygon points="58,-442 46,-362 70,-362" fill="#0d1a30" stroke="#365173" strokeWidth={2} />
    {/* Finial cross */}
    <line x1={0} y1={-618} x2={0} y2={-585} stroke="#7c9bbd" strokeWidth={3} />
    <line x1={-10} y1={-606} x2={10} y2={-606} stroke="#7c9bbd" strokeWidth={3} />
    {/* Lancet arched Gothic belfry windows */}
    {[-30, 0, 30].map((wx, idx) => (
      <path
        key={idx}
        d={`M${wx - 9},-276 L${wx - 9},-318 Q${wx},-336 ${wx + 9},-318 L${wx + 9},-276 Z`}
        fill="#050a14"
        stroke="#365173"
        strokeWidth={2}
      />
    ))}
    {/* Illuminated tower clock dial */}
    <circle cx={0} cy={-215} r={28} fill="#132238" stroke={GOLD} strokeWidth={3} />
    <circle cx={0} cy={-215} r={22} fill="#ffd88a" opacity={0.34} />
    <line x1={0} y1={-215} x2={0} y2={-232} stroke={GOLD} strokeWidth={2.6} strokeLinecap="round" />
    <line x1={0} y1={-215} x2={13} y2={-210} stroke={GOLD} strokeWidth={2.2} strokeLinecap="round" />
    {/* Lower nave arched portal */}
    <path d="M-26,0 L-26,-88 Q0,-124 26,-88 L26,0 Z" fill="#050a14" stroke="#2c4566" strokeWidth={2.5} />
  </g>
);

// Detailed Nuremberg Half-Timbered (Fachwerk) House
const HalfTimberHouse = ({x, y, w = 180, h = 360, flip = false, lit = true}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -1 : 1},1)`}>
    {/* Ground stone story */}
    <rect x={0} y={-h * 0.36} width={w} height={h * 0.36} fill="#0b1526" stroke="#29405e" strokeWidth={2.5} />
    {/* Arched timber doorway */}
    <path
      d={`M${w * 0.16},0 L${w * 0.16},${-h * 0.24} Q${w * 0.32},${-h * 0.32} ${w * 0.48},${-h * 0.24} L${w * 0.48},0 Z`}
      fill="#050912"
      stroke="#364f70"
      strokeWidth={2.5}
    />
    {/* Cantilevered upper half-timbered stories */}
    <rect x={-10} y={-h * 0.72} width={w + 20} height={h * 0.36} fill="#101d33" stroke="#364f70" strokeWidth={2.5} />
    <rect x={-18} y={-h} width={w + 36} height={h * 0.28} fill="#13223b" stroke="#3d597d" strokeWidth={2.5} />

    {/* Fachwerk timber framing beams & X-braces */}
    <g stroke="#29405e" strokeWidth={4}>
      <line x1={-10} y1={-h * 0.54} x2={w + 10} y2={-h * 0.54} />
      <line x1={w * 0.33} y1={-h} x2={w * 0.33} y2={-h * 0.36} />
      <line x1={w * 0.67} y1={-h} x2={w * 0.67} y2={-h * 0.36} />
      <line x1={-10} y1={-h * 0.72} x2={w * 0.33} y2={-h * 0.54} />
      <line x1={w * 0.33} y1={-h * 0.72} x2={-10} y2={-h * 0.54} />
      <line x1={w * 0.67} y1={-h * 0.72} x2={w + 10} y2={-h * 0.54} />
      <line x1={w + 10} y1={-h * 0.72} x2={w * 0.67} y2={-h * 0.54} />
    </g>

    {/* Steep Nuremberg pitched gable roof */}
    <polygon
      points={`${-26},${-h} ${w * 0.5},${-h - w * 0.68} ${w + 26},${-h}`}
      fill="#0a1324"
      stroke="#45658a"
      strokeWidth={2.8}
    />
    {/* Attic gable timber & dormer window */}
    <line x1={w * 0.5} y1={-h - w * 0.65} x2={w * 0.5} y2={-h} stroke="#2a405e" strokeWidth={3.5} />
    <rect
      x={w * 0.38}
      y={-h - w * 0.32}
      width={w * 0.24}
      height={w * 0.22}
      fill={lit ? '#ffcf73' : '#08101e'}
      fillOpacity={lit ? 0.52 : 1}
      stroke="#476487"
      strokeWidth={2.2}
    />

    {/* Mullioned windows on upper stories */}
    {[0.12, 0.52].map((rx, idx) => (
      <g key={idx}>
        <rect
          x={w * rx}
          y={-h * 0.66}
          width={w * 0.28}
          height={h * 0.14}
          fill={lit && idx === 0 ? '#ffd580' : '#091221'}
          fillOpacity={lit && idx === 0 ? 0.44 : 0.9}
          stroke="#476487"
          strokeWidth={2.4}
        />
        <line x1={w * (rx + 0.14)} y1={-h * 0.66} x2={w * (rx + 0.14)} y2={-h * 0.52} stroke="#2c4363" strokeWidth={2} />
        <rect
          x={w * rx}
          y={-h * 0.92}
          width={w * 0.28}
          height={h * 0.14}
          fill={lit && idx === 1 ? '#ffd580' : '#091221'}
          fillOpacity={lit && idx === 1 ? 0.38 : 0.9}
          stroke="#476487"
          strokeWidth={2.4}
        />
      </g>
    ))}
  </g>
);

// Wrought-iron 1828 Bavarian Street Lantern (steady warm amber glow, zero flicker)
const StreetLantern = ({x, y, s = 1, post = true}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {post && (
      <g>
        <rect x={-5} y={-215} width={10} height={215} fill="#0c1524" stroke="#3b5373" strokeWidth={2} />
        <rect x={-14} y={-14} width={28} height={14} rx={3} fill="#111d30" stroke="#456185" strokeWidth={2} />
        <path d="M-12,-175 Q0,-195 12,-175" fill="none" stroke="#456185" strokeWidth={2.5} />
      </g>
    )}
    <g transform={post ? 'translate(0,-232)' : 'translate(0,0)'}>
      <circle cx={0} cy={0} r={125} fill="url(#nfLampPool)" />
      <polygon points="-16,-22 16,-22 11,16 -11,16" fill="#ffda85" fillOpacity={0.86} stroke="#364f70" strokeWidth={2.6} />
      <line x1={0} y1={-22} x2={0} y2={16} stroke="#364f70" strokeWidth={2} />
      <path d="M-20,-22 L20,-22 L6,-36 L-6,-36 Z" fill="#132136" stroke="#577596" strokeWidth={2} />
      <circle cx={0} cy={-39} r={3.5} fill={GOLD} />
      <rect x={-10} y={16} width={20} height={6} fill="#132136" stroke="#577596" strokeWidth={1.8} />
    </g>
  </g>
);

// Carved Wooden Toy Horse (Bavarian folk toy from Kaspar's cell claim)
const WoodenToyHorse = ({x, y, s = 1, flip = false, cream = true, opacity = 1}) => {
  const bodyFill = cream ? '#dfd2b8' : '#7a5233';
  const bodyStroke = cream ? '#8f8066' : '#3d2616';
  const maneFill = cream ? '#8f7d63' : '#2e1c10';
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
      {/* Wheeled wooden plinth base */}
      <rect x={-52} y={-10} width={104} height={12} rx={3} fill="#4d3421" stroke="#291a0f" strokeWidth={2} />
      <circle cx={-36} cy={4} r={9} fill="#2e1e12" stroke={GOLD} strokeWidth={2} />
      <circle cx={36} cy={4} r={9} fill="#2e1e12" stroke={GOLD} strokeWidth={2} />
      {/* Four carved wooden legs */}
      <rect x={-36} y={-46} width={10} height={38} rx={3} fill={bodyFill} stroke={bodyStroke} strokeWidth={2} />
      <rect x={-22} y={-46} width={10} height={38} rx={3} fill={bodyFill} stroke={bodyStroke} strokeWidth={2} />
      <rect x={16} y={-46} width={10} height={38} rx={3} fill={bodyFill} stroke={bodyStroke} strokeWidth={2} />
      <rect x={30} y={-46} width={10} height={38} rx={3} fill={bodyFill} stroke={bodyStroke} strokeWidth={2} />
      {/* Carved tail */}
      <path d="M-40,-68 Q-58,-62 -56,-38" fill="none" stroke={maneFill} strokeWidth={7} strokeLinecap="round" />
      {/* Barrel torso */}
      <rect x={-42} y={-76} width={84} height={36} rx={15} fill={bodyFill} stroke={bodyStroke} strokeWidth={2.5} />
      {/* Painted crimson saddle cloth */}
      <path d="M-18,-76 L16,-76 L12,-50 L-14,-50 Z" fill={RED} opacity={0.82} stroke="#5c0e16" strokeWidth={1.8} />
      {/* Arched neck & horse head */}
      <path
        d="M22,-72 L38,-110 L62,-102 L58,-86 L36,-86 L34,-54 Z"
        fill={bodyFill}
        stroke={bodyStroke}
        strokeWidth={2.5}
      />
      {/* Carved wooden ear & painted eye */}
      <polygon points="38,-110 42,-124 48,-108" fill={bodyFill} stroke={bodyStroke} strokeWidth={1.8} />
      <circle cx={46} cy={-100} r={2.4} fill="#181c24" />
      {/* Mane ridge */}
      <path d="M22,-76 L34,-108" stroke={maneFill} strokeWidth={6} strokeLinecap="round" />
      {/* Red folk ribbon around neck */}
      <line x1={26} y1={-84} x2={42} y2={-78} stroke={RED} strokeWidth={4.5} />
    </g>
  );
};

// Grand Baroque Baden Palace (Karlsruhe Schloss inspired silhouette)
const BadenPalace = ({x = 360, y = 835, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {/* Terrace wall & grand steps */}
    <rect x={-460} y={-24} width={920} height={34} fill="#0c172b" stroke="#2c4363" strokeWidth={2.5} />
    <rect x={-120} y={-14} width={240} height={24} fill="#12213b" stroke="#3d597d" strokeWidth={2} />

    {/* Left & Right symmetrical palace wings */}
    <rect x={-430} y={-148} width={285} height={126} fill="#0b1526" stroke="#2e4769" strokeWidth={2.5} />
    <rect x={145} y={-148} width={285} height={126} fill="#0b1526" stroke="#2e4769" strokeWidth={2.5} />
    {/* Mansard wing roofs */}
    <polygon points="-442,-148 -416,-184 -155,-184 -145,-148" fill="#08101f" stroke="#3c5a80" strokeWidth={2} />
    <polygon points="145,-148 155,-184 416,-184 442,-148" fill="#08101f" stroke="#3c5a80" strokeWidth={2} />

    {/* Central corps-de-logis pavilion */}
    <rect x={-152} y={-188} width={304} height={166} fill="#0e1b30" stroke="#45658a" strokeWidth={2.8} />
    {/* Classical triangular pediment */}
    <polygon points="-132,-188 0,-242 132,-188" fill="#13233d" stroke="#5d7ea6" strokeWidth={2.5} />
    <circle cx={0} cy={-206} r={11} fill={GOLD} opacity={0.45} />

    {/* Central octagonal Baroque dome tower */}
    <rect x={-44} y={-308} width={88} height={82} fill="#101e36" stroke="#4b6c94" strokeWidth={2.5} />
    <path d="M-48,-308 Q0,-388 48,-308 Z" fill="#162845" stroke="#6f92ba" strokeWidth={2.5} />
    <rect x={-14} y={-378} width={28} height={28} fill="#101e36" stroke="#6f92ba" strokeWidth={2} />
    <line x1={0} y1={-416} x2={0} y2={-378} stroke={GOLD} strokeWidth={3} />
    <circle cx={0} cy={-416} r={4.5} fill={GOLD} />

    {/* Illuminated Baroque arched palace windows across wings & center */}
    {[-395, -345, -295, -245, -195, 195, 245, 295, 345, 395].map((wx, i) => (
      <g key={i}>
        <rect x={wx - 11} y={-124} width={22} height={36} rx={10} fill="#ffd580" opacity={i % 2 === 0 ? 0.36 : 0.2} />
        <rect x={wx - 11} y={-72} width={22} height={34} rx={3} fill="#ffd580" opacity={i % 3 === 0 ? 0.3 : 0.14} />
      </g>
    ))}
    {[-96, -48, 0, 48, 96].map((wx, i) => (
      <g key={i}>
        <rect x={wx - 13} y={-152} width={26} height={46} rx={12} fill="#ffdc8a" opacity={0.45} />
        <rect x={wx - 13} y={-88} width={26} height={44} rx={4} fill="#ffdc8a" opacity={0.34} />
      </g>
    ))}
  </g>
);

// Ornate Gold Grand Ducal Crown of Baden
const RoyalCrown = ({x = 360, y = 370, s = 1, opacity = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
    <circle cx={0} cy={-16} r={96} fill="url(#nfGoldHalo)" />
    {/* Crimson velvet inner cap */}
    <path d="M-56,-4 C-62,-56 62,-56 56,-4 Z" fill="#6b101b" stroke="#36080d" strokeWidth={2} />
    {/* Gold arches with pearl studs */}
    <path d="M-58,-2 C-66,-68 -16,-78 0,-74" fill="none" stroke="url(#nfGoldMetal)" strokeWidth={8} />
    <path d="M58,-2 C66,-68 16,-78 0,-74" fill="none" stroke="url(#nfGoldMetal)" strokeWidth={8} />
    <path d="M0,-4 L0,-74" fill="none" stroke="url(#nfGoldMetal)" strokeWidth={7} />
    {/* Gold pearl dots along arches */}
    {[-52, -38, -20, 20, 38, 52].map((px, i) => (
      <circle key={i} cx={px} cy={-38 - (1 - Math.abs(px) / 62) * 32} r={3.5} fill={CREAM} />
    ))}
    {/* Base gold circlet band */}
    <rect x={-64} y={-10} width={128} height={24} rx={5} fill="url(#nfGoldMetal)" stroke="#6e4f0a" strokeWidth={2.5} />
    {/* Circlet jewels */}
    {[-42, -14, 14, 42].map((jx, i) => (
      <rect
        key={i}
        x={jx - 5}
        y={-3}
        width={10}
        height={10}
        rx={2}
        fill={i % 2 === 0 ? RED : '#4da6ff'}
        stroke={CREAM}
        strokeWidth={1.2}
      />
    ))}
    {/* Top orb & cross finial */}
    <circle cx={0} cy={-82} r={10} fill="url(#nfGoldMetal)" stroke="#6e4f0a" strokeWidth={2} />
    <line x1={0} y1={-110} x2={0} y2={-90} stroke={GOLD} strokeWidth={4.5} strokeLinecap="round" />
    <line x1={-9} y1={-102} x2={9} y2={-102} stroke={GOLD} strokeWidth={4.5} strokeLinecap="round" />
  </g>
);

// 19th-Century Carved Wooden Infant Cradle (for 1812 swap diagram)
const InfantCradle = ({x, y, s = 1, royal = true, flip = false}) => {
  const wood = royal ? '#6e492a' : '#2c3647';
  const trim = royal ? GOLD : '#647994';
  const blanket = royal ? '#8f1624' : '#3a4659';
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      {/* Curved rocker runners */}
      <path d="M-66,24 Q0,44 66,24" fill="none" stroke={wood} strokeWidth={8} strokeLinecap="round" />
      <line x1={-36} y1={10} x2={-42} y2={28} stroke={wood} strokeWidth={6} />
      <line x1={36} y1={10} x2={42} y2={28} stroke={wood} strokeWidth={6} />
      {/* Hood canopy */}
      <path d="M-54,-8 Q-58,-64 -10,-62 L-10,-8 Z" fill={wood} stroke={trim} strokeWidth={2.5} />
      {/* Swaddled infant silhouette tucked in blanket */}
      <circle cx={-20} cy={-16} r={12} fill={CREAM} opacity={0.85} />
      <path d="M-12,-14 Q18,-22 44,-8 L40,8 L-44,8 Z" fill={blanket} stroke={trim} strokeWidth={1.8} />
      {/* Cradle side rails & wooden slats */}
      <path d="M-56,-12 L56,-12 L48,14 L-48,14 Z" fill={wood} stroke={trim} strokeWidth={2.5} />
      {[-34, -14, 6, 26].map((sx, i) => (
        <line key={i} x1={sx} y1={-10} x2={sx} y2={12} stroke={trim} strokeWidth={2} opacity={0.65} />
      ))}
    </g>
  );
};

// Smooth 3D-projected Rotating DNA Double Helix (pure slow sin/cos, zero flicker)
const DnaHelix = ({x = 360, y = 560, frame = 0, height = 540, width = 108, rungs = 18, phaseOffset = 0, mismatch = false, opacity = 1}) => {
  const spin = frame * 0.032 + phaseOffset;
  const pts = Array.from({length: rungs}).map((_, i) => {
    const t = i / (rungs - 1);
    const py = -height / 2 + t * height;
    const angle = t * Math.PI * 3.2 + spin;
    const xA = Math.sin(angle) * width;
    const xB = -xA;
    const depthA = Math.cos(angle); // -1 back to +1 front
    return {py, xA, xB, depthA, i};
  });

  const pathA = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.xA.toFixed(1)},${p.py.toFixed(1)}`).join(' ');
  const pathB = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.xB.toFixed(1)},${p.py.toFixed(1)}`).join(' ');

  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {/* Soft forensic glow behind helix */}
      <ellipse cx={0} cy={0} rx={width * 1.65} ry={height * 0.56} fill="url(#nfCyanGlow)" />

      {/* Horizontal base-pair rungs */}
      {pts.map((p) => {
        const isMismatch = mismatch && (p.i === 5 || p.i === 9 || p.i === 13);
        const rungColor = isMismatch ? RED : p.i % 2 === 0 ? '#7bb8f5' : GOLD;
        return (
          <g key={p.i} opacity={0.45 + 0.45 * Math.abs(p.depthA)}>
            <line
              x1={p.xA}
              y1={p.py}
              x2={p.xB}
              y2={p.py}
              stroke={rungColor}
              strokeWidth={isMismatch ? 5 : 3.2}
              strokeDasharray={isMismatch ? '8 6' : undefined}
              strokeLinecap="round"
            />
            {isMismatch && (
              <g transform={`translate(0,${p.py})`}>
                <circle r={10} fill="#14090d" stroke={RED} strokeWidth={2.5} />
                <line x1={-4.5} y1={-4.5} x2={4.5} y2={4.5} stroke={RED} strokeWidth={2.4} />
                <line x1={4.5} y1={-4.5} x2={-4.5} y2={4.5} stroke={RED} strokeWidth={2.4} />
              </g>
            )}
          </g>
        );
      })}

      {/* Backbone strand A (cool blue-cream) */}
      <path d={pathA} fill="none" stroke="#8fc4ff" strokeWidth={6} strokeLinecap="round" opacity={0.9} />
      {/* Backbone strand B (warm gold) */}
      <path d={pathB} fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" opacity={0.86} />

      {/* Nucleotide phosphate spheres */}
      {pts.map((p) => (
        <g key={`n-${p.i}`}>
          <circle
            cx={p.xA}
            cy={p.py}
            r={5.5 + p.depthA * 2.2}
            fill={CREAM}
            stroke="#2a5a96"
            strokeWidth={2}
          />
          <circle
            cx={p.xB}
            cy={p.py}
            r={5.5 - p.depthA * 2.2}
            fill={GOLD}
            stroke="#6e4f0a"
            strokeWidth={2}
          />
        </g>
      ))}
    </g>
  );
};

// Shared DateStamp, BigText, Grain (verbatim locked Night File styling)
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
// BEAT 1 (0.0 - 9.1s | frames 0 - 272): HOOK
// Dark cell door cracking open with dramatic vertical slit of light,
// boy silhouette standing before the light, big title THE DARK CELL.
// Camera: Left-to-right pan (-54 -> +54), upward tilt (+14 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [258, 272], [1, 0], clamp);
  const cam = makeCam(frame, 0, 272, -54, 54, 14, -14, -0.02, 0.09);

  // Heavy oak cell door opens from a razor slit to a dramatic vertical light shaft
  const slitWidth = interpolate(frame, [0, 85, 220], [10, 46, 98], clamp);
  const beamSpread = interpolate(frame, [0, 85, 220], [54, 165, 295], clamp);
  const boyStep = interpolate(frame, [55, 240], [0, 1], clamp);
  const boyStride = Math.sin(frame * 0.08) * 6 * boyStep;
  const boyScale = 1.18 + boyStep * 0.14;
  const boyY = 935 + boyStep * 32;

  const titleIn = interpolate(frame, [16, 44], [0, 1], clamp);
  const titleScale = interpolate(frame, [16, 48], [1.14, 1], clamp);
  const subIn = interpolate(frame, [46, 74], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        {/* Far layer (0.15x): Night sky & pale moon beyond outer courtyard */}
        <FarSkyLayer cam={cam} frame={frame} moonX={360} moonY={420} moonR={96} storm={0.34} />

        {/* Mid layer (0.45x): Cold medieval cellar masonry wall & stone archway behind door */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-160} width={1360} height={1580} fill="url(#nfStoneWall)" opacity={0.92} />
          {/* Subtle stone masonry block courses */}
          <g stroke="#1c2d47" strokeWidth={2} opacity={0.55}>
            {Array.from({length: 14}).map((_, r) => (
              <g key={r}>
                <line x1={-300} y1={-40 + r * 92} x2={1020} y2={-40 + r * 92} />
                {Array.from({length: 9}).map((__, c) => (
                  <line
                    key={c}
                    x1={-240 + c * 155 + (r % 2) * 76}
                    y1={-40 + r * 92}
                    x2={-240 + c * 155 + (r % 2) * 76}
                    y2={52 + r * 92}
                  />
                ))}
              </g>
            ))}
          </g>
          {/* Outer sunlit/moonlit doorway glow shining behind the crack */}
          <rect x={230} y={370} width={260} height={540} fill="#1b3052" />
          <ellipse cx={360} cy={595} rx={210} ry={290} fill="url(#nfGoldHalo)" opacity={0.85} />
        </ParallaxLayer>

        {/* Main layer (1.0x): Heavy iron-bound oak cell door, glowing slit, volumetric light & boy silhouette */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Flagstone cellar floor */}
          <path d="M-320,892 L1040,892 L1040,1360 L-320,1360 Z" fill="#060b14" stroke="#1e314d" strokeWidth={3} />

          {/* Heavy arched stone door frame */}
          <path
            d="M174,894 L174,475 Q174,342 360,342 Q546,342 546,475 L546,894"
            fill="none"
            stroke="#2a405e"
            strokeWidth={34}
          />
          <path
            d="M192,894 L192,478 Q192,360 360,360 Q528,360 528,478 L528,894 Z"
            fill="#04070e"
          />

          {/* Bright vertical light slit through the opening door */}
          <rect
            x={360 - slitWidth * 0.5}
            y={372}
            width={slitWidth}
            height={522}
            fill="#fff4cf"
            opacity={0.94}
          />

          {/* Left heavy oak door panel (swings gently left as slit widens) */}
          <g transform={`translate(${-slitWidth * 0.5},0)`}>
            <path
              d="M192,894 L192,478 Q192,374 360,362 L360,894 Z"
              fill="url(#nfTimberDoor)"
              stroke="#354d6e"
              strokeWidth={3}
            />
            {/* Vertical oak planks */}
            <line x1={248} y1={404} x2={248} y2={892} stroke="#0a0f18" strokeWidth={3} />
            <line x1={304} y1={372} x2={304} y2={892} stroke="#0a0f18" strokeWidth={3} />
            {/* Riveted wrought-iron strap hinges */}
            <rect x={194} y={515} width={142} height={18} rx={3} fill="#0e1624" stroke="#476285" strokeWidth={2} />
            <rect x={194} y={742} width={142} height={18} rx={3} fill="#0e1624" stroke="#476285" strokeWidth={2} />
            {[212, 248, 286, 320].map((rx, idx) => (
              <g key={idx} fill="#7d97b8">
                <circle cx={rx} cy={524} r={3} />
                <circle cx={rx} cy={751} r={3} />
              </g>
            ))}
          </g>

          {/* Right heavy oak door panel (swings gently right as slit widens) */}
          <g transform={`translate(${slitWidth * 0.5},0)`}>
            <path
              d="M360,362 Q528,374 528,478 L528,894 L360,894 Z"
              fill="url(#nfTimberDoor)"
              stroke="#354d6e"
              strokeWidth={3}
            />
            <line x1={416} y1={372} x2={416} y2={892} stroke="#0a0f18" strokeWidth={3} />
            <line x1={472} y1={404} x2={472} y2={892} stroke="#0a0f18" strokeWidth={3} />
            {/* Iron straps & keyhole lock */}
            <rect x={384} y={515} width={142} height={18} rx={3} fill="#0e1624" stroke="#476285" strokeWidth={2} />
            <rect x={384} y={742} width={142} height={18} rx={3} fill="#0e1624" stroke="#476285" strokeWidth={2} />
            <rect x={372} y={625} width={22} height={46} rx={4} fill="#0b111c" stroke="#6480a3" strokeWidth={2} />
            <circle cx={383} cy={642} r={4.5} fill="#ffd580" opacity={0.8} />
          </g>

          {/* Volumetric golden-cream shaft of light spilling across the stone floor */}
          <polygon
            points={`${360 - slitWidth * 0.48},374 ${360 + slitWidth * 0.48},374 ${360 + beamSpread},1240 ${360 - beamSpread},1240`}
            fill="url(#nfCellBeam)"
            opacity={0.78}
          />
          {/* Crisp rim light puddle on flagstones */}
          <polygon
            points={`${360 - slitWidth * 0.5},894 ${360 + slitWidth * 0.5},894 ${360 + beamSpread * 0.88},1210 ${360 - beamSpread * 0.88},1210`}
            fill="#ffdf8a"
            opacity={0.18}
          />

          {/* Teenage boy silhouette (Kaspar Hauser) emerging into the slit of light */}
          <BoyFigure
            x={360}
            y={boyY}
            s={boyScale}
            stride={boyStride}
            armL={-16 - boyStep * 8}
            armR={14 + boyStep * 10}
            subject
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="cellDoor" fogOpacity={0.26} fogY={825} dustOpacity={0.62} />

        <DateStamp line1="MAY 26, 1828" line2="NUREMBERG, BAVARIA" />

        {/* Big Hero Title: THE DARK CELL */}
        <g transform={`translate(360,268) scale(${titleScale}) translate(-360,-268)`} opacity={titleIn}>
          <text
            x={360}
            y={272}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={76}
            letterSpacing={3}
            fill={GOLD}
            stroke="#04060f"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE DARK CELL
          </text>
        </g>
        <text
          x={360}
          y={324}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={22}
          letterSpacing={3}
          fill={CREAM}
          opacity={subIn}
        >
          THE MYSTERY OF KASPAR HAUSER
        </text>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (8.5 - 32.4s | frames 256 - 972): ARRIVAL IN NUREMBERG
// Half-timbered street, Gothic church tower, boy with two letters,
// framed photo card (kaspar-sim.jpg) mid-beat, DateStamp 26 MAY 1828 / NUREMBERG,
// letter cards "CAPTAIN VON WESSENIG" + "SAME HAND?", police station signature.
// Camera: Right-to-left pan (+56 -> -56), downward tilt (-12 -> +14), dolly-in (0 -> +0.085)
// ============================================================================
const Scene2Arrival = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 256, 270, 958, 972);
  const cam = makeCam(frame, 256, 972, 56, -56, -12, 14, 0, 0.085);

  // Boy stumbling slowly along cobblestone street holding two letters
  const walkX = interpolate(frame, [265, 955], [165, 425], clamp);
  const walkStride = Math.sin(frame * 0.14) * 13;
  const walkSway = Math.sin(frame * 0.07) * 2.5;
  const floatY = Math.sin(frame * 0.045) * 3;

  // Mid-beat insert 1: Framed archive photo card (kaspar-sim.jpg) f365 - f556
  const photoOp = fadeWin(frame, 365, 388, 534, 556);
  const photoZoom = 1.03 + interpolate(frame, [365, 556], [0, 0.07], clamp);
  const photoPanY = interpolate(frame, [365, 556], [-8, 10], clamp);

  // Mid-beat insert 2: Letter cards (Captain von Wessenig + Mother's note + SAME HAND? stamp) f562 - f832
  const lettersGroupOp = fadeWin(frame, 562, 584, 812, 832);
  const card2In = interpolate(frame, [646, 672], [0, 1], clamp);
  const sameHandIn = interpolate(frame, [728, 750], [0, 1], clamp);
  const sameHandScale = interpolate(frame, [728, 754], [1.46, 1], clamp);

  // Late-beat insert 3: Police station signature slate "Kaspar Hauser" f836 - f958
  const sigOp = fadeWin(frame, 836, 858, 944, 962);
  const sigReveal = interpolate(frame, [856, 916], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={575} moonY={175} moonR={46} storm={0.28} />

        {/* Mid layer (0.45x): Nuremberg Gothic church tower & medieval Kaiserburg ridge */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          {/* Distant Imperial Castle (Kaiserburg) silhouette on left-center hill */}
          <path
            d="M-240,825 L-240,695 L-170,665 L-115,665 L-115,605 L-72,605 L-72,650 L18,650 L48,618 L112,618 L138,668 L225,668 L260,720 L260,825 Z"
            fill="#0a1528"
            stroke="#243a59"
            strokeWidth={2}
          />
          {/* Iconic Gothic Nuremberg church tower */}
          <NurembergChurchTower x={495} y={818} s={1.06} />
          {/* Mid-distance Nuremberg gabled roofs */}
          <path
            d="M-320,835 L-210,735 L-110,835 L-10,722 L95,835 L205,748 L305,835 L605,835 L710,738 L820,835 L940,740 L1060,835 L1060,1180 L-320,1180 Z"
            fill="#091324"
            stroke="#1f3452"
            strokeWidth={2}
          />
        </ParallaxLayer>

        {/* Main-Back layer (0.84x): Half-timbered street buildings framing perspective alley */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <HalfTimberHouse x={-160} y={895} w={230} h={430} lit />
          <HalfTimberHouse x={58} y={885} w={175} h={355} lit={false} />
          <HalfTimberHouse x={535} y={888} w={195} h={375} flip lit />
          <HalfTimberHouse x={712} y={895} w={230} h={445} flip lit />
          {/* Street lanterns casting warm steady amber pools */}
          <StreetLantern x={198} y={892} s={0.92} />
          <StreetLantern x={542} y={896} s={0.9} />
        </ParallaxLayer>

        {/* Main layer (1.0x): Wet cobblestone Unschlittplatz street, fountain, boy with two letters */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Cobblestone street perspective deck */}
          <path d="M-320,872 L1040,872 L1040,1360 L-320,1360 Z" fill="url(#nfCobbleGrad)" />
          <line x1={-320} y1={874} x2={1040} y2={874} stroke="#2a4263" strokeWidth={3} />

          {/* Perspective cobblestone rows & wet amber lantern reflections */}
          <g stroke="#1a2c47" strokeWidth={2} opacity={0.62}>
            {[904, 940, 984, 1034, 1094].map((cy, idx) => (
              <line key={idx} x1={-300} y1={cy} x2={1020} y2={cy} />
            ))}
          </g>
          {[
            {rx: 198, ry: 924, w: 46},
            {rx: 205, ry: 966, w: 62},
            {rx: 540, ry: 928, w: 48},
            {rx: 534, ry: 970, w: 66},
          ].map((gl, idx) => (
            <ellipse key={idx} cx={gl.rx} cy={gl.ry} rx={gl.w} ry={5} fill="#ffcf73" opacity={0.22} />
          ))}

          {/* Stone town fountain / well on right edge */}
          <g transform="translate(612,892)">
            <rect x={-52} y={-44} width={104} height={44} rx={4} fill="#111e33" stroke="#364f70" strokeWidth={2.5} />
            <rect x={-58} y={-50} width={116} height={10} rx={3} fill="#1a2b47" stroke="#476487" strokeWidth={2} />
            <rect x={-9} y={-118} width={18} height={72} fill="#14233b" stroke="#3c5a80" strokeWidth={2} />
          </g>

          {/* Distant Nuremberg townsman observing with lantern */}
          <TownsmanFigure x={578} y={916} s={0.78} flip armL={10} armR={-32} lantern />

          {/* Kaspar Hauser (16-year-old silhouette, 2 arms, 2 legs) walking haltingly with 2 letters */}
          <BoyFigure
            x={walkX}
            y={948}
            s={0.96}
            rot={walkSway}
            stride={walkStride}
            letters
            subject
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="nuremberg" fogOpacity={0.24} fogY={845} dustOpacity={0.32} />

        {/* Sub-beat 2B: Two Letter Cards + SAME HAND? Forensic Stamp */}
        <g opacity={lettersGroupOp}>
          {/* Letter Card 1: Addressed to Captain von Wessenig */}
          <g transform={`translate(${360 - cam.x * 0.06},${385 + floatY}) rotate(-1.8)`}>
            <rect x={-272} y={-100} width={560} height={214} rx={8} fill="#02050b" opacity={0.74} />
            <rect x={-280} y={-108} width={560} height={214} rx={6} fill="url(#nfParchment)" stroke="#8f7e63" strokeWidth={3.5} />
            {/* Envelope fold diagonals */}
            <path d="M-280,-108 L0,16 L280,-108" fill="none" stroke="#c9b897" strokeWidth={2.5} />
            <rect x={-280} y={-108} width={560} height={44} rx={4} fill="#141e30" />
            <text x={-254} y={-79} fontFamily={MONO} fontWeight={900} fontSize={20} fill={GOLD} letterSpacing={2}>
              LETTER 01 • UNSEALED ENVELOPE
            </text>
            <text x={-254} y={-24} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#5c5346">
              ADDRESSED TO:
            </text>
            <text x={-254} y={14} fontFamily={MONO} fontWeight={900} fontSize={28} fill="#161f2e" letterSpacing={1.5}>
              CAPTAIN VON WESSENIG
            </text>
            <text x={-254} y={52} fontFamily={MONO} fontWeight={700} fontSize={19} fill="#4a4338">
              4TH SQUADRON • 6TH CAVALRY REGIMENT
            </text>
            <text x={-254} y={84} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#6e6353">
              &ldquo;HE WISHES TO BE A CAVALRYMAN...&rdquo;
            </text>
            {/* Red wax seal */}
            <circle cx={224} cy={38} r={24} fill={RED} stroke="#7d0d17" strokeWidth={3} />
            <circle cx={224} cy={38} r={16} fill="none" stroke="#ff7a86" strokeWidth={1.6} opacity={0.6} />
          </g>

          {/* Letter Card 2: Enclosed note supposedly from his mother */}
          <g transform={`translate(${360 - cam.x * 0.05},${618 + floatY}) rotate(1.6)`} opacity={card2In}>
            <rect x={-254} y={-88} width={524} height={192} rx={8} fill="#02050b" opacity={0.74} />
            <rect x={-262} y={-96} width={524} height={192} rx={6} fill="#efe3c9" stroke="#8f7e63" strokeWidth={3.5} />
            <rect x={-262} y={-96} width={524} height={42} rx={4} fill="#1b263b" />
            <text x={-236} y={-68} fontFamily={MONO} fontWeight={900} fontSize={20} fill={CREAM} letterSpacing={2}>
              LETTER 02 • ENCLOSED NOTE
            </text>
            <text x={-236} y={-18} fontFamily={MONO} fontWeight={900} fontSize={24} fill="#161f2e">
              SUPPOSEDLY FROM &ldquo;HIS MOTHER&rdquo;
            </text>
            <text x={-236} y={20} fontFamily={MONO} fontWeight={700} fontSize={19} fill="#4a4338">
              DATED 1812 • POOR GIRL CLAIMED
            </text>
            <text x={-236} y={56} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#6e6353">
              INK &amp; PAPER MATCHED LETTER 01
            </text>
          </g>

          {/* Forensic red dotted link + SAME HAND? Stamp */}
          <g opacity={sameHandIn}>
            <line x1={360} y1={482} x2={360} y2={530} stroke={RED} strokeWidth={4} strokeDasharray="7 6" />
            <g transform={`translate(360,${506 + floatY}) rotate(-6) scale(${sameHandScale})`}>
              <rect x={-166} y={-36} width={332} height={72} rx={8} fill="#0b1322" fillOpacity={0.94} stroke={RED} strokeWidth={5.5} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={RED} letterSpacing={4}>
                SAME HAND?
              </text>
            </g>
          </g>
        </g>

        {/* Sub-beat 2C: Police Station Signature Slate ("Kaspar Hauser") */}
        <g transform={`translate(360,${490 + floatY}) rotate(-1)`} opacity={sigOp}>
          <rect x={-272} y={-114} width={560} height={240} rx={10} fill="#02050b" opacity={0.78} />
          <rect x={-280} y={-122} width={560} height={240} rx={8} fill="#0e1726" stroke={GOLD} strokeWidth={4} />
          <rect x={-280} y={-122} width={560} height={46} rx={4} fill="#16243b" />
          <text x={0} y={-92} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill={GOLD} letterSpacing={2.5}>
            NUREMBERG POLICE STATION • LEDGER
          </text>
          {/* Ruled parchment writing strip */}
          <rect x={-244} y={-50} width={488} height={96} rx={4} fill={CREAM} />
          <line x1={-220} y1={20} x2={220} y2={20} stroke="#b3a38a" strokeWidth={2} strokeDasharray="6 5" />
          {/* Revealed signature text clipped smoothly from left to right */}
          <g opacity={sigReveal}>
            <text
              x={0}
              y={14}
              textAnchor="middle"
              fontFamily="Georgia, Times New Roman, serif"
              fontStyle="italic"
              fontWeight={700}
              fontSize={56}
              fill="#141c29"
              letterSpacing={2}
            >
              Kaspar Hauser
            </text>
            {/* Animated cover wipe sliding right to reveal writing */}
            <rect
              x={-230 + sigReveal * 460}
              y={-46}
              width={Math.max(0, 460 * (1 - sigReveal))}
              height={86}
              fill={CREAM}
            />
          </g>
          <text x={0} y={88} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} fill={CREAM} letterSpacing={2}>
            WRITTEN BY THE YOUTH HIMSELF
          </text>
        </g>

        <DateStamp line1="26 MAY 1828" line2="NUREMBERG" />
        <BigText
          y={224}
          text="WHIT MONDAY • ARRIVAL"
          size={34}
          color={CREAM}
          opacity={fadeWin(frame, 266, 290, 355, 376)}
        />
        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (kaspar-sim.jpg — clean cream frame, no SIMULATION label) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 224,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '12px 12px 38px 12px',
            borderRadius: 8,
            boxShadow: '0 22px 54px rgba(0,0,0,0.88)',
            transform: 'rotate(-1.3deg)',
          }}
        >
          <div
            style={{
              width: 396,
              height: 492,
              overflow: 'hidden',
              borderRadius: 3,
              backgroundColor: '#050b16',
            }}
          >
            <Img
              src={staticFile('kaspar-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 48%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
              }}
            />
          </div>
          <div
            style={{
              marginTop: 10,
              textAlign: 'center',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 17,
              letterSpacing: 2.4,
              color: '#1b2433',
            }}
          >
            NUREMBERG • 26 MAY 1828
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (31.9 - 48.7s | frames 956 - 1462): DARK CELL CLAIM
// Small dark cell interior, straw bed, boy crouched silhouette, two wooden toy horses,
// bread + water bowl appearing each morning, shadowy keeper receding,
// text HIS CLAIM — STILL DISPUTED.
// Camera: Diagonal push-in Left-to-Right + Tilt-Down (-30 -> +34, -22 -> +22, zoom -0.02 -> +0.10)
// ============================================================================
const Scene3CellClaim = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 956, 970, 1448, 1462);
  const cam = makeCam(frame, 956, 1462, -30, 34, -22, 22, -0.02, 0.1);

  // Subtle slow breathing sway for seated boy silhouette
  const breatheY = Math.sin(frame * 0.05) * 2.5;
  // Two wooden toy horses highlighted around f1165..1265 ("with two wooden horses")
  const horsesHighlight = interpolate(frame, [1155, 1190], [0.75, 1], clamp);
  const horsesTagOp = fadeWin(frame, 1162, 1184, 1265, 1284);
  // Bread & water bowl appearing around f1275..1340 ("bread and water appeared each morning")
  const breadIn = interpolate(frame, [1278, 1326], [0, 1], clamp);
  const breadGlow = interpolate(frame, [1282, 1335, 1410], [0, 0.9, 0.45], clamp);
  const breadTagOp = fadeWin(frame, 1290, 1312, 1438, 1456);
  // Unseen keeper's shadow pulling back behind low cell door around f1355..1425
  const keeperSlide = interpolate(frame, [1345, 1425], [0, 68], clamp);
  const keeperOp = fadeWin(frame, 1320, 1348, 1405, 1438);
  const disputeIn = interpolate(frame, [985, 1015], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        {/* Far layer (0.15x): Faint night sky glimpsed only through high barred cellar vent */}
        <FarSkyLayer cam={cam} frame={frame} moonX={215} moonY={385} moonR={34} storm={0.44} />

        {/* Mid layer (0.45x): Cramped low arched stone dungeon ceiling & damp masonry back wall */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          {/* Back stone cell wall with tiny high grated cellar opening (even-odd path) */}
          <path
            fillRule="evenodd"
            fill="url(#nfStoneWall)"
            d="M-320,-160 L1040,-160 L1040,1440 L-320,1440 Z
               M132,374 L268,374 L268,424 L132,424 Z"
          />
          {/* Cramped low stone vault arch overhead */}
          <path
            d="M-240,260 Q360,150 960,260 L960,-160 L-240,-160 Z"
            fill="#060b14"
            stroke="#1e314d"
            strokeWidth={3}
          />
          {/* Masonry stone blocks */}
          <g stroke="#1b2b45" strokeWidth={2.2} opacity={0.62}>
            {Array.from({length: 10}).map((_, r) => (
              <g key={r}>
                <line x1={-260} y1={285 + r * 68} x2={980} y2={285 + r * 68} />
                {Array.from({length: 9}).map((__, c) => (
                  <line
                    key={c}
                    x1={-210 + c * 138 + (r % 2) * 68}
                    y1={285 + r * 68}
                    x2={-210 + c * 138 + (r % 2) * 68}
                    y2={353 + r * 68}
                  />
                ))}
              </g>
            ))}
          </g>
          {/* High iron-barred cellar vent frame */}
          <rect x={128} y={370} width={144} height={58} fill="none" stroke="#364f70" strokeWidth={6} />
          {[160, 198, 236].map((bx, i) => (
            <line key={i} x1={bx} y1={372} x2={bx} y2={426} stroke="#2a3f5c" strokeWidth={5} />
          ))}
          {/* Iron wall shackle ring bolted into stone */}
          <circle cx={438} cy={560} r={13} fill="none" stroke="#476285" strokeWidth={4} />
          <circle cx={438} cy={546} r={5} fill="#2c415e" />

          {/* Diagonal cold moonlight shaft slicing from high vent to straw floor */}
          <polygon points="134,424 266,424 585,935 160,935" fill="url(#nfCellShaft)" />
        </ParallaxLayer>

        {/* Main layer (1.0x): Cell floor, straw bed, boy seated, 2 wooden toy horses, bread & water bowl */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Perspective side walls reinforcing tiny claustrophobic room */}
          <polygon points="-320,-100 54,280 54,882 -320,1220" fill="#08101e" stroke="#223754" strokeWidth={3} />
          <polygon points="1040,-100 666,280 666,882 1040,1220" fill="#08101e" stroke="#223754" strokeWidth={3} />

          {/* Low wooden cell hatch door on right back wall */}
          <g transform="translate(555,640)">
            <rect x={-48} y={0} width={96} height={240} rx={4} fill="#101824" stroke="#354d6e" strokeWidth={3.5} />
            <line x1={-16} y1={4} x2={-16} y2={236} stroke="#070c14" strokeWidth={2.5} />
            <line x1={16} y1={4} x2={16} y2={236} stroke="#070c14" strokeWidth={2.5} />
            <rect x={-44} y={54} width={88} height={11} fill="#1c2a40" />
            <rect x={-44} y={178} width={88} height={11} fill="#1c2a40" />
            {/* Ghostly receding keeper silhouette glimpsed briefly as bread appears */}
            <g transform={`translate(${18 + keeperSlide},228)`} opacity={keeperOp * 0.55}>
              <TownsmanFigure x={0} y={0} s={0.72} flip hat={false} armL={8} armR={-8} />
            </g>
          </g>

          {/* Rough cellar floor */}
          <path d="M-320,880 L1040,880 L1040,1360 L-320,1360 Z" fill="#09101c" stroke="#243854" strokeWidth={3} />
          <g stroke="#182740" strokeWidth={2} opacity={0.55}>
            <line x1={54} y1={880} x2={-180} y2={1220} />
            <line x1={230} y1={880} x2={140} y2={1220} />
            <line x1={440} y1={880} x2={520} y2={1220} />
            <line x1={666} y1={880} x2={910} y2={1220} />
          </g>

          {/* Layered Golden-Ochre Straw Bed (left/center) */}
          <g transform="translate(215,912)">
            <ellipse cx={0} cy={14} rx={155} ry={34} fill="#05080f" opacity={0.85} />
            <path
              d="M-136,12 Q-92,-24 -22,-18 Q48,-28 124,-6 Q142,8 122,22 Q12,32 -122,24 Q-148,20 -136,12 Z"
              fill="#6e572b"
              stroke="#3b2e16"
              strokeWidth={2.5}
            />
            <path
              d="M-112,8 Q-65,-14 0,-10 Q66,-18 108,2 Q48,18 -96,16 Z"
              fill="#9c7e41"
              opacity={0.82}
            />
            {/* Individual straw stalks for tactile detail */}
            <g stroke="#d4b56a" strokeWidth={2.4} strokeLinecap="round" opacity={0.72}>
              <line x1={-122} y1={14} x2={-78} y2={-4} />
              <line x1={-88} y1={18} x2={-32} y2={2} />
              <line x1={-40} y1={14} x2={22} y2={-8} />
              <line x1={18} y1={16} x2={78} y2={-2} />
              <line x1={54} y1={20} x2={116} y2={6} />
              <line x1={-105} y1={22} x2={-52} y2={16} />
              <line x1={82} y1={16} x2={132} y2={20} />
            </g>
          </g>

          {/* Boy silhouette (2 arms, 2 legs) seated crouched on the straw bed */}
          <BoyFigure
            x={198}
            y={916 + breatheY}
            s={0.96}
            seated
            armL={-16}
            armR={-48}
            subject
          />

          {/* Two Carved Wooden Toy Horses resting beside him */}
          <g opacity={horsesHighlight}>
            <WoodenToyHorse x={368} y={934} s={0.76} cream />
            <WoodenToyHorse x={442} y={954} s={0.62} flip cream={false} />
          </g>

          {/* Bread loaf & ceramic water bowl/jug appearing each morning near the cell door */}
          <g transform="translate(556,928)" opacity={breadIn}>
            <circle cx={0} cy={-10} r={92} fill="url(#nfGoldHalo)" opacity={breadGlow} />
            {/* Wooden trencher / plate */}
            <ellipse cx={0} cy={14} rx={72} ry={18} fill="#2b1e14" stroke="#5e432c" strokeWidth={2.5} />
            {/* Rustic dark rye bread loaf */}
            <path
              d="M-54,10 C-56,-22 -2,-26 12,-2 C16,8 10,16 -48,16 Z"
              fill="#a8763e"
              stroke="#523518"
              strokeWidth={2.5}
            />
            <path d="M-38,-8 Q-22,-14 -8,-6" fill="none" stroke="#d9aa6c" strokeWidth={2.5} strokeLinecap="round" />
            <path d="M-44,0 Q-26,-5 -10,2" fill="none" stroke="#754e24" strokeWidth={2} strokeLinecap="round" />
            {/* Stoneware water bowl & earthenware jug */}
            <path
              d="M16,-6 L56,-6 L48,16 L24,16 Z"
              fill="#46607d"
              stroke="#8fb2d9"
              strokeWidth={2.2}
            />
            <ellipse cx={36} cy={-6} rx={20} ry={6} fill="#7cb2e8" stroke="#b8d9fa" strokeWidth={1.8} />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="cellInterior" fogOpacity={0.22} fogY={840} dustOpacity={0.55} />

        {/* Subtle callout pills timed to narration */}
        <g transform="translate(395,776)" opacity={horsesTagOp}>
          <rect x={-148} y={-24} width={296} height={46} rx={6} fill="#0c1526" fillOpacity={0.9} stroke={GOLD} strokeWidth={2.5} />
          <text y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={GOLD} letterSpacing={2}>
            TWO WOODEN HORSES
          </text>
          <line x1={0} y1={22} x2={0} y2={78} stroke={GOLD} strokeWidth={2.5} strokeDasharray="5 5" />
        </g>

        <g transform="translate(492,764)" opacity={breadTagOp}>
          <rect x={-172} y={-24} width={344} height={46} rx={6} fill="#0c1526" fillOpacity={0.9} stroke={CREAM} strokeWidth={2.5} />
          <text y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={19} fill={CREAM} letterSpacing={1.8}>
            BREAD &amp; WATER EACH MORNING
          </text>
          <line x1={62} y1={22} x2={62} y2={92} stroke={CREAM} strokeWidth={2.5} strokeDasharray="5 5" />
        </g>

        <DateStamp line1="KASPAR'S ACCOUNT" line2="CONFINEMENT CLAIM" />

        {/* Prominent claim disclaimer headline */}
        <g opacity={disputeIn}>
          <BigText y={248} text="HIS CLAIM — STILL DISPUTED" size={38} color={GOLD} />
          <g transform="translate(360,294)">
            <rect x={-218} y={-22} width={436} height={40} rx={6} fill="#14090d" fillOpacity={0.88} stroke={RED} strokeWidth={2.5} />
            <text y={5} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill={RED} letterSpacing={2.2}>
              UNVERIFIED CHILDHOOD ACCOUNT
            </text>
          </g>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (48.2 - 59.7s | frames 1446 - 1792): BADEN THEORY
// Grand palace silhouette, gold royal crown, 1812 cradle swap diagram with
// sweeping arrows, text A STOLEN PRINCE? + NO DOCUMENTARY PROOF.
// Camera: Right-to-left pan (+46 -> -46), upward rise (+18 -> -16), dolly-out (+0.07 -> -0.01)
// ============================================================================
const Scene4BadenTheory = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1446, 1460, 1778, 1792);
  const cam = makeCam(frame, 1446, 1792, 46, -46, 18, -16, 0.07, -0.01);

  const floatY = Math.sin(frame * 0.05) * 4;
  const princeIn = interpolate(frame, [1464, 1490], [0, 1], clamp);
  const crownIn = interpolate(frame, [1474, 1506], [0, 1], clamp);
  const swapIn = interpolate(frame, [1546, 1578], [0, 1], clamp);
  const arrowProgress = interpolate(frame, [1565, 1618], [0, 1], clamp);

  // "Yet no documentary evidence has ever been found to support it." -> f1634+
  const proofIn = interpolate(frame, [1642, 1668], [0, 1], clamp);
  const proofScale = interpolate(frame, [1642, 1672], [1.4, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={155} moonY={190} moonR={50} storm={0.22} />

        {/* Mid layer (0.45x): Grand Baroque Baden Palace silhouette & formal terraces */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <path
            d="M-320,860 Q-40,765 240,810 Q560,760 1060,840 L1060,1360 L-320,1360 Z"
            fill="#081224"
          />
          <BadenPalace x={360} y={856} s={0.95} />
        </ParallaxLayer>

        {/* Main layer (1.0x): Palace courtyard garden, courtier silhouette, gold crown & 1812 cradle swap */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Formal dark cobblestone palace courtyard */}
          <path d="M-320,858 L1040,858 L1040,1360 L-320,1360 Z" fill="#060c18" opacity={0.92} />
          <line x1={-320} y1={860} x2={1040} y2={860} stroke="#314c70" strokeWidth={3} />
          {/* Courtyard perspective walk lines */}
          <line x1={360} y1={860} x2={40} y2={1260} stroke="#1d324f" strokeWidth={3} />
          <line x1={360} y1={860} x2={680} y2={1260} stroke="#1d324f" strokeWidth={3} />

          {/* Shadowy courtier silhouette standing at the terrace gate (2 arms, 2 legs) */}
          <TownsmanFigure x={152} y={945} s={0.76} armL={14} armR={-22} lantern />
          <TownsmanFigure x={574} y={938} s={0.72} flip armL={-10} armR={14} hat />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="palace" fogOpacity={0.22} fogY={820} dustOpacity={0.28} />

        {/* Floating Royal Crown of Baden */}
        <RoyalCrown x={360} y={392 + floatY} s={1.06} opacity={crownIn} />

        {/* 1812 Cradle Swap Archival Schematic Card */}
        <g transform={`translate(360,${618 + floatY * 0.6})`} opacity={swapIn}>
          {/* Dark glass schematic backing */}
          <rect x={-292} y={-136} width={584} height={282} rx={12} fill="#08101f" fillOpacity={0.9} stroke="#3c5a80" strokeWidth={3.5} />
          <rect x={-292} y={-136} width={584} height={44} rx={8} fill="#122038" />
          <text x={0} y={-107} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill={GOLD} letterSpacing={3}>
            THE 1812 CRADLE SWAP THEORY
          </text>

          {/* Left Cradle: Royal Heir of Baden */}
          <InfantCradle x={-165} y={14} s={0.98} royal />
          <text x={-165} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={GOLD}>
            ROYAL HEIR
          </text>
          <text x={-165} y={108} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill={CREAM}>
            HOUSE OF BADEN
          </text>

          {/* Right Cradle: Dying Peasant Infant */}
          <InfantCradle x={165} y={14} s={0.98} royal={false} flip />
          <text x={165} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill="#9fb3c8">
            DYING INFANT
          </text>
          <text x={165} y={108} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill="#7d93ad">
            SUBSTITUTED?
          </text>

          {/* Sweeping Double Swap Arrows + 1812 Year Badge */}
          <g opacity={arrowProgress}>
            {/* Upper curved arrow Left -> Right */}
            <path
              d="M-84,-34 Q0,-86 84,-34"
              fill="none"
              stroke={RED}
              strokeWidth={5.5}
              strokeDasharray="200"
              strokeDashoffset={200 * (1 - arrowProgress)}
              strokeLinecap="round"
            />
            <polygon points="90,-30 72,-44 76,-24" fill={RED} opacity={arrowProgress > 0.7 ? 1 : 0} />

            {/* Lower curved arrow Right -> Left */}
            <path
              d="M84,48 Q0,98 -84,48"
              fill="none"
              stroke={GOLD}
              strokeWidth={5.5}
              strokeDasharray="200"
              strokeDashoffset={200 * (1 - arrowProgress)}
              strokeLinecap="round"
            />
            <polygon points="-90,44 -72,58 -76,38" fill={GOLD} opacity={arrowProgress > 0.7 ? 1 : 0} />

            {/* 1812 center badge */}
            <rect x={-46} y={-14} width={92} height={38} rx={6} fill="#141e30" stroke={CREAM} strokeWidth={2.5} />
            <text x={0} y={13} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={CREAM} letterSpacing={2}>
              1812
            </text>
          </g>
        </g>

        {/* Bold Red Verdict Stamp: NO DOCUMENTARY PROOF */}
        <g transform={`translate(360,828) rotate(-3) scale(${proofScale})`} opacity={proofIn}>
          <rect x={-266} y={-44} width={532} height={88} rx={10} fill="#0c1322" fillOpacity={0.94} stroke={RED} strokeWidth={6} />
          <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={31} fill={RED} letterSpacing={2.5}>
            NO DOCUMENTARY PROOF
          </text>
          <text y={28} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
            NO HISTORICAL EVIDENCE EVER FOUND
          </text>
        </g>

        <DateStamp line1="HOUSE OF BADEN" line2="OCTOBER 1812 • THEORY" />
        <BigText y={248} text="A STOLEN PRINCE?" size={48} color={GOLD} opacity={princeIn} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (59.2 - 74.7s | frames 1776 - 2242): 2024 DNA + ANSBACH 1833
// Sub-act 5A (1776-2042): Rotating DNA helix strands + stamp 2024 DNA: NOT BADEN.
// Sub-act 5B (2012-2242): Ansbach winter street 1833, lantern light, fallen letter,
// retreating figure, text ATTACKER NEVER IDENTIFIED (non-graphic: no weapon, no blood).
// Camera: Left-to-right sweep (-48 -> +48), subtle tilt (-14 -> +16), dolly-in (-0.01 -> +0.09)
// ============================================================================
const Scene5DnaAndDeath = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1776, 1790, 2228, 2242);
  const cam = makeCam(frame, 1776, 2242, -48, 48, -14, 16, -0.01, 0.09);

  // Smooth internal crossfade between Sub-act 5A (2024 DNA) and Sub-act 5B (Ansbach 1833)
  const dnaOp = interpolate(frame, [2012, 2042], [1, 0], clamp);
  const ansbachOp = interpolate(frame, [2008, 2040], [0, 1], clamp);

  // Sub-act 5A timings ("In 2024, mitochondrial DNA testing ruled out the Baden maternal line...")
  const stampDnaIn = interpolate(frame, [1852, 1876], [0, 1], clamp);
  const stampDnaScale = interpolate(frame, [1852, 1880], [1.48, 1], clamp);
  const originUnknownIn = interpolate(frame, [1938, 1966], [0, 1], clamp);

  // Sub-act 5B timings ("Kaspar himself died long before, in 1833, after a stab wound in Ansbach...")
  const retreatX = interpolate(frame, [2015, 2240], [455, 595], clamp);
  const retreatStride = Math.sin(frame * 0.16) * 14;
  const letterGlow = 0.55 + Math.sin(frame * 0.06) * 0.15;
  const attackerTextIn = interpolate(frame, [2122, 2152], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        {/* Far layer (0.15x): Continuous deep night sky across both sub-acts */}
        <FarSkyLayer cam={cam} frame={frame} moonX={570} moonY={175} moonR={46} storm={0.42} />

        {/* ==================== SUB-ACT 5A: 2024 MITOCHONDRIAL DNA ==================== */}
        {dnaOp > 0.01 && (
          <g opacity={dnaOp}>
            {/* Mid layer (0.45x): Forensic mtDNA circular ring diagram & grid */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <rect x={-320} y={-160} width={1360} height={1580} fill="url(#nfDnaBg)" opacity={0.86} />
              {/* Subtle laboratory coordinate grid */}
              <g stroke="#1b3254" strokeWidth={1.5} opacity={0.45}>
                {Array.from({length: 14}).map((_, i) => (
                  <line key={`v${i}`} x1={-220 + i * 90} y1={-120} x2={-220 + i * 90} y2={1380} />
                ))}
                {Array.from({length: 16}).map((_, i) => (
                  <line key={`h${i}`} x1={-260} y1={-80 + i * 90} x2={980} y2={-80 + i * 90} />
                ))}
              </g>
              {/* Circular mitochondrial DNA genome reference ring */}
              <g transform="translate(360,565)" opacity={0.42}>
                <circle r={245} fill="none" stroke="#467cb8" strokeWidth={3} strokeDasharray="18 10" />
                <circle r={212} fill="none" stroke={GOLD} strokeWidth={2} strokeDasharray="8 14" />
                <circle r={178} fill="none" stroke="#2d5582" strokeWidth={1.5} />
              </g>
            </ParallaxLayer>

            {/* Main layer (1.0x): Dual rotating DNA helix strands + sequence comparison */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              {/* Left primary rotating DNA helix: Kaspar Hair Sample */}
              <DnaHelix
                x={222}
                y={595}
                frame={frame}
                height={540}
                width={76}
                rungs={16}
                phaseOffset={0}
                mismatch={frame >= 1848}
              />
              {/* Right comparison DNA helix: House of Baden maternal reference */}
              <DnaHelix
                x={498}
                y={595}
                frame={frame}
                height={540}
                width={76}
                rungs={16}
                phaseOffset={1.9}
                mismatch={false}
                opacity={0.76}
              />

              {/* Sample header plaques */}
              <g transform="translate(222,292)">
                <rect x={-118} y={-22} width={236} height={42} rx={6} fill="#0e1c33" stroke="#6ea8e5" strokeWidth={2.5} />
                <text y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={CREAM} letterSpacing={1.5}>
                  KASPAR HAUSER
                </text>
              </g>
              <g transform="translate(498,292)">
                <rect x={-118} y={-22} width={236} height={42} rx={6} fill="#0e1c33" stroke={GOLD} strokeWidth={2.5} />
                <text y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={GOLD} letterSpacing={1.5}>
                  BADEN LINEAGE
                </text>
              </g>

              {/* Base-pair mismatch strip at bottom of helices */}
              <g transform="translate(360,906)">
                <rect x={-278} y={-32} width={556} height={64} rx={8} fill="#0a1324" fillOpacity={0.92} stroke="#365378" strokeWidth={2.5} />
                <text x={-252} y={-4} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#8fc4ff" letterSpacing={2}>
                  SAMPLE: 16223C  16298T  16327C  mtDNA-W
                </text>
                <text x={-252} y={22} fontFamily={MONO} fontWeight={700} fontSize={18} fill={RED} letterSpacing={2}>
                  BADEN : 16126T  16294C  16304T  NO MATCH
                </text>
              </g>
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="dnaLab" fogOpacity={0.16} fogY={840} dustOpacity={0.28} />

            {/* Red Forensic Stamp: 2024 DNA: NOT BADEN */}
            <g transform={`translate(360,558) rotate(-5) scale(${stampDnaScale})`} opacity={stampDnaIn}>
              <rect x={-258} y={-62} width={516} height={124} rx={10} fill="#0b1220" fillOpacity={0.94} stroke={RED} strokeWidth={6.5} />
              <text y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={RED} letterSpacing={3}>
                2024 DNA: NOT BADEN
              </text>
              <text y={34} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} fill={CREAM} letterSpacing={2}>
                MITOCHONDRIAL LINE RULED OUT
              </text>
            </g>

            {/* Sub-banner: TRUE ORIGINS UNKNOWN */}
            <g transform="translate(360,730)" opacity={originUnknownIn}>
              <rect x={-224} y={-28} width={448} height={54} rx={8} fill="#101b30" fillOpacity={0.92} stroke={GOLD} strokeWidth={3} />
              <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={GOLD} letterSpacing={2.5}>
                TRUE ORIGINS STILL UNKNOWN
              </text>
            </g>

            <DateStamp line1="2024 FORENSICS" line2="MITOCHONDRIAL DNA STUDY" />
          </g>
        )}

        {/* ==================== SUB-ACT 5B: ANSBACH 1833 (NON-GRAPHIC) ==================== */}
        {ansbachOp > 0.01 && (
          <g opacity={ansbachOp}>
            {/* Mid layer (0.45x): Misty Ansbach Baroque townhouses, Hofgarten park & winter trees */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <path
                d="M-320,842 L-220,700 L-95,700 L-95,650 L15,650 L15,725 L145,725 L178,615 L212,725 L360,725 L360,670 L495,670 L495,738 L665,738 L665,678 L840,678 L1060,745 L1060,1260 L-320,1260 Z"
                fill="#091324"
                stroke="#223857"
                strokeWidth={2}
              />
              {/* Softly lit distant townhouse windows */}
              {[-175, -135, 395, 445, 715, 765].map((wx, i) => (
                <rect key={i} x={wx} y={712 + (i % 2) * 28} width={18} height={24} fill="#ffd580" opacity={0.28} />
              ))}
              {/* Bare winter trees along the Ansbach Hofgarten */}
              <WinterBareTree x={85} y={845} s={0.95} />
              <WinterBareTree x={315} y={840} s={0.86} />
              <WinterBareTree x={610} y={848} s={1.02} />
            </ParallaxLayer>

            {/* Main layer (1.0x): Cobblestone Ansbach street, iron street lamp, fallen letter, retreating figure */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              {/* Hofgarten low stone wall & wrought-iron railings */}
              <rect x={-320} y={818} width={1360} height={46} fill="#0e192b" stroke="#2f496b" strokeWidth={2.5} />
              {Array.from({length: 26}).map((_, i) => (
                <line key={i} x1={-280 + i * 50} y1={772} x2={-280 + i * 50} y2={818} stroke="#2a4263" strokeWidth={3.5} />
              ))}
              <line x1={-320} y1={772} x2={1040} y2={772} stroke="#3c5a80" strokeWidth={3.5} />

              {/* Wet winter cobblestone street */}
              <path d="M-320,860 L1040,860 L1040,1360 L-320,1360 Z" fill="url(#nfCobbleGrad)" />
              {/* Perspective paving lines */}
              <g stroke="#1b2d47" strokeWidth={2} opacity={0.58}>
                {[894, 932, 978, 1032, 1094].map((cy, idx) => (
                  <line key={idx} x1={-300} y1={cy} x2={1020} y2={cy} />
                ))}
              </g>

              {/* Glowing Ansbach iron street lamp illuminating the empty cobblestone spot */}
              <StreetLantern x={245} y={895} s={1.08} />
              <ellipse cx={255} cy={952} rx={155} ry={34} fill="#ffd580" opacity={0.14 * letterGlow} />

              {/* Fallen letter & silk ribbon lying on wet cobblestones in the lamplight (non-graphic) */}
              <g transform="translate(278,948) rotate(-14)">
                <ellipse cx={6} cy={12} rx={48} ry={14} fill="#03060d" opacity={0.78} />
                {/* Folded cream parchment note */}
                <polygon
                  points="-44,-14 38,-22 50,12 -32,20"
                  fill={CREAM}
                  stroke="#948469"
                  strokeWidth={2.4}
                />
                <line x1={-26} y1={-4} x2={26} y2={-9} stroke="#595043" strokeWidth={2} />
                <line x1={-22} y1={5} x2={18} y2={1} stroke="#595043" strokeWidth={2} />
                {/* Crimson wax seal & silk cord (non-graphic archival clue) */}
                <circle cx={4} cy={12} r={5.5} fill={RED} />
                <path d="M42,8 Q66,22 86,10" fill="none" stroke="#7d5270" strokeWidth={3} strokeLinecap="round" />
              </g>

              {/* Distant unidentified cloaked figure walking away into the mist (clean 2 arms, 2 legs) */}
              <TownsmanFigure
                x={retreatX}
                y={892}
                s={0.68}
                stride={retreatStride}
                armL={-retreatStride * 0.6}
                armR={retreatStride * 0.6}
                hat
                opacity={0.72}
              />
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="ansbach" fogOpacity={0.28} fogY={825} dustOpacity={0.38} />

            {/* Non-graphic Ansbach 1833 archival caption */}
            <DateStamp line1="DECEMBER 1833" line2="ANSBACH, BAVARIA" />
            <g opacity={attackerTextIn}>
              <BigText y={258} text="ANSBACH • 1833" size={40} color={CREAM} />
              <BigText y={318} text="ATTACKER NEVER IDENTIFIED" size={38} color={RED} />
              <g transform="translate(360,368)">
                <rect x={-232} y={-24} width={464} height={44} rx={6} fill="#0c1526" fillOpacity={0.9} stroke={GOLD} strokeWidth={2.5} />
                <text y={6} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill={GOLD} letterSpacing={2}>
                  FATAL WOUND • CASE UNSOLVED
                </text>
              </g>
            </g>
          </g>
        )}

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (74.2 - 81.6s | frames 2226 - 2448): ARCHIVE NOTES CASE SUMMARY
// Manila dossier folder, ARCHIVE NOTES CASE SUMMARY, stamps ORIGIN UNKNOWN /
// CELL CLAIM DISPUTED, question WHO WAS KASPAR HAUSER?
// Camera: Right-to-left drift (+42 -> -42), downward tilt (-12 -> +14), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene6ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 2226, 2240, 2434, 2448);
  const cam = makeCam(frame, 2226, 2448, 42, -42, -12, 14, 0.08, -0.01);

  const folderIn = interpolate(frame, [2230, 2254], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2258, 2280], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2258, 2284], [1.46, 1], clamp);

  const stamp2In = interpolate(frame, [2298, 2324], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2298, 2328], [1.24, 1], clamp);

  const questionIn = interpolate(frame, [2310, 2338], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={42} storm={0.2} />

        {/* Mid layer (0.45x): Tall archive room steel filing cabinets & warm banker-lamp cone */}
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

        {/* Main layer (1.0x): Archive case-file folder + ORIGIN UNKNOWN / CELL CLAIM DISPUTED stamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Archive desk surface */}
          <path d="M-320,860 L1040,860 L1040,1360 L-320,1360 Z" fill="#09101c" stroke="#253854" strokeWidth={3} />

          {/* Manila Case-File Folder */}
          <g transform={`translate(360,${632 + floatY}) rotate(-1.2)`} opacity={folderIn}>
            {/* Shadow */}
            <rect x={-292} y={-236} width={604} height={512} rx={12} fill="#02050b" opacity={0.76} />
            {/* Back folder tab */}
            <path
              d="M-300,-244 L-300,-284 Q-300,-296 -288,-296 L-28,-296 Q-12,-296 -2,-282 L20,-244 L300,-244 L300,264 L-300,264 Z"
              fill="#c9b896"
              stroke="#78694e"
              strokeWidth={3}
            />
            <text x={-276} y={-262} fontFamily={MONO} fontWeight={900} fontSize={21} fill="#1b2433" letterSpacing={1.8}>
              FILE # NUREMBERG • 1828
            </text>

            {/* Cream dossier sheet clipped inside folder */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            {/* Folder header */}
            <rect x={-274} y={-220} width={548} height={58} fill="#141e30" />
            <text x={0} y={-183} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={GOLD} letterSpacing={2.5}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Case metadata lines */}
            <g fontFamily={MONO} fontWeight={700} fontSize={20} fill="#1f2a3b">
              <text x={-248} y={-124}>SUBJECT:   KASPAR HAUSER</text>
              <text x={-248} y={-86}>ARRIVED:   26 MAY 1828 • NUREMBERG</text>
              <text x={-248} y={-48}>2024 DNA:  NOT HOUSE OF BADEN</text>
              <text x={-248} y={-10}>DIED:      DEC 1833 • ANSBACH</text>
              <text x={-248} y={28}>VERDICT:   ATTACKER UNIDENTIFIED</text>
            </g>
            <line x1={-248} y1={52} x2={248} y2={52} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: ORIGIN UNKNOWN */}
            <g transform={`translate(0,108) rotate(-5.5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-214} y={-36} width={428} height={72} rx={8} fill={CREAM} fillOpacity={0.78} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={RED} letterSpacing={4}>
                ORIGIN UNKNOWN
              </text>
            </g>

            {/* Stamp 2: CELL CLAIM DISPUTED */}
            <g transform={`translate(0,204) rotate(1.6) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-252} y={-44} width={504} height={88} rx={8} fill="#101a2c" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={GOLD} letterSpacing={2.5}>
                CELL CLAIM DISPUTED
              </text>
              <text y={28} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill={CREAM} letterSpacing={2}>
                BAVARIAN HISTORICAL ARCHIVE
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.16} fogY={820} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — 1828" />
        <g opacity={questionIn}>
          <BigText y={232} text="WHO WAS KASPAR HAUSER?" size={40} color={GOLD} />
          <BigText y={276} text="WAS HIS DARK CELL EVER REAL?" size={28} color={CREAM} />
        </g>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (81.1 - 86.0s | frames 2432 - 2580): END CARD
// Thirteenth Drawer opening with rising golden light, EP. 25 — THE DARK CELL file,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle left-to-right drift (-28 -> +28), upward rise (+18 -> -18), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene7EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2432, 2446], [0, 1], clamp);
  const cam = makeCam(frame, 2432, 2580, -28, 28, 18, -18, 0.07, -0.02);

  const qIn = interpolate(frame, [2440, 2464], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2462, 2536], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2476, 2504], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={165} moonR={52} storm={0.24} />
        <MidBavarianHills cam={cam} horizonY={895} variant={1} />

        {/* Distant Nuremberg church spire silhouette fading in mist */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <NurembergChurchTower x={575} y={885} s={0.55} />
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
              <path d="M-164,34 L-164,-28 L-34,-28 L-16,-10 L164,-10 L164,34 Z" fill={CREAM} opacity={0.92} />
              <text x={-146} y={-4} fontFamily={MONO} fontWeight={900} fontSize={17} fill="#182233">
                EP. 25 — THE DARK CELL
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

        <ForegroundLayer cam={cam} frame={frame} mode="hills" fogOpacity={0.22} fogY={805} dustOpacity={0.3} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 25 — THE DARK CELL" />

        {/* Big Question */}
        <g opacity={qIn}>
          <BigText y={266} text="WAS HIS DARK CELL" size={44} color={CREAM} />
          <BigText y={334} text="EVER REAL?" size={64} color={GOLD} />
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

// Word-by-word captions at bottom (current/spoken words highlighted gold, exactly like reference)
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

export const ZelvaKaspar = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-kaspar.mp3')} />
      {frame < 274 && <Scene1Hook />}
      {frame >= 256 && frame < 974 && <Scene2Arrival />}
      {frame >= 956 && frame < 1464 && <Scene3CellClaim />}
      {frame >= 1446 && frame < 1794 && <Scene4BadenTheory />}
      {frame >= 1776 && frame < 2244 && <Scene5DnaAndDeath />}
      {frame >= 2226 && frame < 2450 && <Scene6ArchiveNotes />}
      {frame >= 2432 && <Scene7EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
