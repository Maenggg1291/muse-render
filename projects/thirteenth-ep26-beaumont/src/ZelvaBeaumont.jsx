import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_beaumont';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep26 THREE CHILDREN — The Beaumont Children (85s, 2550 frames @30fps)
// Night File 2.5D parallax edition: dusk blue-teal coastal palette, cream/gold/red accents,
// monospace date stamps, deep layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// clean two-arm/two-leg silhouettes, zero flicker, overlapping crossfades (never a black frame).
// Respectful treatment: children only as small distant silhouettes holding hands, never in danger;
// tall stranger only as distant silhouette; no suspect names anywhere.
// Beats (frames):
//   1 Hook (0.0 - 7.1s):             0 - 212
//   2 Bus & Beach (6.5 - 29.4s):   196 - 882
//   3 Colley & Bakery (28.9-48.4): 866 - 1452
//   4 Missed Bus & Search:        1436 - 1852
//   5 Unsolved & Reward:          1836 - 2242
//   6 Archive Notes:              2226 - 2412
//   7 End Card:                   2396 - 2550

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
      {/* Dusk blue-teal coastal sky */}
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#030812" />
        <stop offset="38%" stopColor="#081a2c" />
        <stop offset="72%" stopColor="#102f45" />
        <stop offset="100%" stopColor="#1b465e" />
      </linearGradient>
      {/* Somber dusk-graded heatwave sky (keeps Night File identity) */}
      <linearGradient id="nfHeatSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#040b17" />
        <stop offset="42%" stopColor="#0b2136" />
        <stop offset="76%" stopColor="#183b52" />
        <stop offset="100%" stopColor="#2c4e61" />
      </linearGradient>
      {/* Deep coastal night sky for search over dunes */}
      <linearGradient id="nfNightCoastSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02060d" />
        <stop offset="50%" stopColor="#071324" />
        <stop offset="100%" stopColor="#11273d" />
      </linearGradient>
      <linearGradient id="nfHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#356880" stopOpacity="0" />
        <stop offset="52%" stopColor="#488299" stopOpacity="0.26" />
        <stop offset="100%" stopColor="#0c1f33" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfWarmHorizon" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#d99d4e" stopOpacity="0" />
        <stop offset="56%" stopColor="#d49e58" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#122b40" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#89b5c9" stopOpacity="0" />
        <stop offset="28%" stopColor="#abd0e0" stopOpacity="0.82" />
        <stop offset="72%" stopColor="#93bdd1" stopOpacity="0.74" />
        <stop offset="100%" stopColor="#89b5c9" stopOpacity="0" />
      </linearGradient>
      {/* Gulf St Vincent dusk sea */}
      <linearGradient id="nfSeaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#13344a" />
        <stop offset="46%" stopColor="#0b2033" />
        <stop offset="100%" stopColor="#05111e" />
      </linearGradient>
      {/* Dusk-blue coastal sand */}
      <linearGradient id="nfSandGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1d3345" />
        <stop offset="48%" stopColor="#132333" />
        <stop offset="100%" stopColor="#08121d" />
      </linearGradient>
      {/* Colley Reserve dusk lawn */}
      <linearGradient id="nfLawnGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0d2933" />
        <stop offset="50%" stopColor="#081c24" />
        <stop offset="100%" stopColor="#040e14" />
      </linearGradient>
      {/* Esplanade / Moseley Street dusk asphalt */}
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
      {/* Torch light cone */}
      <linearGradient id="nfTorchBeam" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffe7a3" stopOpacity="0.62" />
        <stop offset="45%" stopColor="#ffd27d" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#ffd27d" stopOpacity="0" />
      </linearGradient>
      {/* Bus headlight beam */}
      <linearGradient id="nfHeadlight" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffeaad" stopOpacity="0.52" />
        <stop offset="65%" stopColor="#ffd478" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#ffd478" stopOpacity="0" />
      </linearGradient>
      {/* Drawer glow */}
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.82" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.26" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Shop window warm glow */}
      <linearGradient id="nfShopGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.85" />
        <stop offset="55%" stopColor="#d99748" stopOpacity="0.52" />
        <stop offset="100%" stopColor="#5e3d1e" stopOpacity="0.3" />
      </linearGradient>
      <radialGradient id="nfVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
      </radialGradient>
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e3f3ff" stopOpacity="0.46" />
        <stop offset="40%" stopColor="#7cb4cc" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#4c849e" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfSunHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffdfa0" stopOpacity="0.56" />
        <stop offset="35%" stopColor="#e8a754" stopOpacity="0.24" />
        <stop offset="72%" stopColor="#6c8fa3" stopOpacity="0.09" />
        <stop offset="100%" stopColor="#264b63" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.36" />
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

// FAR LAYER (0.15x): Overscanned dusk blue-teal coastal sky, static stars (no flicker),
// dusk sun or coastal moon, slow drifting clouds, distant sea horizon & slow gulls
const FarSkyLayer = ({
  cam,
  frame,
  orbX = 560,
  orbY = 230,
  orbR = 54,
  mode = 'dusk', // 'dusk' | 'heatwave' | 'night'
  seaY = 760,
  showGulls = true,
}) => {
  const cloud1 = ((frame * 0.26) % 1360) - 260;
  const cloud2 = ((frame * 0.17 + 620) % 1360) - 260;
  const cloud3 = ((frame * 0.31 + 310) % 1360) - 260;
  const skyGrad =
    mode === 'heatwave' ? 'url(#nfHeatSky)' : mode === 'night' ? 'url(#nfNightCoastSky)' : 'url(#nfSky)';
  const cloudFill = mode === 'night' ? '#0e1d30' : mode === 'heatwave' ? '#1c3b50' : '#153147';
  const cloudRim = mode === 'night' ? '#243c59' : mode === 'heatwave' ? '#4a778f' : '#35607a';
  const starOp = mode === 'night' ? 0.88 : mode === 'heatwave' ? 0.32 : 0.62;
  const shimmer = Math.sin(frame * 0.045) * 4;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Static coastal stars (never flicker) */}
      <g opacity={starOp}>
        {Array.from({length: 88}).map((_, i) => {
          const sx = -200 + rnd(i, 11) * 1120;
          const sy = -140 + rnd(i, 12) * 620;
          const r = 0.7 + rnd(i, 13) * 1.35;
          const baseOp = 0.22 + rnd(i, 15) * 0.55;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#d4eeff" opacity={baseOp} />;
        })}
      </g>

      {/* Dusk heatwave sun or pale coastal moon */}
      <g transform={`translate(${orbX},${orbY})`}>
        {mode === 'heatwave' ? (
          <>
            <circle r={orbR * 3.8 + shimmer} fill="url(#nfSunHalo)" opacity={0.95} />
            <circle r={orbR * 2.1 - shimmer * 0.5} fill="none" stroke="#e8ba6b" strokeWidth={1.6} opacity={0.22} />
            <circle r={orbR * 1.45 + shimmer * 0.4} fill="none" stroke="#f2cf8c" strokeWidth={1.4} opacity={0.28} />
            <circle r={orbR} fill="#f2d6a2" opacity={0.86} />
            <circle r={orbR * 0.78} fill="#fae6be" opacity={0.55} />
          </>
        ) : (
          <>
            <circle r={orbR * 3.1} fill="url(#nfMoonHalo)" opacity={0.94} />
            <circle r={orbR} fill="#e2eff7" opacity={0.86} />
            <circle cx={-orbR * 0.24} cy={-orbR * 0.16} r={orbR * 0.22} fill="#afc9d9" opacity={0.3} />
            <circle cx={orbR * 0.26} cy={orbR * 0.2} r={orbR * 0.16} fill="#afc9d9" opacity={0.26} />
            <circle cx={-orbR * 0.08} cy={orbR * 0.34} r={orbR * 0.12} fill="#afc9d9" opacity={0.2} />
          </>
        )}
      </g>

      {/* Slow coastal clouds */}
      <g opacity={mode === 'night' ? 0.68 : 0.52}>
        {[
          {x: cloud1, y: 215, s: 1.06},
          {x: cloud1 - 1360, y: 215, s: 1.06},
          {x: cloud2, y: 348, s: 0.94},
          {x: cloud2 - 1360, y: 348, s: 0.94},
          {x: cloud3, y: 478, s: 1.12},
          {x: cloud3 - 1360, y: 478, s: 1.12},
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

      {/* Distant gliding coastal seagulls (slow smooth sine motion) */}
      {showGulls && (
        <g stroke="#8eb4c9" strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.52}>
          {[
            {bx: 140, by: 310, sp: 0.36, ph: 0.4, sc: 0.9},
            {bx: 215, by: 278, sp: 0.3, ph: 1.7, sc: 0.72},
            {bx: 485, by: 365, sp: 0.25, ph: 2.8, sc: 0.8},
            {bx: 590, by: 328, sp: 0.32, ph: 4.1, sc: 0.65},
          ].map((g, idx) => {
            const gx = ((g.bx + frame * g.sp) % 1040) - 160;
            const gy = g.by + Math.sin(frame * 0.04 + g.ph) * 6;
            const flap = Math.sin(frame * 0.09 + g.ph) * 5;
            return (
              <path
                key={idx}
                d={`M${gx - 14 * g.sc},${gy + flap} Q${gx - 6 * g.sc},${gy - 6 * g.sc} ${gx},${gy} Q${gx + 6 * g.sc},${gy - 6 * g.sc} ${gx + 14 * g.sc},${gy + flap}`}
              />
            );
          })}
        </g>
      )}

      {/* Horizon atmospheric haze */}
      <rect x={-260} y={seaY - 140} width={1240} height={240} fill="url(#nfHorizonHaze)" />
      {mode === 'heatwave' && (
        <rect x={-260} y={seaY - 120} width={1240} height={190} fill="url(#nfWarmHorizon)" />
      )}

      {/* Far Gulf St Vincent sea horizon strip */}
      <rect x={-260} y={seaY} width={1240} height={640} fill="url(#nfSeaGrad)" />
      <line x1={-260} y1={seaY} x2={980} y2={seaY} stroke="#4e839c" strokeWidth={2} opacity={0.45} />

      {/* Subtle orb reflection across distant water */}
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse
          key={i}
          cx={orbX + Math.sin(frame * 0.04 + i * 1.1) * 8}
          cy={seaY + 18 + i * 20}
          rx={24 + i * 15}
          ry={2.6}
          fill={mode === 'heatwave' ? '#f0cf95' : '#b7dce8'}
          opacity={0.34 - i * 0.055}
        />
      ))}
    </ParallaxLayer>
  );
};

// Reusable South Australian Norfolk Island Pine silhouette (iconic Glenelg / Colley Reserve tree)
const NorfolkPine = ({x, y, h = 230, w = 84, fill = '#05111c', stroke = '#1b384d'}) => {
  const tiers = [0.88, 0.72, 0.56, 0.4, 0.24];
  return (
    <g transform={`translate(${x},${y})`}>
      {/* Tall straight trunk */}
      <rect x={-4.5} y={-h * 0.94} width={9} height={h * 0.94} fill={fill} />
      {/* Crown tip */}
      <path
        d={`M0,${-h} L${-w * 0.14},${-h * 0.88} L${w * 0.14},${-h * 0.88} Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.2}
      />
      {/* Tiered symmetrical coastal branches */}
      {tiers.map((t, i) => {
        const ty = -h * t;
        const tw = w * (0.24 + i * 0.16);
        return (
          <path
            key={i}
            d={`M0,${ty - 12} Q${-tw * 0.55},${ty - 4} ${-tw},${ty + 7} Q${-tw * 0.5},${ty + 11} 0,${ty + 4} Q${tw * 0.5},${ty + 11} ${tw},${ty + 7} Q${tw * 0.55},${ty - 4} 0,${ty - 12} Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={1.2}
          />
        );
      })}
    </g>
  );
};

// Reusable Glenelg Esplanade Coastal Palm Tree silhouette
const CoastalPalm = ({x, y, h = 210, lean = 14, fill = '#05101a', stroke = '#1c3b50', sway = 0}) => {
  const topX = lean + sway;
  const topY = -h;
  const fronds = [
    [-72, -18, -42, -32],
    [-64, 14, -34, -8],
    [-46, 34, -22, 6],
    [-26, -42, -16, -34],
    [26, -42, 16, -34],
    [48, 32, 24, 6],
    [66, 12, 34, -8],
    [74, -18, 42, -32],
  ];
  return (
    <g transform={`translate(${x},${y})`}>
      {/* Curved ringed trunk */}
      <path
        d={`M-7,0 Q${lean * 0.35},${-h * 0.5} ${topX - 4},${topY} L${topX + 4},${topY} Q${lean * 0.35 + 8},${-h * 0.5} 7,0 Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.2}
      />
      {/* Frond canopy */}
      <g transform={`translate(${topX},${topY})`}>
        {fronds.map(([ex, ey, cx, cy], idx) => (
          <path
            key={idx}
            d={`M0,0 Q${cx},${cy} ${ex},${ey} Q${cx + 4},${cy + 10} 0,5 Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={1}
          />
        ))}
        <circle cx={0} cy={4} r={7} fill={fill} />
      </g>
    </g>
  );
};

// MID LAYER (0.45x): Iconic Glenelg Jetty with timber pilings, pavilion & Esplanade treeline
const MidGlenelgCoast = ({cam, frame, horizonY = 760, showJetty = true, showPalms = true}) => {
  const waveShift = Math.sin(frame * 0.045) * 14;
  const sway = Math.sin(frame * 0.03) * 3;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Gentle surf lines across Gulf St Vincent */}
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M-320,${horizonY + 34 + i * 32} Q${60 + waveShift * (i % 2 ? 1 : -1)},${horizonY + 25 + i * 32} 360,${horizonY + 34 + i * 32} T1060,${horizonY + 34 + i * 32}`}
          fill="none"
          stroke="#4c849e"
          strokeWidth={i === 3 ? 3.5 : 2.2}
          opacity={0.28 + i * 0.08}
        />
      ))}

      {/* Glenelg Jetty extending from right shore across the water */}
      {showJetty && (
        <g transform={`translate(0,${horizonY + 22})`}>
          {/* Timber pilings */}
          {Array.from({length: 16}).map((_, i) => {
            const px = -80 + i * 48;
            return (
              <g key={i}>
                <rect x={px} y={-2} width={6} height={58} fill="#06121f" stroke="#23435c" strokeWidth={1.2} />
                <line x1={px + 3} y1={14} x2={px + 48} y2={38} stroke="#1a354a" strokeWidth={1.5} opacity={0.7} />
              </g>
            );
          })}
          {/* Jetty deck & safety railing */}
          <rect x={-98} y={-8} width={780} height={11} fill="#0a1c2e" stroke="#36607a" strokeWidth={2} />
          <line x1={-96} y1={-22} x2={680} y2={-22} stroke="#36607a" strokeWidth={2} />
          {Array.from({length: 26}).map((_, i) => (
            <line key={i} x1={-90 + i * 30} y1={-22} x2={-90 + i * 30} y2={-8} stroke="#2a4e66" strokeWidth={1.5} />
          ))}

          {/* Classic Glenelg Jetty Kiosk / Pavilion at left pier end */}
          <g transform="translate(-40,-8)">
            <rect x={-48} y={-44} width={96} height={44} fill="#0b1d30" stroke="#3f6b87" strokeWidth={2.2} />
            <polygon points="-58,-44 0,-74 58,-44" fill="#11283d" stroke="#5283a1" strokeWidth={2.2} />
            <line x1={0} y1={-74} x2={0} y2={-96} stroke="#7ca9c2" strokeWidth={2.2} />
            <rect x={-32} y={-32} width={24} height={18} fill="#ffd98a" opacity={0.48} />
            <rect x={8} y={-32} width={24} height={18} fill="#ffd98a" opacity={0.48} />
          </g>

          {/* Warm steady jetty lamp posts */}
          {[80, 224, 368, 512].map((lx, idx) => (
            <g key={idx} transform={`translate(${lx},-22)`}>
              <line x1={0} y1={14} x2={0} y2={-34} stroke="#4e7a94" strokeWidth={2.5} />
              <circle cx={0} cy={-36} r={22} fill="url(#nfLampPool)" opacity={0.85} />
              <circle cx={0} cy={-36} r={3.6} fill="#ffe49e" />
            </g>
          ))}
        </g>
      )}

      {/* Right-hand Glenelg Esplanade shoreline, 1966 beachfront buildings & Norfolk pines/palms */}
      {showPalms && (
        <g transform={`translate(0,${horizonY + 62})`}>
          {/* Distant coastal bluff & esplanade seawall */}
          <path
            d="M290,0 L1080,0 L1080,180 L250,180 Z"
            fill="#071524"
            stroke="#224259"
            strokeWidth={2}
          />
          {/* 1966 Esplanade hotel / pavilion blocks */}
          <rect x={470} y={-64} width={165} height={64} fill="#0b1c2e" stroke="#284b63" strokeWidth={2} />
          {Array.from({length: 6}).map((_, i) => (
            <rect key={i} x={485 + i * 24} y={-48} width={14} height={18} fill="#ffd98a" opacity={0.34} />
          ))}
          <rect x={655} y={-48} width={140} height={48} fill="#0a1829" stroke="#24445c" strokeWidth={2} />

          {/* Flagpole with subtle red/gold beach pennant */}
          <line x1={420} y1={0} x2={420} y2={-112} stroke="#5d849c" strokeWidth={2.6} />
          <polygon points="420,-110 458,-102 420,-92" fill={RED} opacity={0.78} />
          <polygon points="420,-92 450,-86 420,-79" fill={GOLD} opacity={0.72} />

          {/* Iconic Norfolk Island Pines & Palms along Glenelg Esplanade */}
          <CoastalPalm x={510} y={2} h={172} lean={-14} sway={sway} />
          <CoastalPalm x={595} y={4} h={195} lean={10} sway={sway * 0.8} />
          <NorfolkPine x={695} y={6} h={248} w={92} />
          <NorfolkPine x={810} y={8} h={272} w={102} />
          <CoastalPalm x={905} y={4} h={184} lean={16} sway={sway} />
        </g>
      )}
    </ParallaxLayer>
  );
};

// Vintage 1966 Adelaide MTT Bus (rounded roof, dusk-graded green/cream livery, route box)
const GlenelgBus1966 = ({
  x = 360,
  y = 840,
  s = 1,
  flip = false,
  routeText = '8:45 GLENELG',
  wheelRot = 0,
  headlights = true,
  tailLights = false,
  interiorLit = true,
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
    {/* Ground contact shadow */}
    <ellipse cx={0} cy={10} rx={212} ry={14} fill="#02060d" opacity={0.72} />

    {/* Warm headlight cone projecting forward (right) */}
    {headlights && (
      <polygon points="196,-34 430,-74 430,22 196,-14" fill="url(#nfHeadlight)" opacity={0.85} />
    )}

    {/* Red tail light glow projecting behind (left) */}
    {tailLights && (
      <>
        <circle cx={-198} cy={-32} r={28} fill="url(#nfRedGlow)" />
        <circle cx={-198} cy={-32} r={6} fill={RED} />
      </>
    )}

    {/* Main rounded 1960s bus coach body */}
    <path
      d="M-196,-12 L-196,-116 Q-196,-138 -166,-142 L152,-142 Q188,-140 198,-108 L202,-24 Q202,-10 186,-10 L-184,-10 Q-196,-10 -196,-12 Z"
      fill="#183440"
      stroke="#58899c"
      strokeWidth={3}
    />
    {/* Upper vintage cream band (dusk-graded) */}
    <path
      d="M-194,-68 L-194,-114 Q-194,-136 -166,-140 L152,-140 Q184,-138 194,-108 L197,-68 Z"
      fill="#bfb8a4"
      opacity={0.86}
    />
    {/* Roof crown highlight */}
    <path
      d="M-162,-138 L148,-138"
      fill="none"
      stroke="#e6dfd0"
      strokeWidth={3}
      opacity={0.55}
    />
    {/* Signature gold waist stripe */}
    <rect x={-195} y={-69} width={394} height={7} fill={GOLD} opacity={0.78} />
    <rect x={-195} y={-61} width={394} height={3} fill="#0e222b" />

    {/* Destination rollsign box above windshield */}
    <rect x={82} y={-136} width={92} height={20} rx={3} fill="#0a131f" stroke="#536d82" strokeWidth={1.8} />
    <text
      x={128}
      y={-122}
      textAnchor="middle"
      fontFamily={MONO}
      fontWeight={900}
      fontSize={11}
      fill={GOLD}
      letterSpacing={0.5}
    >
      {routeText}
    </text>

    {/* Passenger side windows (8 bays) */}
    {Array.from({length: 6}).map((_, i) => {
      const wx = -176 + i * 48;
      return (
        <g key={i}>
          <rect
            x={wx}
            y={-118}
            width={40}
            height={42}
            rx={5}
            fill={interiorLit ? '#264354' : '#0b1824'}
            stroke="#365566"
            strokeWidth={2}
          />
          {interiorLit && (
            <rect x={wx + 3} y={-114} width={34} height={18} rx={2} fill="#ffe09e" opacity={0.28} />
          )}
          {/* Small sliding transom bar */}
          <line x1={wx + 2} y1={-106} x2={wx + 38} y2={-106} stroke="#4e7082" strokeWidth={1.5} />
        </g>
      );
    })}

    {/* Front folding passenger door */}
    <rect x={116} y={-118} width={32} height={98} rx={3} fill="#102530" stroke="#5b8496" strokeWidth={2} />
    <line x1={132} y1={-118} x2={132} y2={-20} stroke="#4b7182" strokeWidth={2} />
    <rect x={120} y={-112} width={10} height={40} rx={2} fill="#ffd98a" opacity={0.24} />
    <rect x={135} y={-112} width={10} height={40} rx={2} fill="#ffd98a" opacity={0.24} />

    {/* Swept front windshield */}
    <path
      d="M156,-118 L188,-112 L194,-74 L156,-74 Z"
      fill="#1b3a4d"
      stroke="#6fa0b5"
      strokeWidth={2}
    />
    <line x1={164} y1={-112} x2={182} y2={-80} stroke="#b6dce8" strokeWidth={2.5} opacity={0.35} />

    {/* Front chrome radiator grille & bumper */}
    <rect x={166} y={-50} width={32} height={24} rx={3} fill="#0b1824" stroke="#7aa3b5" strokeWidth={1.8} />
    {[0, 1, 2, 3].map((i) => (
      <line key={i} x1={170} y1={-45 + i * 5.5} x2={194} y2={-45 + i * 5.5} stroke="#8fb4c4" strokeWidth={1.5} />
    ))}
    <rect x={-204} y={-18} width={412} height={11} rx={4} fill="#889ead" stroke="#364a59" strokeWidth={1.8} />

    {/* Headlight lamp lens */}
    <circle cx={196} cy={-27} r={7} fill={headlights ? '#ffeaad' : '#6c8291'} stroke="#3b5363" strokeWidth={2} />
    {/* Rear red tail lamp */}
    <rect x={-200} y={-40} width={7} height={16} rx={2} fill={RED} opacity={tailLights ? 1 : 0.7} />

    {/* Wheel arches & rotating vintage wheels */}
    {[-114, 96].map((wx, idx) => (
      <g key={idx} transform={`translate(${wx},-10)`}>
        <path d="M-34,0 A34,34 0 0 1 34,0 Z" fill="#050b12" />
        <g transform={`rotate(${wheelRot})`}>
          <circle cx={0} cy={4} r={26} fill="#0a1017" stroke="#3f5566" strokeWidth={4} />
          <circle cx={0} cy={4} r={14} fill="#5e7c8c" stroke="#182a36" strokeWidth={2.5} />
          <circle cx={0} cy={4} r={5} fill="#cbd9e0" />
          {[0, 60, 120, 180, 240, 300].map((ang) => (
            <line
              key={ang}
              x1={0}
              y1={4}
              x2={Math.cos((ang * Math.PI) / 180) * 12}
              y2={4 + Math.sin((ang * Math.PI) / 180) * 12}
              stroke="#1e313d"
              strokeWidth={2}
            />
          ))}
        </g>
      </g>
    ))}
  </g>
);

// Clean anatomically correct small child silhouette (strictly 2 arms + 2 legs)
const ChildSilhouette = ({
  x = 0,
  y = 0,
  s = 0.5,
  dress = false,
  armL = 18,
  armR = -18,
  stride = 0,
  fill = '#08131f',
  stroke = 'rgba(173,212,230,0.48)',
}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {/* Two distinct legs */}
    <g transform={`translate(-10,-64) rotate(${stride})`}>
      <rect x={-6.5} y={0} width={13} height={62} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
      <ellipse cx={2} cy={63} rx={10} ry={4.5} fill="#040910" stroke={stroke} strokeWidth={1.6} />
    </g>
    <g transform={`translate(10,-64) rotate(${-stride})`}>
      <rect x={-6.5} y={0} width={13} height={62} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
      <ellipse cx={2} cy={63} rx={10} ry={4.5} fill="#040910" stroke={stroke} strokeWidth={1.6} />
    </g>

    {/* Left arm */}
    <g transform={`translate(-18,-114) rotate(${armL})`}>
      <rect x={-5.5} y={0} width={11} height={46} rx={5.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
      <circle cx={0} cy={48} r={5.5} fill={fill} stroke={stroke} strokeWidth={1.6} />
    </g>

    {/* Right arm */}
    <g transform={`translate(18,-114) rotate(${armR})`}>
      <rect x={-5.5} y={0} width={11} height={46} rx={5.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
      <circle cx={0} cy={48} r={5.5} fill={fill} stroke={stroke} strokeWidth={1.6} />
    </g>

    {/* Torso (dress or summer shorts/shirt) */}
    {dress ? (
      <path d="M-17,-120 Q0,-127 17,-120 L26,-56 L-26,-56 Z" fill={fill} stroke={stroke} strokeWidth={2.2} />
    ) : (
      <path d="M-17,-120 Q0,-126 17,-120 L20,-60 L-20,-60 Z" fill={fill} stroke={stroke} strokeWidth={2.2} />
    )}

    {/* Neck & head */}
    <rect x={-5} y={-132} width={10} height={12} fill={fill} />
    <circle cx={0} cy={-148} r={19} fill={fill} stroke={stroke} strokeWidth={2.2} />
  </g>
);

// Respectful distant group of the three children holding hands (Jane 9, Arnna 7, Grant 4)
const ThreeChildrenHoldingHands = ({x = 360, y = 880, s = 0.52, frame = 0, walking = true, opacity = 1}) => {
  const step = walking ? Math.sin(frame * 0.14) * 11 : 0;
  const bob = walking ? Math.abs(Math.sin(frame * 0.14)) * -2.2 : 0;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${s})`} opacity={opacity}>
      {/* Soft ground shadow */}
      <ellipse cx={4} cy={5} rx={86} ry={10} fill="#030810" opacity={0.5} />
      {/* Jane (9, left, tallest, holding Arnna's hand) */}
      <ChildSilhouette x={-52} y={0} s={1.0} dress armL={16} armR={-46} stride={step} />
      {/* Arnna (7, center, holding Jane's & Grant's hands) */}
      <ChildSilhouette x={6} y={2} s={0.84} dress armL={48} armR={-48} stride={-step * 0.9} />
      {/* Grant (4, right, smallest, holding Arnna's hand) */}
      <ChildSilhouette x={56} y={4} s={0.68} dress={false} armL={46} armR={-16} stride={step * 0.85} />
    </g>
  );
};

// Clean anatomically correct distant tall, thin man silhouette (two arms, two legs, NO suspect names)
const TallManSilhouette = ({x = 460, y = 860, s = 0.68, armL = 12, armR = -14, stride = 0, opacity = 1}) => {
  const fill = '#07111c';
  const stroke = 'rgba(225,29,46,0.58)';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={5} rx={36} ry={8} fill="#02060d" opacity={0.55} />
      {/* Two distinct long lean legs */}
      <g transform={`translate(-11,-102) rotate(${stride})`}>
        <rect x={-7.5} y={0} width={15} height={98} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <ellipse cx={3} cy={100} rx={13} ry={5.5} fill="#03070e" stroke={stroke} strokeWidth={1.8} />
      </g>
      <g transform={`translate(11,-102) rotate(${-stride})`}>
        <rect x={-7.5} y={0} width={15} height={98} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <ellipse cx={3} cy={100} rx={13} ry={5.5} fill="#03070e" stroke={stroke} strokeWidth={1.8} />
      </g>

      {/* Left arm */}
      <g transform={`translate(-22,-176) rotate(${armL})`}>
        <rect x={-6.5} y={0} width={13} height={74} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={76} r={6} fill="#101c2b" stroke={stroke} strokeWidth={1.6} />
      </g>
      {/* Right arm */}
      <g transform={`translate(22,-176) rotate(${armR})`}>
        <rect x={-6.5} y={0} width={13} height={74} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={76} r={6} fill="#101c2b" stroke={stroke} strokeWidth={1.6} />
      </g>

      {/* Tall lean torso */}
      <path d="M-23,-184 Q0,-192 23,-184 L21,-96 L-21,-96 Z" fill={fill} stroke={stroke} strokeWidth={2.4} />

      {/* Narrow head & neck silhouette */}
      <rect x={-5.5} y={-198} width={11} height={15} fill={fill} />
      <ellipse cx={0} cy={-218} rx={17} ry={22} fill={fill} stroke={stroke} strokeWidth={2.4} />
      {/* Subtle hair sweep */}
      <path d="M-16,-226 Q0,-244 16,-228 Q6,-236 -16,-226 Z" fill="#1b2c3d" opacity={0.7} />
    </g>
  );
};

// Clean anatomically correct police/searcher silhouette with torch beam (two arms, two legs)
const SearchOfficerSilhouette = ({
  x = 360,
  y = 900,
  s = 0.6,
  flip = false,
  beamAngle = -8,
  stride = 0,
  opacity = 1,
}) => {
  const fill = '#060f1a';
  const stroke = 'rgba(160,196,219,0.52)';
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
      <ellipse cx={0} cy={5} rx={32} ry={8} fill="#02050a" opacity={0.55} />
      {/* Two distinct legs */}
      <g transform={`translate(-11,-84) rotate(${stride})`}>
        <rect x={-8} y={0} width={16} height={80} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <ellipse cx={3} cy={82} rx={13} ry={5.5} fill="#03070e" stroke={stroke} strokeWidth={1.8} />
      </g>
      <g transform={`translate(11,-84) rotate(${-stride})`}>
        <rect x={-8} y={0} width={16} height={80} rx={6.5} fill={fill} stroke={stroke} strokeWidth={2.2} />
        <ellipse cx={3} cy={82} rx={13} ry={5.5} fill="#03070e" stroke={stroke} strokeWidth={1.8} />
      </g>

      {/* Left arm (relaxed at side) */}
      <g transform={`translate(-22,-146) rotate(${14 - stride * 0.5})`}>
        <rect x={-7} y={0} width={14} height={60} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={62} r={6} fill="#112030" stroke={stroke} strokeWidth={1.5} />
      </g>

      {/* Torso */}
      <path d="M-24,-154 Q0,-162 24,-154 L26,-78 L-26,-78 Z" fill={fill} stroke={stroke} strokeWidth={2.4} />

      {/* Right arm extended holding torch + sweeping beam */}
      <g transform={`translate(22,-144) rotate(${-72 + beamAngle})`}>
        <rect x={-6.5} y={0} width={13} height={58} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={0} cy={60} r={6} fill="#112030" stroke={stroke} strokeWidth={1.5} />
        {/* Vintage flashlight body */}
        <rect x={-6} y={58} width={12} height={24} rx={2} fill="#253b52" stroke={GOLD} strokeWidth={1.5} />
        {/* Torch light cone extending forward along arm axis */}
        <g transform="translate(0,82) rotate(90)">
          <polygon points="0,-6 340,-72 340,72 0,6" fill="url(#nfTorchBeam)" />
          <circle cx={2} cy={0} r={8} fill="#fff2c2" opacity={0.88} />
        </g>
      </g>

      {/* Head & visored police cap */}
      <rect x={-6} y={-168} width={12} height={14} fill={fill} />
      <circle cx={0} cy={-184} r={20} fill={fill} stroke={stroke} strokeWidth={2.4} />
      <path d="M-20,-196 L22,-196 L18,-208 L-16,-208 Z" fill="#0d1d2e" stroke={stroke} strokeWidth={1.8} />
      <line x1={12} y1={-196} x2={30} y2={-194} stroke={stroke} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
};

// FOREGROUND LAYER (1.72x blurred framing + 1.95x coastal sea mist drifting in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'dunes',
  fogOpacity = 0.24,
  fogY = 780,
}) => {
  const fogX1 = -340 + ((frame * 1.28) % 1560);
  const fogX2 = -340 + ((frame * 0.88 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 1.05 + 420) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.92}>
          {mode === 'dunes' && (
            <g>
              {/* Coastal dune banks framing lower edges */}
              <path
                d="M-320,1500 L-320,1040 Q-140,985 -15,1050 Q80,1098 155,1500 Z"
                fill="#030811"
              />
              <path
                d="M1040,1500 L1040,1025 Q860,975 730,1042 Q635,1095 565,1500 Z"
                fill="#030811"
              />
              {/* Swaying coastal dune grass blades */}
              {[-115, -72, -32, 12, 705, 748, 792, 835].map((gx, idx) => {
                const sw = Math.sin(frame * 0.035 + idx) * 10;
                return (
                  <path
                    key={idx}
                    d={`M${gx},1240 Q${gx + sw},${1085 - (idx % 3) * 35} ${gx + sw * 1.7 + (idx % 2 ? 22 : -22)},${940 - (idx % 2) * 55}`}
                    fill="none"
                    stroke="#040b16"
                    strokeWidth={13}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}
          {mode === 'esplanade' && (
            <g>
              {/* Blurred timber jetty pilings & coastal palm fronds at frame edges */}
              <rect x={-110} y={-120} width={74} height={1540} fill="#02060d" opacity={0.78} />
              <rect x={758} y={-120} width={74} height={1540} fill="#02060d" opacity={0.78} />
              <path d="M-320,1500 L-320,1115 L145,1160 L195,1500 Z" fill="#02060d" />
              <path d="M1040,1500 L1040,1105 L580,1160 L530,1500 Z" fill="#02060d" />
            </g>
          )}
          {mode === 'park' && (
            <g>
              {/* Blurred Norfolk pine boughs overhanging top corners & park shrubs below */}
              <path d="M-280,-120 L185,-120 Q85,48 -65,125 L-280,170 Z" fill="#02070f" opacity={0.86} />
              <path d="M1000,-120 L545,-120 Q645,45 795,120 L1000,165 Z" fill="#02070f" opacity={0.86} />
              <path d="M-320,1500 L-320,1045 Q-95,975 95,1095 L170,1500 Z" fill="#02070f" />
              <path d="M1040,1500 L1040,1035 Q820,970 630,1095 L555,1500 Z" fill="#02070f" />
            </g>
          )}
          {mode === 'shop' && (
            <g>
              {/* Blurred streetlamp pole & neighboring Moseley St awning corners */}
              <rect x={-96} y={-120} width={58} height={1540} fill="#02060e" opacity={0.75} />
              <rect x={762} y={-120} width={58} height={1540} fill="#02060e" opacity={0.75} />
              <path d="M-320,1500 L-320,1120 L180,1168 L225,1500 Z" fill="#02060e" />
              <path d="M1040,1500 L1040,1120 L540,1168 L495,1500 Z" fill="#02060e" />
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

      {/* Sea mist crossing in front of subject (1.95x depth) */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#nfFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 124} rx={400} ry={58} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 124} rx={400} ry={58} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
            <ellipse cx={fogX3} cy={fogY - 96} rx={280} ry={34} fill="url(#nfFogBand)" opacity={fogOpacity * 0.6} />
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
// BEAT 1 (0 - 7.1s | frames 0 - 212): HOOK
// Empty beach towels on dusk-blue Glenelg sand, THREE CHILDREN big title,
// three small lines of footprints in wet sand slowly fading under gentle surf.
// Camera: Left-to-right pan (-54 -> +54), gentle upward tilt (+16 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [200, 212], [1, 0], clamp);
  const cam = makeCam(frame, 0, 212, -54, 54, 16, -14, -0.02, 0.09);

  const titleIn = interpolate(frame, [10, 34], [0, 1], clamp);
  const titleScale = interpolate(frame, [10, 38], [1.14, 1], clamp);
  const subIn = interpolate(frame, [36, 62], [0, 1], clamp);

  // Gentle surf washing smoothly over the three sets of footprints
  const tideAdvance = interpolate(frame, [32, 198], [0, 1], clamp);
  const tideY = 775 + Math.sin(frame * 0.04) * 14 + tideAdvance * 72;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={540} orbY={415} orbR={86} mode="dusk" seaY={645} />
        <MidGlenelgCoast cam={cam} frame={frame} horizonY={645} showJetty showPalms />

        {/* Main layer (1.0x): Glenelg dusk shoreline, three fading footprint trails, empty towels */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Wet shoreline slope */}
          <path
            d="M-320,765 Q120,738 410,758 Q740,782 1060,742 L1060,1360 L-320,1360 Z"
            fill="url(#nfSandGrad)"
            stroke="#2f566e"
            strokeWidth={3}
          />
          {/* Darker damp tideline band */}
          <path
            d="M-320,788 Q150,766 420,784 Q730,806 1060,770 L1060,868 Q680,884 340,865 Q40,848 -320,868 Z"
            fill="#0d1e2e"
            opacity={0.72}
          />

          {/* Three small trails of footprints in the sand leading toward the surf, gradually fading */}
          {[
            {baseX: 165, scale: 1.0, fadeDelay: 0},
            {baseX: 252, scale: 0.84, fadeDelay: 14},
            {baseX: 325, scale: 0.68, fadeDelay: 28},
          ].map((trail, tIdx) => (
            <g key={tIdx}>
              {Array.from({length: 8}).map((_, step) => {
                const fx = trail.baseX + step * 11 + (step % 2 ? -6 : 6);
                const fy = 1040 - step * 31;
                const distFromTide = Math.max(0, (fy - tideY) / 160);
                const stepFade =
                  interpolate(frame, [45 + step * 12 + trail.fadeDelay, 175 + trail.fadeDelay], [0.85, 0.1], clamp) *
                  Math.min(1, 0.25 + distFromTide * 0.75);
                return (
                  <g
                    key={step}
                    transform={`translate(${fx},${fy}) rotate(${step % 2 ? -8 : 10}) scale(${trail.scale})`}
                    opacity={stepFade}
                  >
                    <ellipse cx={0} cy={0} rx={5.5} ry={10} fill="#06101a" stroke="#2c4e66" strokeWidth={1} />
                    <circle cx={-3.5} cy={-11.5} r={1.8} fill="#06101a" />
                    <circle cx={0} cy={-12.5} r={1.8} fill="#06101a" />
                    <circle cx={3.5} cy={-11.2} r={1.6} fill="#06101a" />
                  </g>
                );
              })}
            </g>
          ))}

          {/* Gentle translucent tide wash curling over upper footprints */}
          <path
            d={`M-320,${tideY - 26} Q120,${tideY - 40} 380,${tideY - 18} Q720,${tideY + 6} 1060,${tideY - 24} L1060,${tideY + 20} Q700,${tideY + 42} 360,${tideY + 18} Q80,${tideY - 4} -320,${tideY + 16} Z`}
            fill="#346b85"
            opacity={0.32}
          />
          <path
            d={`M-320,${tideY + 14} Q100,${tideY - 2} 370,${tideY + 18} Q710,${tideY + 40} 1060,${tideY + 16}`}
            fill="none"
            stroke="#c5e3ed"
            strokeWidth={3.5}
            opacity={0.46}
          />

          {/* Empty Beach Towel 1 (left-center, striped cream/red/gold graded dusk-blue) */}
          <g transform="translate(238,996) rotate(-5)">
            <polygon points="-118,-38 112,-50 132,38 -108,52" fill="#050d16" opacity={0.62} />
            <polygon points="-122,-42 108,-54 128,32 -112,46" fill="#a8b4bd" stroke="#4f6c80" strokeWidth={2.5} />
            {/* Vintage horizontal dusk stripes */}
            <polygon points="-116,-24 112,-36 116,-20 -114,-8" fill="#8f2936" opacity={0.78} />
            <polygon points="-113,-2 117,-14 121,4 -111,16" fill="#214d63" opacity={0.85} />
            <polygon points="-110,20 122,8 126,22 -108,34" fill="#c79e42" opacity={0.72} />
            {/* Subtle cloth fold crease */}
            <path d="M-24,-46 Q-8,0 -18,41" fill="none" stroke="#182a38" strokeWidth={2.5} opacity={0.4} />
            {/* Fringes along towel ends */}
            {[-34, -22, -10, 2, 14, 26, 38].map((fy, idx) => (
              <line key={idx} x1={-124} y1={fy} x2={-136} y2={fy + 2} stroke="#8ea0ad" strokeWidth={2} opacity={0.7} />
            ))}
          </g>

          {/* Empty Beach Towel 2 (right-center, blue-teal and cream coastal stripes) */}
          <g transform="translate(508,975) rotate(6)">
            <polygon points="-108,-36 104,-42 118,36 -104,44" fill="#050d16" opacity={0.62} />
            <polygon points="-112,-40 100,-46 114,32 -108,40" fill="#9fb0bd" stroke="#4c6b80" strokeWidth={2.5} />
            {[-28, -12, 4, 20].map((sy, idx) => (
              <polygon
                key={idx}
                points={`-108,${sy} 102,${sy - 5} 105,${sy + 4} -106,${sy + 9}`}
                fill="#1d4c66"
                opacity={0.82}
              />
            ))}
            <path d="M18,-42 Q32,-4 22,34" fill="none" stroke="#122433" strokeWidth={2.4} opacity={0.36} />
          </g>

          {/* Woven wicker beach basket sitting between the empty towels */}
          <g transform="translate(385,952)">
            <ellipse cx={0} cy={22} rx={42} ry={12} fill="#03080f" opacity={0.65} />
            <path
              d="M-34,-12 L34,-12 L26,22 Q0,28 -26,22 Z"
              fill="#6e6552"
              stroke="#333025"
              strokeWidth={2.5}
            />
            <path d="M-20,-12 C-20,-42 20,-42 20,-12" fill="none" stroke="#8a7f67" strokeWidth={4.5} />
            {[-2, 8, 16].map((by, idx) => (
              <line key={idx} x1={-30 + idx * 2} y1={by} x2={30 - idx * 2} y2={by} stroke="#474133" strokeWidth={2} />
            ))}
          </g>

          {/* Small pair of abandoned sandals near towel */}
          <g transform="translate(454,918) rotate(-18)" opacity={0.85}>
            <ellipse cx={-10} cy={0} rx={6} ry={14} fill="#182a3b" stroke="#5c7e94" strokeWidth={1.6} />
            <ellipse cx={10} cy={5} rx={6} ry={14} fill="#182a3b" stroke="#5c7e94" strokeWidth={1.6} />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="dunes" fogOpacity={0.26} fogY={800} />

        <DateStamp line1="JAN 26, 1966" line2="GLENELG BEACH • ADELAIDE" />

        {/* Big Title: THREE CHILDREN */}
        <g transform={`translate(360,290) scale(${titleScale}) translate(-360,-290)`} opacity={titleIn}>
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
            THREE CHILDREN
          </text>
        </g>
        <text
          x={360}
          y={338}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={24}
          letterSpacing={3}
          fill={CREAM}
          opacity={subIn}
        >
          AUSTRALIA DAY • NEVER CAME HOME
        </text>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (6.5 - 29.4s | frames 196 - 882): BUS & GLENELG BEACH
// 1966 bus arriving Glenelg, jetty, heatwave sun (dusk-blue graded),
// DateStamp 26 JANUARY 1966 / GLENELG BEACH, name cards JANE 9 / ARNNA 7 / GRANT 4,
// framed beaumont-sim.jpg photo card mid-beat, text HOME BY THE NOON BUS.
// Camera: Right-to-left pan (+56 -> -56), downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2BusBeach = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 196, 210, 870, 882);
  const cam = makeCam(frame, 196, 882, 56, -56, -12, 14, 0, 0.08);

  // 1966 bus arriving along Glenelg Esplanade and pulling up to stop
  const busT = interpolate(frame, [205, 420], [0, 1], clamp);
  const busEase = 1 - Math.pow(1 - busT, 2.4);
  const busX = interpolate(busEase, [0, 1], [-220, 355], clamp);
  const wheelRot = busEase * 520;

  // Small distant silhouettes of the three children holding hands walking peacefully along esplanade
  const kidsIn = interpolate(frame, [405, 440], [0, 1], clamp);
  const kidsX = interpolate(frame, [410, 840], [185, 515], clamp);

  // Name cards: JANE 9 (f415), ARNNA 7 (f470), GRANT 4 (f505), fading out neatly as photo enters
  const namesFadeOut = interpolate(frame, [575, 600], [1, 0], clamp);
  const janeIn = interpolate(frame, [412, 434], [0, 1], clamp) * namesFadeOut;
  const arnnaIn = interpolate(frame, [468, 490], [0, 1], clamp) * namesFadeOut;
  const grantIn = interpolate(frame, [500, 522], [0, 1], clamp) * namesFadeOut;

  // Framed vintage photo card (beaumont-sim.jpg) mid-beat (f585 - f790)
  const photoOp = fadeWin(frame, 585, 610, 770, 796);
  const photoZoom = 1.02 + interpolate(frame, [585, 796], [0, 0.08], clamp);
  const photoPanY = interpolate(frame, [585, 796], [-8, 10], clamp);

  // Heatwave badge early (f295 - f400) & HOME BY THE NOON BUS (f636 - f872)
  const heatIn = fadeWin(frame, 296, 318, 392, 412);
  const noonTextIn = interpolate(frame, [638, 664], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={555} orbY={255} orbR={64} mode="heatwave" seaY={705} />
        <MidGlenelgCoast cam={cam} frame={frame} horizonY={705} showJetty showPalms />

        {/* Main layer (1.0x): Glenelg Esplanade roadway, bus stop post, 1966 bus & distant silhouettes */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Beachfront promenade & esplanade seawall */}
          <rect x={-320} y={785} width={1380} height={64} fill="#122738" stroke="#325870" strokeWidth={2.5} />
          {/* Promenade timber railings */}
          <line x1={-320} y1={772} x2={1060} y2={772} stroke="#4e7891" strokeWidth={3} />
          {Array.from({length: 24}).map((_, i) => (
            <line key={i} x1={-280 + i * 58} y1={772} x2={-280 + i * 58} y2={790} stroke="#365c73" strokeWidth={2.5} />
          ))}

          {/* Dusk Esplanade roadway */}
          <rect x={-320} y={848} width={1380} height={480} fill="url(#nfRoadGrad)" />
          <line x1={-320} y1={850} x2={1060} y2={850} stroke="#416780" strokeWidth={3} />
          <line
            x1={-320}
            y1={925}
            x2={1060}
            y2={925}
            stroke={GOLD}
            strokeWidth={4}
            strokeDasharray="36 28"
            opacity={0.36}
          />

          {/* Vintage Esplanade streetlamps */}
          {[95, 625].map((lx, idx) => (
            <g key={idx} transform={`translate(${lx},848)`}>
              <rect x={-4} y={-235} width={8} height={235} fill="#0e1e2e" stroke="#36566e" strokeWidth={1.8} />
              <path d="M0,-235 Q24,-250 42,-232" fill="none" stroke="#496f87" strokeWidth={4} />
              <circle cx={42} cy={-228} r={54} fill="url(#nfLampPool)" opacity={0.75} />
              <circle cx={42} cy={-228} r={6} fill="#ffe49e" />
            </g>
          ))}

          {/* 1966 Bus arriving at Glenelg */}
          <GlenelgBus1966
            x={busX}
            y={905}
            s={1.04}
            routeText="8:45 GLENELG"
            wheelRot={wheelRot}
            headlights
          />

          {/* Three small distant children silhouettes holding hands walking along promenade */}
          <ThreeChildrenHoldingHands
            x={kidsX}
            y={836}
            s={0.44}
            frame={frame}
            walking
            opacity={kidsIn}
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="esplanade" fogOpacity={0.22} fogY={825} />

        <DateStamp line1="26 JANUARY 1966" line2="GLENELG BEACH" />

        {/* Sub-beat A: Adelaide Heatwave callout */}
        <g opacity={heatIn}>
          <BigText y={248} text="SCORCHING HEATWAVE" size={38} color={GOLD} />
          <BigText y={296} text="ADELAIDE • SOMERTON PARK" size={28} color={CREAM} />
        </g>

        {/* Sub-beat B: Three archival Name Cards (JANE 9 / ARNNA 7 / GRANT 4) */}
        <g transform={`translate(0,${floatY})`}>
          {[
            {name: 'JANE', age: '9', x: 142, sub: 'ELDEST', opCard: janeIn},
            {name: 'ARNNA', age: '7', x: 360, sub: 'MIDDLE', opCard: arnnaIn},
            {name: 'GRANT', age: '4', x: 578, sub: 'YOUNGEST', opCard: grantIn},
          ].map((c, idx) => (
            <g
              key={idx}
              transform={`translate(${c.x},445) rotate(${idx === 0 ? -1.8 : idx === 2 ? 1.8 : 0})`}
              opacity={c.opCard}
            >
              <rect x={-94} y={-92} width={196} height={192} rx={8} fill="#02060d" opacity={0.72} />
              <rect x={-98} y={-96} width={196} height={192} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
              <rect x={-98} y={-96} width={196} height={36} rx={3} fill="#102233" />
              <text x={0} y={-72} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={GOLD} letterSpacing={2}>
                {c.sub}
              </text>
              <text x={0} y={-10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill="#122030" letterSpacing={2}>
                {c.name}
              </text>
              <line x1={-68} y1={10} x2={68} y2={10} stroke="#b8ae9c" strokeWidth={2} />
              <text x={0} y={62} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={48} fill={RED}>
                {c.age}
              </text>
              <text x={0} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#505c6b" letterSpacing={2}>
                YEARS OLD
              </text>
            </g>
          ))}
        </g>

        {/* Sub-beat C: HOME BY THE NOON BUS */}
        <BigText y={248} text="HOME BY THE NOON BUS" size={38} color={GOLD} opacity={noonTextIn} />

        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (beaumont-sim.jpg, cream border, NO simulation label) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 310,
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
              src={staticFile('beaumont-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 62%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
                filter: 'saturate(0.84) contrast(1.04) brightness(0.92)',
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
            GLENELG BEACH • 26 JAN 1966
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Rotary Park Lawn Sprinkler with gentle dotted spray arcs (smooth sin motion, zero flicker)
const RotarySprinkler = ({x, y, frame, phase = 0}) => {
  const sweep = Math.sin(frame * 0.08 + phase);
  const spread = 68 + sweep * 14;
  return (
    <g transform={`translate(${x},${y})`}>
      <ellipse cx={0} cy={3} rx={16} ry={4.5} fill="#040d14" opacity={0.7} />
      <rect x={-3} y={-14} width={6} height={15} fill="#5e879c" />
      <line x1={-12} y1={-14} x2={12} y2={-14} stroke="#8fb8cc" strokeWidth={3} strokeLinecap="round" />
      {/* Left & right water spray arcs */}
      {[-1, 1].map((dir) => (
        <g key={dir}>
          <path
            d={`M0,-15 Q${dir * spread * 0.55},-68 ${dir * spread},6`}
            fill="none"
            stroke="#a8d8eb"
            strokeWidth={2.4}
            strokeDasharray="6 9"
            strokeDashoffset={-frame * 1.4}
            opacity={0.58}
          />
          <path
            d={`M0,-15 Q${dir * spread * 0.42},-46 ${dir * spread * 0.72},4`}
            fill="none"
            stroke="#d4f0fa"
            strokeWidth={1.8}
            strokeDasharray="4 10"
            strokeDashoffset={-frame * 1.1}
            opacity={0.44}
          />
        </g>
      ))}
    </g>
  );
};

// ============================================================================
// BEAT 3 (28.9 - 48.4s | frames 866 - 1452): TALL MAN AT COLLEY RESERVE + WENZEL'S CAKE SHOP
// Part A (866-1095): Colley Reserve sprinklers lawn, distant tall thin man silhouette with
// three small children silhouettes holding hands nearby (respectful, NO suspect names).
// Part B (1075-1452): Wenzel's Cake Shop storefront on Moseley Street, one-pound note card,
// text A ONE-POUND NOTE.
// Camera: Diagonal push-in Left-to-Right (-38 -> +44), upward tilt (+18 -> -16), dolly-in (-0.03 -> +0.10)
// ============================================================================
const Scene3ColleyAndBakery = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 866, 880, 1440, 1452);
  const cam = makeCam(frame, 866, 1452, -38, 44, 18, -16, -0.03, 0.1);

  // Internal smooth crossfade between Part A (Colley Reserve) and Part B (Wenzel's Cake Shop)
  const colleyOp = interpolate(frame, [1065, 1098], [1, 0], clamp);
  const bakeryOp = interpolate(frame, [1060, 1096], [0, 1], clamp);

  // One-Pound Note archival card entering when narration mentions "paying with a one-pound note" (~f1240)
  const noteCardIn = interpolate(frame, [1230, 1258], [0, 1], clamp);
  const noteCardY = interpolate(frame, [1230, 1264], [528, 476], clamp) + Math.sin(frame * 0.045) * 3;
  const noteStampIn = interpolate(frame, [1302, 1326], [0, 1], clamp);
  const noteStampScale = interpolate(frame, [1302, 1328], [1.42, 1], clamp);

  const witnessBadgeIn = fadeWin(frame, 892, 916, 1052, 1076);
  const poundTextIn = interpolate(frame, [1246, 1272], [0, 1], clamp);
  const sway = Math.sin(frame * 0.032) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={565} orbY={210} orbR={50} mode="dusk" seaY={720} />

        {/* ==================== PART A: COLLEY RESERVE ==================== */}
        {frame < 1106 && (
          <g opacity={colleyOp}>
            {/* Mid layer (0.45x): Colley Reserve Norfolk pines, historic rotunda & esplanade horizon */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <rect x={-320} y={720} width={1380} height={640} fill="#081d26" />
              {/* Distant Colley Reserve park rotunda / bandstand */}
              <g transform="translate(530,735)">
                <rect x={-72} y={-22} width={144} height={24} fill="#0c2430" stroke="#2f5a70" strokeWidth={2} />
                {[-56, -28, 0, 28, 56].map((rx, idx) => (
                  <rect key={idx} x={rx - 3} y={-88} width={6} height={66} fill="#143345" />
                ))}
                <polygon points="-86,-86 0,-128 86,-86" fill="#102b3b" stroke="#45758f" strokeWidth={2.5} />
                <line x1={0} y1={-128} x2={0} y2={-150} stroke="#72a2ba" strokeWidth={2.5} />
                <circle cx={0} cy={-56} r={46} fill="url(#nfLampPool)" opacity={0.55} />
              </g>
              {/* Iconic Norfolk Island pines & palms ringing Colley Reserve */}
              <NorfolkPine x={-80} y={752} h={275} w={106} />
              <NorfolkPine x={75} y={748} h={240} w={92} />
              <CoastalPalm x={220} y={744} h={195} lean={-12} sway={sway} />
              <NorfolkPine x={350} y={746} h={228} w={88} />
              <CoastalPalm x={685} y={752} h={205} lean={14} sway={sway} />
              <NorfolkPine x={815} y={755} h={265} w={98} />
            </ParallaxLayer>

            {/* Main layer (1.0x): Colley Reserve lawn, rotary sprinklers, distant tall thin man & three small children */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              {/* Sweeping dusk-teal reserve lawn */}
              <path
                d="M-320,762 Q180,738 460,758 Q780,776 1060,746 L1060,1360 L-320,1360 Z"
                fill="url(#nfLawnGrad)"
                stroke="#275263"
                strokeWidth={3}
              />
              {/* Curved park footpath */}
              <path
                d="M-320,975 Q180,910 420,948 Q680,986 1060,925 L1060,995 Q680,1045 410,1008 Q160,970 -320,1035 Z"
                fill="#112633"
                opacity={0.78}
              />

              {/* Wooden park bench on left */}
              <g transform="translate(105,848)">
                <rect x={-52} y={-24} width={104} height={9} rx={2} fill="#193342" stroke="#456e82" strokeWidth={1.8} />
                <rect x={-52} y={-11} width={104} height={9} rx={2} fill="#193342" stroke="#456e82" strokeWidth={1.8} />
                <rect x={-44} y={-2} width={8} height={24} fill="#0a1824" />
                <rect x={36} y={-2} width={8} height={24} fill="#0a1824" />
              </g>

              {/* Park lamp post casting soft dusk glow */}
              <g transform="translate(275,805)">
                <rect x={-3.5} y={-195} width={7} height={195} fill="#0c1c29" stroke="#365c73" strokeWidth={1.6} />
                <circle cx={0} cy={-202} r={66} fill="url(#nfLampPool)" opacity={0.75} />
                <circle cx={0} cy={-202} r={7} fill="#ffe49e" />
              </g>

              {/* Rotary lawn sprinklers spraying gentle water arcs */}
              <RotarySprinkler x={208} y={892} frame={frame} phase={0} />
              <RotarySprinkler x={548} y={880} frame={frame} phase={1.9} />

              {/* Distant tall, thin man silhouette (respectful distance, NO suspect names) */}
              <TallManSilhouette x={468} y={856} s={0.62} armL={10} armR={-12} />

              {/* Three small distant children silhouettes holding hands nearby on lawn */}
              <ThreeChildrenHoldingHands x={330} y={864} s={0.44} frame={frame} walking={false} />
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="park" fogOpacity={0.22} fogY={815} />
            <DateStamp line1="COLLEY RESERVE" line2="NEAR GLENELG JETTY • 1966" />
            <g opacity={witnessBadgeIn}>
              <BigText y={246} text="SEEN NEAR THE SPRINKLERS" size={36} color={CREAM} />
              <BigText y={294} text="A TALL, THIN STRANGER" size={34} color={GOLD} />
            </g>
          </g>
        )}

        {/* ==================== PART B: WENZEL'S CAKE SHOP ==================== */}
        {frame >= 1054 && (
          <g opacity={bakeryOp}>
            {/* Mid layer (0.45x): Moseley Street 1966 high-street rooftops & distant coastal sky */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <rect x={-320} y={640} width={1380} height={740} fill="#081421" />
              {/* Neighboring Moseley Street shop parapets */}
              <rect x={-260} y={480} width={340} height={420} fill="#0b1a29" stroke="#223e54" strokeWidth={2.5} />
              <rect x={645} y={495} width={380} height={405} fill="#0b1a29" stroke="#223e54" strokeWidth={2.5} />
              {/* Distant Norfolk pine tips behind shops */}
              <NorfolkPine x={-120} y={540} h={210} w={84} />
              <NorfolkPine x={820} y={545} h={220} w={86} />
            </ParallaxLayer>

            {/* Main layer (1.0x): Wenzel's Cake Shop vintage 1966 storefront on Moseley Street */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              {/* Moseley Street footpath & dusk curb */}
              <rect x={-320} y={928} width={1380} height={440} fill="url(#nfRoadGrad)" />
              <rect x={-320} y={928} width={1380} height={58} fill="#142636" stroke="#36576e" strokeWidth={2.5} />
              {/* Warm amber light spilling out of cake shop onto footpath */}
              <polygon points="150,928 570,928 655,1085 65,1085" fill="#ffd478" opacity={0.14} />

              {/* Wenzel's Cake Shop Facade */}
              <g transform="translate(360,720)">
                {/* Upper brick & parapet facade */}
                <rect x={-258} y={-232} width={516} height={442} fill="#102133" stroke="#3a5e78" strokeWidth={3.5} />
                {/* Classic stepped 1960s shop parapet cornice */}
                <rect x={-270} y={-246} width={540} height={24} rx={3} fill="#1a344a" stroke="#537f9c" strokeWidth={2.5} />

                {/* Vintage Sign Fascia Board */}
                <rect x={-242} y={-208} width={484} height={64} rx={4} fill="#091524" stroke={GOLD} strokeWidth={3} />
                <text
                  x={0}
                  y={-172}
                  textAnchor="middle"
                  fontFamily={MONO}
                  fontWeight={900}
                  fontSize={28}
                  fill={CREAM}
                  letterSpacing={2.5}
                >
                  WENZEL&apos;S CAKE SHOP
                </text>
                <text
                  x={0}
                  y={-151}
                  textAnchor="middle"
                  fontFamily={MONO}
                  fontWeight={700}
                  fontSize={14}
                  fill={GOLD}
                  letterSpacing={3}
                >
                  PASTIES • MEAT PIES • MOSELEY ST
                </text>

                {/* Striped Dusk-Graded Canvas Awning */}
                <polygon points="-266,-132 266,-132 288,-76 -288,-76" fill="#17384d" stroke="#52829c" strokeWidth={2.5} />
                {Array.from({length: 9}).map((_, i) => (
                  <polygon
                    key={i}
                    points={`${-254 + i * 58},-132 ${-226 + i * 58},-132 ${-240 + i * 58},-76 ${-272 + i * 58},-76`}
                    fill={i % 2 === 0 ? '#8c2634' : CREAM}
                    opacity={i % 2 === 0 ? 0.72 : 0.44}
                  />
                ))}
                {/* Scalloped awning edge */}
                <rect x={-288} y={-76} width={576} height={10} fill="#0c1e2e" />

                {/* Large Glowing Bakery Display Window (left/center) */}
                <rect x={-232} y={-52} width={302} height={198} rx={4} fill="url(#nfShopGlow)" stroke="#5b8199" strokeWidth={4} />
                {/* Interior bakery shelves with pasties & meat pies */}
                <line x1={-224} y1={24} x2={62} y2={24} stroke="#36281c" strokeWidth={5} />
                <line x1={-224} y1={84} x2={62} y2={84} stroke="#36281c" strokeWidth={5} />
                {/* Pasties & pies on upper shelf */}
                {[-188, -138, -88, -38, 12].map((px, idx) => (
                  <g key={idx} transform={`translate(${px},16)`}>
                    <path d="M-18,6 Q0,-16 18,6 Z" fill="#b87e3c" stroke="#472d14" strokeWidth={2} />
                    <ellipse cx={0} cy={7} rx={20} ry={4} fill="#5e4327" />
                  </g>
                ))}
                {/* Meat pies & tiered cake on lower shelf */}
                {[-184, -124, -64, -4].map((px, idx) => (
                  <g key={idx} transform={`translate(${px},76)`}>
                    <rect x={-18} y={-10} width={36} height={16} rx={3} fill="#9e6730" stroke="#422911" strokeWidth={2} />
                    <ellipse cx={0} cy={-10} rx={18} ry={5} fill="#cf9551" />
                  </g>
                ))}
                {/* Window glass reflection stripes */}
                <line x1={-196} y1={-40} x2={-146} y2={132} stroke="#fff2d6" strokeWidth={8} opacity={0.14} />
                <line x1={-168} y1={-40} x2={-118} y2={132} stroke="#fff2d6" strokeWidth={4} opacity={0.12} />

                {/* Recessed Bakery Door (right side) */}
                <rect x={92} y={-52} width={140} height={260} rx={3} fill="#0c1d2e" stroke="#5b8199" strokeWidth={4} />
                <rect x={108} y={-34} width={108} height={144} rx={2} fill="url(#nfShopGlow)" opacity={0.78} />
                {/* Hanging OPEN sign */}
                <rect x={134} y={14} width={56} height={24} rx={3} fill="#102030" stroke={CREAM} strokeWidth={1.8} />
                <text x={162} y={31} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={GOLD}>
                  OPEN
                </text>
                {/* Brass door handle */}
                <rect x={102} y={118} width={8} height={28} rx={3} fill={GOLD} />
                {/* Lower tiled kickplate under display window */}
                <rect x={-232} y={152} width={302} height={56} fill="#142d40" stroke="#3c627a" strokeWidth={2.5} />
              </g>
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="shop" fogOpacity={0.2} fogY={830} />

            {/* Archival 1966 Australian One-Pound Note Card */}
            <g transform={`translate(360,${noteCardY}) rotate(-1.6)`} opacity={noteCardIn}>
              <rect x={-284} y={-136} width={584} height={288} rx={12} fill="#02060d" opacity={0.78} />
              {/* Vintage green-cream Australian £1 banknote */}
              <rect x={-292} y={-144} width={584} height={288} rx={8} fill="#d8dbc8" stroke="#2d4a3a" strokeWidth={5} />
              <rect x={-276} y={-128} width={552} height={256} rx={4} fill="#e6e7d8" stroke="#456b56" strokeWidth={2.5} strokeDasharray="8 4" />

              {/* Decorative corner £1 medallions */}
              {[
                [-238, -90],
                [238, -90],
                [-238, 90],
                [238, 90],
              ].map(([mx, my], idx) => (
                <g key={idx} transform={`translate(${mx},${my})`}>
                  <circle r={28} fill="#2d523f" stroke="#d8dbc8" strokeWidth={2} />
                  <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={CREAM}>
                    £1
                  </text>
                </g>
              ))}

              {/* Banknote header */}
              <text x={0} y={-90} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill="#1d382a" letterSpacing={2.5}>
                COMMONWEALTH OF AUSTRALIA
              </text>
              <line x1={-190} y1={-76} x2={190} y2={-76} stroke="#4b705c" strokeWidth={2} />

              {/* Center denomination */}
              <text x={0} y={-10} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={54} fill="#1b3b2b" letterSpacing={3}>
                ONE POUND
              </text>
              <text x={0} y={32} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill="#365745" letterSpacing={2}>
                LEGAL TENDER • JANUARY 1966
              </text>

              {/* Serial number */}
              <text x={-180} y={98} fontFamily={MONO} fontWeight={900} fontSize={18} fill="#7a242c" letterSpacing={2}>
                HG/41 384920
              </text>
              <text x={180} y={98} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#365745">
                PASTIES &amp; MEAT PIE
              </text>

              {/* Red evidence stamp */}
              <g transform={`translate(0,48) rotate(-8) scale(${noteStampScale})`} opacity={noteStampIn}>
                <rect x={-210} y={-28} width={420} height={54} rx={6} fill="#e6e7d8" fillOpacity={0.82} stroke={RED} strokeWidth={5} />
                <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={RED} letterSpacing={2.5}>
                  NOT FROM THEIR MOTHER
                </text>
              </g>
            </g>

            <DateStamp line1="WENZEL'S CAKE SHOP" line2="MOSELEY STREET • GLENELG" />
            <BigText y={246} text="A ONE-POUND NOTE" size={44} color={GOLD} opacity={poundTextIn} />
          </g>
        )}

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (47.9 - 61.7s | frames 1436 - 1852): MISSED BUS & COASTAL DUNES SEARCH
// Part A (1436-1605): Bus stop clock noon -> two o'clock, empty bus pulling away.
// Part B (1580-1852): Search lines of police torches sweeping over dunes at dusk/night,
// text NO TRACE.
// Camera: Wide tracking Right-to-Left (+58 -> -58), downward settle (-16 -> +16), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene4MissedBusSearch = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1436, 1450, 1840, 1852);
  const cam = makeCam(frame, 1436, 1852, 58, -58, -16, 16, 0.07, -0.02);

  // Smooth transition from Bus Stop (Part A) to Coastal Dunes Search (Part B)
  const busStopOp = interpolate(frame, [1575, 1608], [1, 0], clamp);
  const searchOp = interpolate(frame, [1572, 1606], [0, 1], clamp);

  // Analog clock sweeps cleanly from 12:00 (noon) to 2:00 (two o'clock)
  const clockSweep = interpolate(frame, [1458, 1528], [0, 1], clamp);
  const hourAngle = clockSweep * 60; // 12 o'clock (0 deg) -> 2 o'clock (60 deg)
  const minAngle = clockSweep * 720; // 2 full revolutions
  const isTwo = frame >= 1506;

  // Empty 1966 bus pulling away from curb into the right dusk mist
  const busLeaveT = interpolate(frame, [1448, 1595], [0, 1], clamp);
  const busLeaveX = 395 + Math.pow(busLeaveT, 1.5) * 610;
  const busWheelRot = busLeaveT * 620;

  // Search lines text
  const searchTitleOp = fadeWin(frame, 1604, 1626, 1700, 1720);
  const noTraceIn = interpolate(frame, [1710, 1736], [0, 1], clamp);
  const noTraceScale = interpolate(frame, [1710, 1740], [1.14, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer
          cam={cam}
          frame={frame}
          orbX={555}
          orbY={190}
          orbR={46}
          mode={frame < 1590 ? 'dusk' : 'night'}
          seaY={690}
          showGulls={frame < 1590}
        />

        {/* ==================== PART A: MISSED BUS & CLOCK ==================== */}
        {frame < 1614 && (
          <g opacity={busStopOp}>
            <MidGlenelgCoast cam={cam} frame={frame} horizonY={690} showJetty={false} showPalms />

            {/* Main layer (1.0x): Empty Glenelg bus stop shelter & empty bus pulling away */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              <rect x={-320} y={842} width={1380} height={490} fill="url(#nfRoadGrad)" />
              <line x1={-320} y1={844} x2={1060} y2={844} stroke="#3d6178" strokeWidth={3} />
              <line x1={-320} y1={932} x2={1060} y2={932} stroke={GOLD} strokeWidth={4} strokeDasharray="34 26" opacity={0.32} />

              {/* Empty 1966 coastal bus shelter (left) */}
              <g transform="translate(175,844)">
                {/* Timber & glass shelter */}
                <rect x={-125} y={-158} width={250} height={14} rx={2} fill="#1a3447" stroke="#4f7c96" strokeWidth={2.2} />
                <rect x={-114} y={-144} width={10} height={144} fill="#102230" />
                <rect x={104} y={-144} width={10} height={144} fill="#102230" />
                <rect x={-104} y={-140} width={208} height={96} fill="#163042" opacity={0.48} stroke="#3f6a82" strokeWidth={2} />
                {/* Empty wooden bench */}
                <rect x={-88} y={-36} width={176} height={10} rx={2} fill="#2b495c" stroke="#5b849c" strokeWidth={1.8} />
                <rect x={-76} y={-26} width={8} height={26} fill="#0c1926" />
                <rect x={68} y={-26} width={8} height={26} fill="#0c1926" />
                {/* Shelter overhead lamp */}
                <circle cx={0} cy={-136} r={58} fill="url(#nfLampPool)" opacity={0.7} />
                <circle cx={0} cy={-138} r={5} fill="#ffe49e" />
              </g>

              {/* Vintage BUS STOP sign post */}
              <g transform="translate(330,844)">
                <rect x={-3.5} y={-188} width={7} height={188} fill="#182e40" stroke="#4a7087" strokeWidth={1.5} />
                <rect x={-36} y={-224} width={72} height={42} rx={5} fill={RED} stroke={CREAM} strokeWidth={2.5} />
                <text x={0} y={-205} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={CREAM}>
                  BUS
                </text>
                <text x={0} y={-189} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={GOLD}>
                  STOP
                </text>
              </g>

              {/* Empty vintage bus pulling away with red tail lights */}
              <GlenelgBus1966
                x={busLeaveX}
                y={908}
                s={1.04}
                routeText="SOMERTON PK"
                wheelRot={busWheelRot}
                headlights
                tailLights
                interiorLit={false}
              />
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="esplanade" fogOpacity={0.22} fogY={825} />

            {/* Archival Analog Clock Card (Noon -> 2:00 PM) */}
            <g transform="translate(360,442)">
              <circle cx={6} cy={8} r={138} fill="#02060d" opacity={0.72} />
              <circle cx={0} cy={0} r={138} fill="#0f2133" stroke={GOLD} strokeWidth={6} />
              <circle cx={0} cy={0} r={122} fill={CREAM} stroke="#2a3d4f" strokeWidth={3} />

              {/* 12 hour markers */}
              {Array.from({length: 12}).map((_, i) => {
                const ang = ((i * 30 - 90) * Math.PI) / 180;
                const r1 = i % 3 === 0 ? 94 : 102;
                const r2 = 114;
                return (
                  <line
                    key={i}
                    x1={Math.cos(ang) * r1}
                    y1={Math.sin(ang) * r1}
                    x2={Math.cos(ang) * r2}
                    y2={Math.sin(ang) * r2}
                    stroke="#142230"
                    strokeWidth={i % 3 === 0 ? 5 : 2.5}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* 12, 2, 3, 6, 9 dial labels */}
              <text x={0} y={-68} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill="#142230">12</text>
              <text x={72} y={-36} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={isTwo ? RED : '#4b5a69'}>2</text>
              <text x={82} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill="#142230">3</text>
              <text x={0} y={86} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill="#142230">6</text>
              <text x={-82} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill="#142230">9</text>

              {/* Hour hand */}
              <g transform={`rotate(${hourAngle})`}>
                <line x1={0} y1={12} x2={0} y2={-66} stroke="#111d29" strokeWidth={8} strokeLinecap="round" />
              </g>
              {/* Minute hand */}
              <g transform={`rotate(${minAngle})`}>
                <line x1={0} y1={16} x2={0} y2={-96} stroke={RED} strokeWidth={5} strokeLinecap="round" />
              </g>
              <circle cx={0} cy={0} r={9} fill="#111d29" stroke={GOLD} strokeWidth={2.5} />

              {/* Status pill beneath clock */}
              <g transform="translate(0,176)">
                <rect x={-196} y={-28} width={392} height={54} rx={8} fill="#0c1a29" stroke={RED} strokeWidth={3.5} />
                <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={isTwo ? RED : GOLD} letterSpacing={2.5}>
                  {isTwo ? '2:00 PM BUS • MISSED' : '12:00 PM BUS • MISSED'}
                </text>
              </g>
            </g>

            <DateStamp line1="12:00 PM → 2:00 PM" line2="REPORTED MISSING" />
          </g>
        )}

        {/* ==================== PART B: COASTAL DUNES SEARCH ==================== */}
        {frame >= 1566 && (
          <g opacity={searchOp}>
            {/* Mid layer (0.45x): Rolling night sand dunes & distant search line */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <path
                d="M-320,765 Q-60,680 185,735 Q430,785 685,705 Q880,655 1060,720 L1060,1360 L-320,1360 Z"
                fill="#071321"
                stroke="#1d384f"
                strokeWidth={2.5}
              />
              {/* Distant ridge line of tiny search torch glints */}
              {[-40, 75, 190, 315, 440, 565, 680].map((tx, idx) => {
                const ty = 725 + Math.sin(idx * 1.3) * 18;
                const ang = Math.sin(frame * 0.05 + idx * 1.1) * 12;
                return (
                  <g key={idx} transform={`translate(${tx},${ty}) rotate(${ang})`}>
                    <polygon points="0,0 135,-24 135,24" fill="url(#nfTorchBeam)" opacity={0.34} />
                    <circle cx={0} cy={0} r={3.5} fill="#ffe9a6" opacity={0.85} />
                  </g>
                );
              })}
            </ParallaxLayer>

            {/* Main layer (1.0x): Closer coastal dunes & police search line sweeping torches */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              <path
                d="M-320,840 Q80,775 340,835 Q620,895 1060,810 L1060,1360 L-320,1360 Z"
                fill="#050d17"
                stroke="#214059"
                strokeWidth={3}
              />
              {/* Dune scrub silhouettes */}
              {[-120, 45, 255, 495, 685].map((sx, idx) => (
                <path
                  key={idx}
                  d={`M${sx},858 Q${sx - 18},824 ${sx - 28},818 M${sx},858 Q${sx},815 ${sx + 4},808 M${sx},858 Q${sx + 18},826 ${sx + 30},822`}
                  fill="none"
                  stroke="#0e2233"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
              ))}

              {/* Main Search Line of Officers (all clean 2-arm, 2-leg silhouettes sweeping beams slowly) */}
              {[
                {x: 112, y: 925, s: 0.62, flip: false, ph: 0.2},
                {x: 248, y: 902, s: 0.56, flip: false, ph: 1.5},
                {x: 392, y: 928, s: 0.64, flip: false, ph: 2.7},
                {x: 562, y: 908, s: 0.58, flip: true, ph: 3.9},
              ].map((o, idx) => {
                const beamSweep = Math.sin(frame * 0.055 + o.ph) * 16;
                const walkStride = Math.sin(frame * 0.12 + o.ph) * 11;
                return (
                  <SearchOfficerSilhouette
                    key={idx}
                    x={o.x}
                    y={o.y}
                    s={o.s}
                    flip={o.flip}
                    beamAngle={beamSweep}
                    stride={walkStride}
                  />
                );
              })}
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="dunes" fogOpacity={0.28} fogY={805} />
            <DateStamp line1="NIGHTFALL • JAN 26" line2="GLENELG COASTAL DUNES" />

            <g opacity={searchTitleOp}>
              <BigText y={258} text="AUSTRALIA'S LARGEST" size={38} color={CREAM} />
              <BigText y={308} text="POLICE SEARCH" size={42} color={GOLD} />
            </g>

            <g transform={`translate(360,310) scale(${noTraceScale}) translate(-360,-310)`} opacity={noTraceIn}>
              <BigText y={310} text="NO TRACE" size={68} color={RED} />
            </g>
          </g>
        )}

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (61.2 - 74.7s | frames 1836 - 2242): UNSOLVED / CASE FILE WALL & REWARD
// Case file wall with coastal route pins (NO suspect names), reward card A$1,000,000 REWARD,
// text STILL UNSOLVED + AUSTRALIA CHANGED.
// Camera: Diagonal drift Left-to-Right (-44 -> +44), downward tilt (-14 -> +14), dolly-in (-0.01 -> +0.08)
// ============================================================================
const Scene5UnsolvedReward = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1836, 1850, 2230, 2242);
  const cam = makeCam(frame, 1836, 2242, -44, 44, -14, 14, -0.01, 0.08);

  const unsolvedOp = fadeWin(frame, 1846, 1870, 2060, 2084);
  const rewardIn = interpolate(frame, [1912, 1942], [0, 1], clamp);
  const rewardY = interpolate(frame, [1912, 1946], [560, 510], clamp) + Math.sin(frame * 0.045) * 3;
  const rewardStampIn = interpolate(frame, [1972, 1996], [0, 1], clamp);
  const rewardStampScale = interpolate(frame, [1972, 1998], [1.38, 1], clamp);
  const changedIn = interpolate(frame, [2076, 2106], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={585} orbY={155} orbR={40} mode="night" seaY={920} showGulls={false} />

        {/* Mid layer (0.45x): Somber Adelaide detective office room & dusk blinds */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-140} width={1380} height={1560} fill="url(#nfWallGrad)" opacity={0.94} />
          {/* Tall window blinds on right edge showing dusk coast light */}
          <g transform="translate(620,195)">
            <rect x={-95} y={-90} width={190} height={310} fill="#0e263b" stroke="#2f526e" strokeWidth={4} />
            {Array.from({length: 12}).map((_, i) => (
              <line key={i} x1={-90} y1={-70 + i * 24} x2={90} y2={-70 + i * 24} stroke="#1d3a52" strokeWidth={5} />
            ))}
          </g>
          {/* Warm detective overhead lamp glow */}
          <circle cx={360} cy={540} r={390} fill="url(#nfLampPool)" opacity={0.85} />
        </ParallaxLayer>

        {/* Main layer (1.0x): Detective Case File Wall & Adelaide Coastline Pinboard */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Wooden corkboard frame */}
          <g transform="translate(360,645)">
            <rect x={-315} y={-355} width={630} height={685} rx={10} fill="#141e2b" stroke="#3f5d75" strokeWidth={6} />
            <rect x={-298} y={-338} width={596} height={651} rx={4} fill="#192533" />
            {/* Subtle cork grid lines */}
            {Array.from({length: 11}).map((_, i) => (
              <line key={i} x1={-298} y1={-300 + i * 60} x2={298} y2={-300 + i * 60} stroke="#233447" strokeWidth={1.2} />
            ))}

            {/* Pinned Stylized Coastline Map (Gulf St Vincent / Somerton Park / Glenelg / Colley Reserve) */}
            <g transform="translate(-118,-155) rotate(-2)">
              <rect x={-144} y={-140} width={288} height={280} rx={4} fill={CREAM} stroke="#787163" strokeWidth={2.5} />
              {/* Coastline sea vs land */}
              <path d="M-136,-132 L-16,-132 Q-42,-28 -22,60 Q-12,102 -32,132 L-136,132 Z" fill="#8fb3c4" opacity={0.75} />
              <text x={-124} y={-106} fontFamily={MONO} fontWeight={900} fontSize={13} fill="#1d3c4d">GULF ST VINCENT</text>
              {/* Route path */}
              <path d="M24,95 L8,20 L-6,-42 L48,-66" fill="none" stroke={RED} strokeWidth={3} strokeDasharray="6 4" />
              {/* Map pins */}
              {[
                {px: 24, py: 95, lbl: 'SOMERTON PK'},
                {px: 8, py: 20, lbl: 'GLENELG JETTY'},
                {px: -6, py: -42, lbl: 'COLLEY RES.'},
                {px: 48, py: -66, lbl: 'MOSELEY ST'},
              ].map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.px} cy={pt.py} r={5.5} fill={RED} stroke={CREAM} strokeWidth={1.5} />
                  <text x={pt.px + 10} y={pt.py + 4} fontFamily={MONO} fontWeight={900} fontSize={11} fill="#162330">
                    {pt.lbl}
                  </text>
                </g>
              ))}
              {/* Top red pushpin */}
              <circle cx={0} cy={-128} r={7} fill={RED} stroke="#590a12" strokeWidth={2} />
            </g>

            {/* Pinned Bus Timetable Card (top-right) */}
            <g transform="translate(158,-188) rotate(3)">
              <rect x={-112} y={-96} width={224} height={192} rx={3} fill="#e8dfd0" stroke="#756d5f" strokeWidth={2} />
              <rect x={-112} y={-96} width={224} height={32} fill="#132638" />
              <text x={0} y={-75} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={GOLD}>
                BUS TIMETABLE
              </text>
              <text x={-94} y={-36} fontFamily={MONO} fontWeight={700} fontSize={15} fill="#1a2636">08:45  BOARDED</text>
              <text x={-94} y={-4} fontFamily={MONO} fontWeight={900} fontSize={15} fill={RED}>12:00  MISSED</text>
              <text x={-94} y={28} fontFamily={MONO} fontWeight={900} fontSize={15} fill={RED}>14:00  MISSED</text>
              <line x1={-94} y1={52} x2={94} y2={52} stroke="#a69c8a" strokeWidth={1.5} />
              <text x={0} y={76} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={13} fill="#3d4957">
                GLENELG ROUTE
              </text>
              <circle cx={0} cy={-86} r={6.5} fill={GOLD} stroke="#6e5607" strokeWidth={2} />
            </g>

            {/* Pinned Bakery Evidence Note (bottom-left) */}
            <g transform="translate(-142,148) rotate(2.5)">
              <rect x={-116} y={-88} width={232} height={176} rx={3} fill="#e6decb" stroke="#736b5e" strokeWidth={2} />
              <text x={0} y={-52} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill="#162433">
                WENZEL&apos;S BAKERY
              </text>
              <line x1={-94} y1={-38} x2={94} y2={-38} stroke="#a89e8c" strokeWidth={1.5} />
              <text x={-94} y={-8} fontFamily={MONO} fontWeight={700} fontSize={15} fill="#253242">ITEM: PASTIES + PIE</text>
              <text x={-94} y={22} fontFamily={MONO} fontWeight={900} fontSize={15} fill={RED}>PAID: £1 NOTE</text>
              <text x={-94} y={52} fontFamily={MONO} fontWeight={700} fontSize={14} fill="#3b4754">ORIGIN: UNKNOWN</text>
              <circle cx={0} cy={-76} r={6.5} fill={RED} stroke="#590a12" strokeWidth={2} />
            </g>

            {/* Pinned Case Status Note (bottom-right) */}
            <g transform="translate(152,158) rotate(-2.5)">
              <rect x={-114} y={-82} width={228} height={164} rx={3} fill="#102030" stroke="#4f748f" strokeWidth={2.5} />
              <text x={0} y={-44} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD}>
                SA POLICE FILE
              </text>
              <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={CREAM}>
                ZERO CHARGES
              </text>
              <text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill="#9ec0d4">
                CASE REMAINS OPEN
              </text>
              <circle cx={0} cy={-72} r={6.5} fill={GOLD} stroke="#6e5607" strokeWidth={2} />
            </g>

            {/* Red investigation threads connecting pins */}
            <g stroke={RED} strokeWidth={2.4} opacity={0.78}>
              <line x1={-118} y1={-283} x2={158} y2={-274} />
              <line x1={-118} y1={-283} x2={-142} y2={72} />
              <line x1={158} y1={-274} x2={152} y2={86} />
              <line x1={-142} y1={72} x2={152} y2={86} />
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={825} />

        {/* Prominent A$1,000,000 REWARD Archival Card */}
        <g transform={`translate(360,${rewardY}) rotate(-1.2)`} opacity={rewardIn}>
          <rect x={-278} y={-136} width={572} height={288} rx={12} fill="#02060d" opacity={0.82} />
          <rect x={-286} y={-144} width={572} height={288} rx={8} fill={CREAM} stroke="#142333" strokeWidth={5} />
          <rect x={-286} y={-144} width={572} height={54} rx={4} fill="#102030" />
          <text x={0} y={-109} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={GOLD} letterSpacing={3}>
            SOUTH AUSTRALIA POLICE • SINCE 2018
          </text>

          <text x={0} y={-24} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={54} fill={RED} letterSpacing={1.5}>
            A$1,000,000
          </text>
          <text x={0} y={32} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill="#132230" letterSpacing={5}>
            REWARD
          </text>
          <line x1={-236} y1={56} x2={236} y2={56} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={96} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill="#314152" letterSpacing={1.8}>
            FOR INFORMATION LEADING TO RESOLUTION
          </text>

          {/* Active Cold Case Stamp */}
          <g transform={`translate(154,-66) rotate(10) scale(${rewardStampScale})`} opacity={rewardStampIn}>
            <rect x={-104} y={-24} width={208} height={46} rx={5} fill={CREAM} fillOpacity={0.85} stroke={RED} strokeWidth={4} />
            <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={RED} letterSpacing={2.5}>
              STILL ACTIVE
            </text>
          </g>
        </g>

        <DateStamp line1="1966 — PRESENT" line2="SOUTH AUSTRALIA POLICE" />

        <g opacity={unsolvedOp}>
          <BigText y={248} text="STILL UNSOLVED" size={48} color={RED} />
        </g>

        <g opacity={changedIn}>
          <BigText y={248} text="AUSTRALIA CHANGED" size={44} color={GOLD} />
          <BigText y={298} text="HOW IT WATCHED ITS CHILDREN" size={28} color={CREAM} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (74.2 - 80.4s | frames 2226 - 2412): ARCHIVE NOTES CARD SEGMENT
// Case-file folder ARCHIVE NOTES CASE SUMMARY, stamps NO ONE CHARGED / SEARCH CONTINUES,
// question WHO WAS THE TALL STRANGER?
// Camera: Right-to-left drift (+40 -> -40), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene6ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 2226, 2240, 2400, 2412);
  const cam = makeCam(frame, 2226, 2412, 40, -40, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [2230, 2254], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2258, 2280], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2258, 2284], [1.46, 1], clamp);
  const stamp2In = interpolate(frame, [2296, 2320], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2296, 2324], [1.24, 1], clamp);
  const questionIn = interpolate(frame, [2242, 2266], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={585} orbY={155} orbR={42} mode="night" seaY={960} showGulls={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm banker-lamp cone */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="#07121f" opacity={0.82} />
          {/* Tall window blinds revealing dusk-blue coastal sky */}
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
              FILE # GLENELG • 1966
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#102030" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={3.5}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Respectful factual case metadata (NO suspect names) */}
            <g fontFamily={MONO} fontWeight={700} fontSize={21} fill="#1c2a38">
              <text x={-246} y={-124}>CHILDREN:   JANE 9, ARNNA 7, GRANT 4</text>
              <text x={-246} y={-84}>LOCATION:   GLENELG BEACH, ADELAIDE</text>
              <text x={-246} y={-44}>DATE:       JANUARY 26, 1966</text>
              <text x={-246} y={-4}>REWARD:     A$1,000,000 (SINCE 2018)</text>
              <text x={-246} y={36}>STATUS:     UNSOLVED COLD CASE</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: NO ONE CHARGED */}
            <g transform={`translate(0,110) rotate(-5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-218} y={-36} width={436} height={72} rx={8} fill={CREAM} fillOpacity={0.76} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
                NO ONE CHARGED
              </text>
            </g>

            {/* Stamp 2: SEARCH CONTINUES */}
            <g transform={`translate(0,206) rotate(1.4) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-254} y={-42} width={508} height={84} rx={8} fill="#0f1e2e" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={GOLD} letterSpacing={3}>
                SEARCH CONTINUES
              </text>
              <text y={26} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
                OPEN SOUTH AUSTRALIA POLICE FILE
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — BEAUMONT 1966" />

        {/* Key Open Question */}
        <g opacity={questionIn}>
          <BigText y={248} text="WHO WAS THE TALL STRANGER?" size={34} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (79.9 - 85.0s | frames 2396 - 2550): END CARD
// Thirteenth drawer opening with rising gold light, coastal Glenelg silhouette behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle left-to-right drift (-28 -> +28), upward rise (+18 -> -18), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene7EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2396, 2410], [0, 1], clamp);
  const cam = makeCam(frame, 2396, 2550, -28, 28, 18, -18, 0.07, -0.02);

  const qIn = interpolate(frame, [2404, 2426], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2416, 2496], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2424, 2450], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} orbX={565} orbY={170} orbR={50} mode="dusk" seaY={785} />
        <MidGlenelgCoast cam={cam} frame={frame} horizonY={785} showJetty showPalms />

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
                EP. 26 — THREE CHILDREN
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

        <ForegroundLayer cam={cam} frame={frame} mode="dunes" fogOpacity={0.22} fogY={815} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 26 — THREE CHILDREN" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={262} text="WHERE DID JANE," size={42} color={CREAM} />
          <BigText y={326} text="ARNNA & GRANT GO?" size={48} color={GOLD} />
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

export const ZelvaBeaumont = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#030812'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-beaumont.mp3')} />
      {frame < 214 && <Scene1Hook />}
      {frame >= 196 && frame < 884 && <Scene2BusBeach />}
      {frame >= 866 && frame < 1454 && <Scene3ColleyAndBakery />}
      {frame >= 1436 && frame < 1854 && <Scene4MissedBusSearch />}
      {frame >= 1836 && frame < 2244 && <Scene5UnsolvedReward />}
      {frame >= 2226 && frame < 2414 && <Scene6ArchiveNotes />}
      {frame >= 2396 && <Scene7EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
