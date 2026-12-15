import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_taos';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep18 THE HUM — Taos, New Mexico (89.3s, 2679 frames @30fps)
// Night File 2.5D parallax edition: dark navy night, single warm light source, red = subject,
// faceless figures only, evidence inserts, typewriter stamps, explicit multi-depth parallax,
// recurring concentric low-frequency Hum sound rings visible in every beat.
// Beats:
// 1 HOOK 0-240 | 2 TAOS 1991 230-720 | 3 INDOORS/LETTER 710-1125 |
// 4 SCIENTISTS 1993 1115-1780 | 5 MATCHING/NOTHING 1770-2280 | 6 CLOSING 2270-2679

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const MONO = 'Courier New, monospace';

// Explicit depth parallax factors (camera pan & dolly scale multiply by depth)
const DEPTH = {
  FAR: 0.15,       // moon, stars, distant clouds
  MID: 0.45,       // distant Sangre de Cristo mountains, mid basin, back walls
  MAIN_BACK: 0.85, // background architectural/town plane
  MAIN: 1.0,       // primary subject plane
  MAIN_FRONT: 1.15,// near-subject plane
  FG: 1.72,        // large dark blurred framing silhouettes (rocks, brush, doorways)
  FG_FOG: 1.95,    // drifting foreground fog bands crossing IN FRONT of subject
};

// Smooth deterministic camera easing (blends linear + smoothstep so velocity never stalls)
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

// Reusable 2.5D Parallax wrapper: translates and scales around (ox, oy) by depth factor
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

// Shared SVG defs for atmospheric lighting, depth-of-field blur, warm pools, and soft mist
const SceneDefs = () => (
  <defs>
    <linearGradient id="nfsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#03050d" />
      <stop offset="52%" stopColor="#091326" />
      <stop offset="100%" stopColor="#142642" />
    </linearGradient>
    <linearGradient id="desertGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0c172b" />
      <stop offset="48%" stopColor="#070f1e" />
      <stop offset="100%" stopColor="#02050c" />
    </linearGradient>
    <linearGradient id="mesaGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#152845" />
      <stop offset="100%" stopColor="#081224" />
    </linearGradient>
    <linearGradient id="roomWallGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0f1829" />
      <stop offset="100%" stopColor="#060b16" />
    </linearGradient>
    <linearGradient id="horizonHaze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#26436b" stopOpacity="0" />
      <stop offset="55%" stopColor="#2c4c78" stopOpacity="0.24" />
      <stop offset="100%" stopColor="#0b172b" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="fogBandGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#8ca9c9" stopOpacity="0" />
      <stop offset="28%" stopColor="#a7c2de" stopOpacity="0.84" />
      <stop offset="72%" stopColor="#94b2d1" stopOpacity="0.76" />
      <stop offset="100%" stopColor="#8ca9c9" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="vig" cx="50%" cy="46%" r="76%">
      <stop offset="58%" stopColor="#000" stopOpacity="0" />
      <stop offset="100%" stopColor="#000" stopOpacity="0.64" />
    </radialGradient>
    <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8f1ff" stopOpacity="0.46" />
      <stop offset="38%" stopColor="#8fb2db" stopOpacity="0.16" />
      <stop offset="100%" stopColor="#5d82b0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="warmPool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd478" stopOpacity="0.42" />
      <stop offset="44%" stopColor="#ff9e3d" stopOpacity="0.15" />
      <stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="redPulse" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.34" />
      <stop offset="55%" stopColor="#e11d2e" stopOpacity="0.09" />
      <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
    </radialGradient>
    <filter id="fgBlur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3.2" />
    </filter>
    <filter id="fogSoft" x="-20%" y="-45%" width="140%" height="190%">
      <feGaussianBlur stdDeviation="9.5" />
    </filter>
  </defs>
);

// LAYER 1 (FAR, 0.15x): Overscanned sky, twinkling stars, luminous moon, drifting clouds
const FarSkyLayer = ({cam, frame, moonX = 560, moonY = 160, moonR = 34, cloudOpacity = 0.52}) => {
  const cloudDrift1 = ((frame * 0.24) % 1360) - 260;
  const cloudDrift2 = ((frame * 0.16 + 640) % 1360) - 260;
  const cloudDrift3 = ((frame * 0.31 + 320) % 1360) - 260;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      {/* Overscanned sky canvas (-260..980 x -220..1500) */}
      <rect x={-260} y={-220} width={1240} height={1720} fill="url(#nfsky)" />

      {/* Deterministic twinkling starfield */}
      <g opacity={0.88}>
        {Array.from({length: 110}).map((_, i) => {
          const sx = -220 + rnd(i, 11) * 1160;
          const sy = -150 + rnd(i, 12) * 860;
          const r = 0.6 + rnd(i, 13) * 1.4;
          const tw = 0.72 + 0.28 * Math.sin(frame * (0.04 + rnd(i, 14) * 0.05) + i * 2.1);
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={r}
              fill="#cfe4ff"
              opacity={(0.24 + rnd(i, 15) * 0.56) * tw}
            />
          );
        })}
      </g>

      {/* Pale desert moon & atmospheric halo */}
      <g transform={`translate(${moonX},${moonY})`}>
        <circle r={moonR * 4.2} fill="url(#moonHalo)" />
        <circle r={moonR} fill="#e4edf8" opacity={0.88} />
        <circle cx={-moonR * 0.26} cy={-moonR * 0.18} r={moonR * 0.24} fill="#b8c9e0" opacity={0.32} />
        <circle cx={moonR * 0.28} cy={moonR * 0.22} r={moonR * 0.17} fill="#b8c9e0" opacity={0.28} />
        <circle cx={-moonR * 0.08} cy={moonR * 0.38} r={moonR * 0.13} fill="#b8c9e0" opacity={0.22} />
        <circle cx={moonR * 0.14} cy={-moonR * 0.34} r={moonR * 0.11} fill="#b8c9e0" opacity={0.2} />
      </g>

      {/* Distant slow-drifting clouds */}
      <g opacity={cloudOpacity}>
        {[
          {x: cloudDrift1, y: 185, s: 1.05},
          {x: cloudDrift1 - 1360, y: 185, s: 1.05},
          {x: cloudDrift2, y: 295, s: 0.9},
          {x: cloudDrift2 - 1360, y: 295, s: 0.9},
          {x: cloudDrift3, y: 415, s: 1.12},
          {x: cloudDrift3 - 1360, y: 415, s: 1.12},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-210,18 Q-150,-26 -75,-10 Q-10,-42 72,-16 Q145,-30 215,8 Q240,26 205,36 L-215,36 Q-245,28 -210,18 Z"
              fill="#152640"
            />
            <path
              d="M-185,12 Q-130,-18 -70,-8 Q-5,-34 70,-14 Q132,-24 190,6"
              fill="none"
              stroke="#2d496e"
              strokeWidth={2.2}
              opacity={0.46}
            />
          </g>
        ))}
      </g>

      {/* Distant horizon mist */}
      <rect x={-260} y={560} width={1240} height={280} fill="url(#horizonHaze)" />
    </ParallaxLayer>
  );
};

// Recurring motif: concentric low-frequency sound rings pulsing slowly through the air (the Hum)
const HumRings = ({
  cx,
  cy,
  frame,
  maxR = 280,
  minR = 24,
  count = 6,
  ryRatio = 1,
  color = '#7cb3e0',
  accentColor = RED,
  accentEvery = 3,
  speed = 0.009,
  opacity = 0.42,
  strokeWidth = 2.4,
}) => (
  <g>
    {Array.from({length: count}).map((_, i) => {
      const p = (frame * speed + i / count) % 1;
      const r = minR + p * (maxR - minR);
      const env = Math.sin(p * Math.PI);
      const isAcc = accentEvery > 0 && i % accentEvery === 0;
      const stroke = isAcc ? accentColor : color;
      const op = env * opacity * (isAcc ? 0.85 : 1);
      return (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx={r}
          ry={r * ryRatio}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth * (1.25 - p * 0.5)}
          opacity={op}
        />
      );
    })}
  </g>
);

// LAYER 2 (MID, 0.45x): Sangre de Cristo mountains, Taos mesas & desert basin floor
const MidDesertMountains = ({cam, horizonY = 720, variant = 0}) => {
  const shift = variant * 48;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      <g transform={`translate(${shift},0)`}>
        {/* Far jagged Sangre de Cristo peaks */}
        <path
          d={`M-320,${horizonY + 12} L-230,${horizonY - 96} L-140,${horizonY - 64} L-35,${horizonY - 148} L55,${horizonY - 118} L150,${horizonY - 178} L235,${horizonY - 122} L330,${horizonY - 196} L420,${horizonY - 140} L515,${horizonY - 172} L620,${horizonY - 110} L725,${horizonY - 156} L840,${horizonY - 88} L960,${horizonY - 124} L1060,${horizonY + 12} Z`}
          fill="#0d1c34"
          stroke="#27436b"
          strokeWidth={2}
          opacity={0.9}
        />
        {/* Closer dark stepped desert mesas */}
        <path
          d={`M-320,${horizonY + 26} L-210,${horizonY - 46} L-85,${horizonY - 46} L-35,${horizonY - 18} L80,${horizonY - 62} L215,${horizonY - 62} L285,${horizonY - 22} L460,${horizonY - 34} L565,${horizonY - 82} L715,${horizonY - 82} L790,${horizonY - 28} L940,${horizonY - 56} L1060,${horizonY + 26} Z`}
          fill="url(#mesaGrad)"
          stroke="#20395c"
          strokeWidth={2}
        />
      </g>

      {/* Overscanned desert valley floor */}
      <rect x={-320} y={horizonY} width={1360} height={1520 - horizonY} fill="url(#desertGrad)" />
      <line x1={-320} y1={horizonY} x2={1040} y2={horizonY} stroke="#2a476e" strokeWidth={2} opacity={0.45} />
    </ParallaxLayer>
  );
};

// Deterministic outdoor desert dust motes (placed in FG / FG_FOG plane)
const DesertDustMotes = ({frame, count = 26, yMin = 240, yMax = 1040, opacity = 0.55}) => (
  <g opacity={opacity}>
    {Array.from({length: count}).map((_, i) => {
      const speed = 0.45 + rnd(i, 61) * 0.95;
      const x = -220 + ((rnd(i, 62) * 1160 + frame * speed) % 1160);
      const y = yMin + rnd(i, 63) * (yMax - yMin) + Math.sin(frame * 0.04 + i * 1.9) * 14;
      const r = 1.4 + rnd(i, 64) * 2.4;
      const tw = 0.45 + 0.55 * Math.sin(frame * 0.06 + i * 2.7);
      return (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill={i % 4 === 0 ? '#ffdba6' : '#b7cee6'}
          opacity={0.35 * tw}
        />
      );
    })}
  </g>
);

// Drifting foreground fog bands (depth 1.95x) crossing IN FRONT of the main subject in every beat
const DriftingFogLayer = ({cam, frame, fogY = 790, fogOpacity = 0.22, speed = 1.0, indoor = false}) => {
  const fogX1 = -340 + ((frame * 1.2 * speed) % 1560);
  const fogX2 = -340 + ((frame * 0.82 * speed + 760) % 1560);
  const fogX3 = 1180 - ((frame * 0.98 * speed + 420) % 1560);

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
      <g filter="url(#fogSoft)">
        <ellipse cx={fogX1} cy={fogY} rx={340} ry={indoor ? 38 : 48} fill="url(#fogBandGrad)" opacity={fogOpacity} />
        <ellipse cx={fogX1 - 1560} cy={fogY} rx={340} ry={indoor ? 38 : 48} fill="url(#fogBandGrad)" opacity={fogOpacity} />
        <ellipse cx={fogX2} cy={fogY + 112} rx={400} ry={indoor ? 46 : 56} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.84} />
        <ellipse cx={fogX2 - 1560} cy={fogY + 112} rx={400} ry={indoor ? 46 : 56} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.84} />
        <ellipse cx={fogX3} cy={fogY - 96} rx={275} ry={34} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.62} />
      </g>
    </ParallaxLayer>
  );
};

// Blurred desert foreground framing (1.72x): corner basalt rocks, yucca & sagebrush silhouettes + dust
const ForegroundDesertFrame = ({cam, frame, rockHeight = 1, fogY = 815, fogOpacity = 0.22, showDust = true}) => (
  <>
    <ParallaxLayer cam={cam} depth={DEPTH.FG}>
      {/* Blurred dark framing silhouettes for optical depth-of-field */}
      <g filter="url(#fgBlur)" opacity={0.88}>
        <path
          d={`M-320,1520 L-320,${1035 - 155 * rockHeight} L-165,${980 - 140 * rockHeight} L-48,${1025 - 115 * rockHeight} L54,${1082 - 80 * rockHeight} L155,${1158 - 35 * rockHeight} L218,1520 Z`}
          fill="#02050b"
        />
        <path
          d={`M1040,1520 L1040,${1020 - 160 * rockHeight} L885,${968 - 145 * rockHeight} L760,${1012 - 120 * rockHeight} L654,${1078 - 80 * rockHeight} L552,${1152 - 36 * rockHeight} L492,1520 Z`}
          fill="#02050b"
        />
        {/* Spiky yucca / sagebrush silhouettes on left & right foreground ridges */}
        <g transform={`translate(-35,${1018 - 112 * rockHeight})`} stroke="#030710" strokeWidth={8} strokeLinecap="round">
          <line x1={0} y1={24} x2={-44} y2={-48} />
          <line x1={0} y1={24} x2={-18} y2={-62} />
          <line x1={0} y1={24} x2={12} y2={-54} />
          <line x1={0} y1={24} x2={42} y2={-32} />
        </g>
        <g transform={`translate(755,${1008 - 116 * rockHeight})`} stroke="#030710" strokeWidth={8} strokeLinecap="round">
          <line x1={0} y1={24} x2={-42} y2={-38} />
          <line x1={0} y1={24} x2={-10} y2={-64} />
          <line x1={0} y1={24} x2={20} y2={-58} />
          <line x1={0} y1={24} x2={48} y2={-30} />
        </g>
      </g>

      {/* Crisp inner rock edges catching cold moonlight */}
      <path
        d={`M-310,1520 L-310,${1052 - 140 * rockHeight} L-158,${996 - 128 * rockHeight} L-44,${1038 - 104 * rockHeight} L48,${1094 - 70 * rockHeight} L144,${1166 - 28 * rockHeight} L198,1520 Z`}
        fill="#040812"
        stroke="#152640"
        strokeWidth={3}
      />
      <path
        d={`M1030,1520 L1030,${1036 - 145 * rockHeight} L878,${984 - 134 * rockHeight} L756,${1026 - 108 * rockHeight} L660,${1088 - 70 * rockHeight} L566,${1162 - 28 * rockHeight} L512,1520 Z`}
        fill="#040812"
        stroke="#152640"
        strokeWidth={3}
      />

      {showDust && <DesertDustMotes frame={frame} count={24} yMin={260} yMax={1030} opacity={0.6} />}
    </ParallaxLayer>

    <DriftingFogLayer cam={cam} frame={frame} fogY={fogY} fogOpacity={fogOpacity} />
  </>
);

// Blurred indoor foreground framing (1.72x): doorway jambs / beam / dark corner silhouettes
const ForegroundIndoorFrame = ({cam, frame, fogY = 825, fogOpacity = 0.16}) => (
  <>
    <ParallaxLayer cam={cam} depth={DEPTH.FG}>
      <g filter="url(#fgBlur)" opacity={0.9}>
        {/* Left & right heavy blurred doorway/arch framing edges */}
        <path d="M-320,-220 L22,-220 L6,1500 L-320,1500 Z" fill="#02040a" />
        <path d="M698,-220 L1040,-220 L1040,1500 L714,1500 Z" fill="#02040a" />
        {/* Low foreground table/footboard/shadow silhouette */}
        <path d="M-320,1045 Q120,1015 360,1035 Q600,1015 1040,1045 L1040,1520 L-320,1520 Z" fill="#02050b" />
      </g>
      {/* Subtle drifting indoor dust motes in warm light */}
      {Array.from({length: 16}).map((_, i) => {
        const mx = 60 + ((rnd(i, 41) * 600 + frame * (0.3 + rnd(i, 42) * 0.45)) % 600);
        const my = 340 + rnd(i, 43) * 520 + Math.sin(frame * 0.045 + i) * 12;
        return (
          <circle
            key={i}
            cx={mx}
            cy={my}
            r={1.6 + rnd(i, 44) * 2.1}
            fill="#ffe2a3"
            opacity={0.16 + 0.14 * Math.sin(frame * 0.07 + i * 2.2)}
          />
        );
      })}
    </ParallaxLayer>
    <DriftingFogLayer cam={cam} frame={frame} fogY={fogY} fogOpacity={fogOpacity} speed={0.75} indoor />
  </>
);

const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={32} fill={CREAM} letterSpacing={2}>{line1}</text>
    {line2 && <text x={44} y={138} fontSize={24} fill="#9fb3c8" letterSpacing={2}>{line2}</text>}
    <line x1={44} y1={156} x2={370} y2={156} stroke={RED} strokeWidth={4} />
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

// Faceless standing/hooded silhouette: red = subject, near-black with red rim = witness/scientist
const Figure = ({x, y, s = 1, subject = false, arm = 0, bob = 0, opacity = 1, rot = 0, hood = false}) => {
  const fill = subject ? RED : '#0a0e16';
  const stroke = subject ? '#ff5a68' : 'rgba(225,29,46,0.58)';
  return (
    <g transform={`translate(${x},${y + bob}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      {subject && <circle cy={-95} r={92} fill="url(#redPulse)" />}
      <ellipse cx={0} cy={4} rx={36} ry={9} fill="#02050b" opacity={0.55} />
      {hood ? (
        <path d="M-32,-128 Q-36,-198 0,-206 Q36,-198 32,-128 Z" fill={fill} stroke={stroke} strokeWidth={3} />
      ) : (
        <circle cy={-168} r={30} fill={fill} stroke={stroke} strokeWidth={3} />
      )}
      <path d="M-34,0 L-26,-118 Q0,-138 26,-118 L34,0 Z" fill={fill} stroke={stroke} strokeWidth={3} />
      <line x1={-24} y1={-108} x2={-56} y2={-108 + arm} stroke={fill} strokeWidth={17} strokeLinecap="round" />
      <line x1={24} y1={-108} x2={56} y2={-108 - arm} stroke={fill} strokeWidth={17} strokeLinecap="round" />
    </g>
  );
};

// Film grain + dark edge vignette overlay
const Grain = ({frame}) => (
  <g fill="#ffffff">
    {Array.from({length: 70}).map((_, i) => {
      const x = (i * 173 + frame * 37) % 720;
      const y = (i * 311 + frame * 53) % 1280;
      return <circle key={i} cx={x} cy={y} r={1.3} opacity={0.05 + ((i * 7) % 5) * 0.02} />;
    })}
    <rect width={720} height={1280} fill="url(#vig)" />
  </g>
);

// Pueblo / adobe house with projecting roof vigas and warm/dark windows
const AdobeHouse = ({x, y, w = 150, h = 92, lit = true, humRed = false, frame = 0, ladder = false}) => {
  const flick = 0.88 + 0.12 * Math.sin(frame * 0.25 + x * 0.05);
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.14);
  return (
    <g transform={`translate(${x},${y})`}>
      {/* Main adobe block */}
      <rect x={-w / 2} y={-h} width={w} height={h} rx={4} fill="#121c2e" stroke="#2c415e" strokeWidth={3} />
      {/* Parapet rim */}
      <rect x={-w / 2 - 4} y={-h - 10} width={w + 8} height={12} rx={3} fill="#18253b" stroke="#364e70" strokeWidth={2} />
      {/* Projecting timber roof vigas */}
      {Array.from({length: Math.max(3, Math.floor(w / 28))}).map((_, i, arr) => {
        const vx = -w / 2 + 16 + (i * (w - 32)) / Math.max(1, arr.length - 1);
        return <circle key={i} cx={vx} cy={-h + 12} r={3.6} fill="#3c2e22" stroke="#5c4734" strokeWidth={1.2} />;
      })}
      {/* Right-side shadow */}
      <rect x={w * 0.18} y={-h} width={w * 0.32} height={h} fill="#060c18" opacity={0.42} />
      {/* Windows */}
      {[-w * 0.24, w * 0.16].map((wx, idx) => {
        const isLit = lit && (idx === 0 || w > 140);
        return (
          <g key={idx} transform={`translate(${wx},${-h * 0.52})`}>
            {isLit && (
              <circle cx={12} cy={14} r={46} fill="url(#warmPool)" opacity={0.55 * flick} />
            )}
            <rect
              x={0}
              y={0}
              width={24}
              height={28}
              rx={2}
              fill={isLit ? '#ffca66' : '#060a14'}
              stroke="#3b506e"
              strokeWidth={2.5}
              opacity={isLit ? flick : 1}
            />
            <line x1={12} y1={0} x2={12} y2={28} stroke="#1a2434" strokeWidth={2} />
            <line x1={0} y1={14} x2={24} y2={14} stroke="#1a2434" strokeWidth={2} />
          </g>
        );
      })}
      {/* Red subject accent glow on a hearer's house */}
      {humRed && (
        <rect
          x={-w / 2 - 3}
          y={-h - 12}
          width={w + 6}
          height={h + 14}
          rx={5}
          fill="none"
          stroke={RED}
          strokeWidth={3.5}
          opacity={0.35 + 0.55 * pulse}
        />
      )}
      {/* Optional wooden Pueblo ladder */}
      {ladder && (
        <g transform={`translate(${w / 2 - 22},0)`} stroke="#4e3d2c" strokeWidth={3}>
          <line x1={0} y1={0} x2={14} y2={-h - 24} />
          <line x1={14} y1={0} x2={28} y2={-h - 24} />
          {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
            <line key={i} x1={14 * t} y1={(-h - 24) * t} x2={14 + 14 * t} y2={(-h - 24) * t} strokeWidth={2.2} />
          ))}
        </g>
      )}
    </g>
  );
};

// ============================================================================
// BEAT 1 (0-240) HOOK: Dark bedroom, two faceless silhouettes in bed —
// one asleep, one sitting up awake clutching head with red accent,
// sound rings pulsing from the walls, night clock, stamp "ONLY SOME CAN HEAR IT"
// Camera: Left-to-right pan (-50 -> +50), upward tilt (+16 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 0, 10, 230, 240);
  const cam = makeCam(frame, 0, 240, -50, 50, 16, -14, -0.02, 0.09);

  const headTremor = Math.sin(frame * 0.42) * 2.2;
  const lampFlick = 0.88 + 0.12 * Math.sin(frame * 0.35);
  const clockBlink = Math.floor(frame / 15) % 2 === 0;
  const stampIn = interpolate(frame, [26, 52], [0, 1], clamp);
  const subIn = interpolate(frame, [108, 138], [0, 1], clamp);
  const wallVib = Math.sin(frame * 0.55) * 1.4;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        {/* LAYER 1 (FAR 0.15x): Night sky & moon visible through bedroom window */}
        <FarSkyLayer cam={cam} frame={frame} moonX={210} moonY={388} moonR={28} cloudOpacity={0.45} />

        {/* LAYER 2 (MID 0.45x): Bedroom back wall with recessed window + wall-pulsing Hum rings */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          {/* Overscanned dark bedroom wall with window opening cutout */}
          <path
            d="M-300,-220 L1020,-220 L1020,1500 L-300,1500 Z M96,335 L96,595 L324,595 L324,335 Z"
            fill="url(#roomWallGrad)"
            fillRule="evenodd"
          />
          {/* Subtle vertical plaster/wall panel lines */}
          {[-120, 40, 380, 560, 740].map((wx, i) => (
            <line key={i} x1={wx + wallVib} y1={-160} x2={wx + wallVib} y2={920} stroke="#17243b" strokeWidth={2} opacity={0.5} />
          ))}
          {/* Bedroom window frame & moonlight shaft */}
          <g transform="translate(210,465)">
            {/* Distant desert ridge inside window */}
            <path d="M-114,96 L-48,68 L16,82 L76,56 L114,78 L114,130 L-114,130 Z" fill="#0c192e" />
            <rect x={-114} y={-130} width={228} height={260} fill="none" stroke="#364e70" strokeWidth={8} />
            <line x1={0} y1={-130} x2={0} y2={130} stroke="#2a3e5c" strokeWidth={5} />
            <line x1={-114} y1={0} x2={114} y2={0} stroke="#2a3e5c" strokeWidth={5} />
            {/* Slanted cold moonlight beam across floor/bed */}
            <polygon points="-110,130 110,130 330,450 -40,450" fill="#8cb4e0" opacity={0.07} />
          </g>

          {/* Concentric Hum rings pulsing directly out of the bedroom walls */}
          <HumRings cx={80} cy={520} frame={frame} maxR={320} count={5} color="#5f8ec0" accentColor={RED} accentEvery={2} speed={0.0085} opacity={0.34} />
          <HumRings cx={640} cy={490} frame={frame + 40} maxR={340} count={5} color="#5f8ec0" accentColor={RED} accentEvery={2} speed={0.0085} opacity={0.34} />
        </ParallaxLayer>

        {/* LAYER 3 (MAIN 1.0x): Bed, sleeping silhouette, awake red-accent figure clutching head, bedside lamp & night clock */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Perspective bedroom floor */}
          <rect x={-260} y={845} width={1240} height={660} fill="#080e1a" />
          <line x1={-260} y1={845} x2={980} y2={845} stroke="#243752" strokeWidth={3} />

          {/* Bedside nightstand on right with SINGLE warm amber light source & digital clock */}
          <g transform="translate(596,746)">
            {/* Warm bedside lamp pool */}
            <circle cx={-8} cy={-94} r={240} fill="url(#warmPool)" opacity={lampFlick} />
            <circle cx={-8} cy={-94} r={96} fill="#ffb84d" opacity={0.18 * lampFlick} />
            {/* Nightstand */}
            <rect x={-56} y={0} width={112} height={116} rx={4} fill="#141e30" stroke="#344a69" strokeWidth={3} />
            <line x1={-46} y1={52} x2={46} y2={52} stroke="#283a54" strokeWidth={2.5} />
            <circle cx={0} cy={26} r={4} fill="#7e94b0" />
            <circle cx={0} cy={82} r={4} fill="#7e94b0" />
            {/* Bedside lamp */}
            <rect x={-18} y={-24} width={20} height={24} fill="#25344a" />
            <polygon points="-36,-64 20,-64 32,-108 -24,-108" fill="#ffb84d" stroke="#ffe09e" strokeWidth={2.5} opacity={0.9 * lampFlick} />
            {/* Night clock showing 03:17 AM in glowing red */}
            <g transform="translate(-14,-22)">
              <rect x={-38} y={-22} width={76} height={32} rx={5} fill="#070a12" stroke="#3c5270" strokeWidth={2.5} />
              <text
                x={0}
                y={1}
                textAnchor="middle"
                fontFamily={MONO}
                fontWeight={900}
                fontSize={20}
                fill={RED}
                letterSpacing={1}
              >
                {clockBlink ? '03:17' : '03 17'}
              </text>
              <text x={0} y={-27} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill="#9fb3c8">
                NIGHT HOURS
              </text>
            </g>
          </g>

          {/* Bed headboard & frame */}
          <g transform="translate(305,785)">
            {/* Headboard */}
            <rect x={-220} y={-196} width={440} height={164} rx={12} fill="#111a2b" stroke="#324866" strokeWidth={4} />
            <rect x={-204} y={-180} width={408} height={132} rx={6} fill="#0c1322" stroke="#22354f" strokeWidth={2} />

            {/* Pillows */}
            <rect x={-186} y={-88} width={154} height={46} rx={18} fill="#23324a" stroke="#3e5575" strokeWidth={2.5} />
            <rect x={30} y={-88} width={154} height={46} rx={18} fill="#23324a" stroke="#3e5575" strokeWidth={2.5} />

            {/* FIGURE 1 (LEFT): Asleep faceless silhouette lying flat under blanket */}
            <g transform="translate(-108,-66)">
              {/* Back/side of sleeping head — completely faceless */}
              <ellipse cx={-6} cy={-8} rx={30} ry={24} fill="#0a101c" stroke="#2f4563" strokeWidth={3} />
              {/* Sleeping body lump under blanket */}
              <path d="M-54,18 Q-10,-10 56,14 L64,58 L-64,58 Z" fill="#131e33" stroke="#2a3f5c" strokeWidth={2.5} />
              {/* Calm Zzz-free peaceful indicator line */}
              <text x={-6} y={-44} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#6e86a3" opacity={0.75}>
                ASLEEP
              </text>
            </g>

            {/* FIGURE 2 (RIGHT): Awake faceless silhouette sitting up, clutching head with BOTH hands, RED subject accent */}
            <g transform={`translate(106,-78)`}>
              {/* Red subject aura + skull-centered concentric Hum rings */}
              <circle cx={0} cy={-110} r={115} fill="url(#redPulse)" />
              <HumRings
                cx={headTremor}
                cy={-122}
                frame={frame}
                maxR={210}
                minR={24}
                count={5}
                color="#7ab2e0"
                accentColor={RED}
                accentEvery={2}
                speed={0.013}
                opacity={0.58}
                strokeWidth={2.6}
              />
              {/* Torso sitting upright */}
              <path
                d="M-46,48 L-36,-62 Q0,-86 36,-62 L46,48 Z"
                fill={RED}
                stroke="#ff6b78"
                strokeWidth={3.5}
              />
              {/* Faceless head (slightly hunched/tremoring) */}
              <circle
                cx={headTremor}
                cy={-116}
                r={33}
                fill={RED}
                stroke="#ff6b78"
                strokeWidth={3.5}
              />
              {/* Both arms bent upward clutching temples/ears */}
              <path
                d={`M-34,-48 Q-68,-74 -34,-118`}
                fill="none"
                stroke="#b81422"
                strokeWidth={18}
                strokeLinecap="round"
              />
              <path
                d={`M34,-48 Q68,-74 34,-118`}
                fill="none"
                stroke="#b81422"
                strokeWidth={18}
                strokeLinecap="round"
              />
              <circle cx={-32 + headTremor} cy={-118} r={10} fill="#ff4d5c" />
              <circle cx={32 + headTremor} cy={-118} r={10} fill="#ff4d5c" />
            </g>

            {/* Heavy bed blanket / duvet draping over both figures */}
            <path
              d="M-234,-26 Q-100,-42 14,-24 Q124,-10 234,-26 L246,120 L-246,120 Z"
              fill="#152338"
              stroke="#364f70"
              strokeWidth={4}
            />
            <path d="M-228,16 Q0,2 228,16" fill="none" stroke="#243957" strokeWidth={3} opacity={0.7} />
            {/* Bed footboard */}
            <rect x={-246} y={96} width={492} height={38} rx={6} fill="#0c1422" stroke="#2b405c" strokeWidth={3.5} />
          </g>
        </ParallaxLayer>

        {/* LAYER 4 (FG 1.72x blurred + FG_FOG 1.95x drifting mist in front of subject) */}
        <ForegroundIndoorFrame cam={cam} frame={frame} fogY={830} fogOpacity={0.19} />

        {/* Screen-space editorial HUD & stamp */}
        <DateStamp line1="NIGHT FILE · TAOS" line2="03:17 AM" />
        <g opacity={stampIn}>
          <BigText y={248} text="ONLY SOME CAN HEAR IT" size={40} color={GOLD} />
        </g>
        <g opacity={subIn}>
          <BigText y={306} text="A LOW ENGINE INSIDE YOUR SKULL" size={32} color={RED} />
        </g>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (230-720) TAOS 1991: Adobe desert town at night under mountains & moon,
// warm windows, sound rings over rooftops, distant diesel engine silhouette beyond
// the ridge with a question mark, Date stamp "TAOS, NEW MEXICO · 1991",
// framed evidence inset of taos-sim.jpg with slow zoom.
// Camera: Right-to-left pan (+54 -> -54), slight downward tilt (-14 -> +14), pull-back (+0.07 -> -0.02)
// ============================================================================
const Scene2 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 230, 240, 710, 720);
  const cam = makeCam(frame, 230, 720, 54, -54, -14, 14, 0.07, -0.02);

  // Framed simulation inset (taos-sim.jpg) fades in during 315..515 with slow zoom + pan
  const simOp = fadeWin(frame, 315, 338, 492, 516);
  const simZoom = 1.03 + interpolate(frame, [315, 516], [0, 0.11], clamp);
  const simPanX = interpolate(frame, [315, 516], [-8, 8], clamp);

  // Distant diesel engine silhouette + '?' appears beyond the ridge on narration (~522..670)
  const dieselOp = fadeWin(frame, 518, 542, 658, 682);
  const dieselVib = Math.sin(frame * 0.9) * 1.6;
  const silenceOp = interpolate(frame, [650, 675], [0, 1], clamp);
  const qPulse = 0.72 + 0.28 * Math.sin(frame * 0.18);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        {/* LAYER 1 (FAR 0.15x) */}
        <FarSkyLayer cam={cam} frame={frame} moonX={575} moonY={155} moonR={38} cloudOpacity={0.5} />

        {/* LAYER 2 (MID 0.45x): Sangre de Cristo mountains + distant diesel engine silhouette beyond ridge */}
        <MidDesertMountains cam={cam} horizonY={705} variant={0} />

        {/* Distant diesel engine silhouette beyond the mountain ridge with '?' (MID depth) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID} opacity={dieselOp}>
          <g transform={`translate(360,552)`}>
            {/* Subtle red radar/hum pulse behind the ridge */}
            <circle cx={0} cy={-22} r={145} fill="url(#redPulse)" opacity={0.85} />
            <HumRings
              cx={0}
              cy={-16}
              frame={frame}
              maxR={230}
              minR={30}
              count={5}
              ryRatio={0.42}
              color="#7cb3e0"
              accentColor={RED}
              accentEvery={2}
              speed={0.011}
              opacity={0.5}
            />
            {/* Distant diesel engine / generator block silhouette idling behind ridge */}
            <g transform={`translate(${dieselVib},0)`}>
              {/* Exhaust stack & faint rising smoke puffs */}
              <rect x={-52} y={-92} width={12} height={42} fill="#0a1220" stroke="#456085" strokeWidth={2} />
              {[0, 1, 2, 3].map((i) => {
                const drift = ((frame * 0.8 + i * 22) % 88);
                return (
                  <circle
                    key={i}
                    cx={-46 + drift * 0.65}
                    cy={-98 - drift * 0.55}
                    r={6 + i * 3.5}
                    fill="#4c6482"
                    opacity={Math.max(0, 0.34 - drift * 0.0038)}
                  />
                );
              })}
              {/* Heavy diesel engine block */}
              <rect x={-78} y={-52} width={156} height={58} rx={5} fill="#09111f" stroke={RED} strokeWidth={3} />
              <rect x={-62} y={-40} width={34} height={30} fill="#14233b" stroke="#364e70" strokeWidth={1.8} />
              <rect x={-18} y={-40} width={34} height={30} fill="#14233b" stroke="#364e70" strokeWidth={1.8} />
              <rect x={26} y={-40} width={36} height={30} fill="#14233b" stroke="#364e70" strokeWidth={1.8} />
              {/* Flywheel */}
              <circle cx={88} cy={-22} r={22} fill="#0a1220" stroke={RED} strokeWidth={3} />
              <circle cx={88} cy={-22} r={7} fill={RED} opacity={0.85} />
            </g>
            {/* Large glowing question mark above engine */}
            <text
              x={0}
              y={-106}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={900}
              fontSize={74}
              fill={GOLD}
              stroke="#04060f"
              strokeWidth={6}
              style={{paintOrder: 'stroke'}}
              opacity={qPulse}
            >
              ?
            </text>
            <text
              x={0}
              y={32}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={700}
              fontSize={20}
              fill={CREAM}
              letterSpacing={2}
            >
              DISTANT DIESEL ENGINE?
            </text>
          </g>
        </ParallaxLayer>

        {/* LAYER 3A (MAIN_BACK 0.85x): Back tier of Taos adobe houses + pulsing Hum rings over rooftops */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          {/* Concentric low-frequency Hum rings floating over the desert rooftops */}
          <HumRings
            cx={360}
            cy={735}
            frame={frame}
            maxR={410}
            minR={42}
            count={7}
            ryRatio={0.28}
            color="#72b3e3"
            accentColor={RED}
            accentEvery={3}
            speed={0.0085}
            opacity={0.5}
            strokeWidth={2.6}
          />
          <AdobeHouse x={60} y={765} w={132} h={74} lit={true} frame={frame} />
          <AdobeHouse x={255} y={756} w={156} h={84} lit={false} frame={frame} />
          <AdobeHouse x={455} y={762} w={144} h={78} lit={true} humRed={silenceOp > 0.2} frame={frame} />
          <AdobeHouse x={655} y={770} w={136} h={72} lit={false} frame={frame} />
        </ParallaxLayer>

        {/* LAYER 3B (MAIN 1.0x): Main Taos adobe neighborhood with warm glowing windows */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Desert street / dry arroyo path */}
          <path d="M-240,910 Q160,872 360,892 Q580,876 960,916 L960,1360 L-240,1360 Z" fill="#070e1b" stroke="#1e324f" strokeWidth={3} />
          <AdobeHouse x={122} y={892} w={184} h={104} lit={true} humRed={true} frame={frame} ladder />
          <AdobeHouse x={364} y={904} w={176} h={98} lit={silenceOp < 0.5} frame={frame} />
          <AdobeHouse x={602} y={890} w={186} h={106} lit={true} frame={frame} ladder />
        </ParallaxLayer>

        {/* LAYER 4 (FG 1.72x blurred desert framing + dust motes + FG_FOG 1.95x drifting fog) */}
        <ForegroundDesertFrame cam={cam} frame={frame} rockHeight={1.0} fogY={805} fogOpacity={0.23} />

        {/* Screen-space DateStamp & headers */}
        <DateStamp line1="TAOS, NEW MEXICO · 1991" line2="THE STEADY LOW HUM" />
        <BigText y={262} text="A STEADY, LOW HUM" size={42} color={GOLD} opacity={fadeWin(frame, 320, 344, 505, 525)} />
        <BigText y={262} text="BEYOND THE MOUNTAINS" size={38} color={CREAM} opacity={dieselOp} />
        <g opacity={silenceOp}>
          <BigText y={258} text="MOST NEIGHBORS" size={40} />
          <BigText y={314} text="HEARD SILENCE." size={46} color={RED} />
        </g>
        <Grain frame={frame} />
      </svg>

      {/* Framed evidence inset: taos-sim.jpg with slow zoom (like lighthouse-sim.jpg in reference) */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 332, opacity: simOp}}>
        <div
          style={{
            width: 540,
            height: 465,
            overflow: 'hidden',
            borderRadius: 14,
            border: '5px solid #f3ead8',
            boxShadow: '0 16px 42px rgba(0,0,0,0.82)',
            position: 'relative',
          }}
        >
          <Img
            src={staticFile('taos-sim.jpg')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 48%',
              transform: `translateX(${simPanX}px) scale(${simZoom})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '8px 14px',
              background: 'rgba(6,10,20,0.84)',
              borderTop: '2px solid #e11d2e',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 18,
              letterSpacing: 2,
              color: CREAM,
              textAlign: 'center',
            }}
          >
            TAOS BASIN · NIGHT
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (710-1125) INDOORS/LETTER: Interior wall vibrating subtly, resident
// writing a letter at a table under a warm lamp, newspaper front page element,
// envelope travelling to a Capitol/Congress building silhouette.
// Stamp "THE COMPLAINTS GO PUBLIC".
// Camera: Upward crane + diagonal left-to-right push (-36 -> +42, y: +28 -> -24, zoom: -0.01 -> +0.09)
// ============================================================================
const Scene3 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 710, 720, 1115, 1125);
  const cam = makeCam(frame, 710, 1125, -36, 42, 28, -24, -0.01, 0.09);

  // Subtle wall vibration strongest at start ("strongest indoors at night")
  const vibAmp = interpolate(frame, [715, 860, 1110], [2.4, 1.8, 0.8], clamp);
  const wallVibX = Math.sin(frame * 0.95) * vibAmp;
  const wallVibY = Math.cos(frame * 0.78) * vibAmp * 0.5;

  // Pen motion while resident writes
  const penX = Math.sin(frame * 0.36) * 14;
  const penY = Math.cos(frame * 0.72) * 3;
  const lampFlick = 0.9 + 0.1 * Math.sin(frame * 0.42);

  // Newspaper front page card (f860..1015)
  const newsOp = fadeWin(frame, 855, 878, 996, 1020);
  const cardFloat = Math.sin(frame * 0.05) * 4;

  // Capitol silhouette & flying envelope (f975..1120)
  const capOp = interpolate(frame, [965, 995], [0, 1], clamp);
  const envT = smoothGlide(interpolate(frame, [975, 1098], [0, 1], clamp));
  const envOp = fadeWin(frame, 972, 990, 1098, 1118);
  const envX = 165 + envT * 375;
  const envY = 720 - Math.sin(envT * Math.PI) * 215 - envT * 210;
  const envRot = -18 + envT * 26;
  const publicStampOp = interpolate(frame, [890, 916], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        {/* LAYER 1 (FAR 0.15x): Night sky visible through arched window */}
        <FarSkyLayer cam={cam} frame={frame} moonX={540} moonY={385} moonR={28} cloudOpacity={0.44} />

        {/* LAYER 2 (MID 0.45x): Vibrating interior adobe wall + arched window + Capitol dome silhouette */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <g transform={`translate(${wallVibX},${wallVibY})`}>
            {/* Overscanned plaster interior wall with arched window cutout on right */}
            <path
              d="M-300,-220 L1020,-220 L1020,1500 L-300,1500 Z M415,590 L415,418 A115,110 0 0 1 645,418 L645,590 Z"
              fill="url(#roomWallGrad)"
              fillRule="evenodd"
            />
            {/* Exposed wooden ceiling vigas */}
            {[-120, 40, 200, 360, 520, 680].map((vx, i) => (
              <rect key={i} x={vx} y={190} width={32} height={18} rx={4} fill="#1e1712" stroke="#3b2f24" strokeWidth={2} />
            ))}
            {/* Subtle acoustic ripple lines pulsing down the vibrating interior wall */}
            {[-40, 120, 280].map((rx, idx) => {
              const phase = frame * 0.25 + idx * 1.4;
              return (
                <path
                  key={idx}
                  d={`M${rx},260 Q${rx + 12 * Math.sin(phase)},420 ${rx},580 Q${rx - 12 * Math.sin(phase)},720 ${rx},860`}
                  fill="none"
                  stroke={idx === 1 ? RED : '#5e8fc2'}
                  strokeWidth={2.4}
                  opacity={0.28 + 0.15 * Math.sin(phase)}
                />
              );
            })}
            {/* Arched adobe window frame */}
            <path
              d="M415,590 L415,418 A115,110 0 0 1 645,418 L645,590 Z"
              fill="none"
              stroke="#344a69"
              strokeWidth={8}
            />
            <line x1={530} y1={308} x2={530} y2={590} stroke="#283c59" strokeWidth={4} />
            <line x1={415} y1={465} x2={645} y2={465} stroke="#283c59" strokeWidth={4} />

            {/* Capitol / Congress dome silhouette rising outside/right as delegation demands investigation */}
            <g transform="translate(530,588)" opacity={capOp}>
              <circle cx={0} cy={-86} r={108} fill="url(#redPulse)" opacity={0.6} />
              {/* Capitol base & colonnade */}
              <rect x={-96} y={-44} width={192} height={44} fill="#0c1526" stroke="#537299" strokeWidth={2.5} />
              {[-76, -54, -32, -10, 10, 32, 54, 76].map((cx, i) => (
                <line key={i} x1={cx} y1={-42} x2={cx} y2={-4} stroke="#365073" strokeWidth={4} />
              ))}
              {/* Rotunda drum & dome */}
              <rect x={-48} y={-86} width={96} height={42} fill="#101c30" stroke="#5a7aa3" strokeWidth={2.5} />
              <path d="M-46,-86 Q-44,-146 0,-156 Q44,-146 46,-86 Z" fill="#13223b" stroke="#7da0c9" strokeWidth={2.5} />
              {/* Cupola & finial */}
              <rect x={-12} y={-174} width={24} height={20} fill="#182a47" stroke="#8eb2db" strokeWidth={2} />
              <line x1={0} y1={-174} x2={0} y2={-194} stroke={GOLD} strokeWidth={3} />
              <text x={0} y={24} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={GOLD} letterSpacing={2}>
                CONGRESS
              </text>
            </g>
          </g>

          {/* Concentric Hum rings vibrating inside the adobe house */}
          <HumRings
            cx={220}
            cy={560}
            frame={frame}
            maxR={360}
            minR={32}
            count={6}
            color="#6ca4d6"
            accentColor={RED}
            accentEvery={2}
            speed={0.01}
            opacity={0.42}
          />
        </ParallaxLayer>

        {/* LAYER 3 (MAIN 1.0x): Writing table, warm desk lamp, faceless resident writing letter */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Wooden floor */}
          <rect x={-260} y={850} width={1240} height={650} fill="#070c17" />

          {/* Wooden desk on left-center */}
          <g transform="translate(265,765)">
            {/* Single warm desk lamp light pool */}
            <circle cx={-125} cy={-90} r={280} fill="url(#warmPool)" opacity={lampFlick} />
            <polygon points="-122,-84 -215,12 105,12 -74,-84" fill="#ffca66" opacity={0.13 * lampFlick} />

            {/* Desk lamp */}
            <rect x={-172} y={-12} width={52} height={12} rx={3} fill="#25344a" />
            <path d="M-146,-12 L-146,-86 L-108,-98" fill="none" stroke="#536b8a" strokeWidth={6} strokeLinecap="round" />
            <path d="M-128,-86 L-82,-104 L-70,-74 L-122,-64 Z" fill="#ffb84d" stroke="#ffe19e" strokeWidth={2.5} />

            {/* Letter pages on table */}
            <rect x={-64} y={-8} width={118} height={14} rx={2} fill={CREAM} />
            <rect x={-48} y={-14} width={96} height={10} rx={2} fill="#fff7e6" />

            {/* Faceless resident silhouette leaning over desk writing letter (RED subject accent) */}
            <g transform="translate(88,16)">
              <circle cx={-8} cy={-110} r={88} fill="url(#redPulse)" opacity={0.85} />
              {/* Chair back */}
              <rect x={28} y={-78} width={22} height={175} rx={5} fill="#141e30" stroke="#324663" strokeWidth={3} />
              {/* Leaning torso */}
              <path d="M-24,62 L-36,-62 Q-8,-90 26,-62 L34,62 Z" fill={RED} stroke="#ff6370" strokeWidth={3} />
              {/* Faceless head tilted down toward letter */}
              <circle cx={-26} cy={-106} r={30} fill={RED} stroke="#ff6370" strokeWidth={3} />
              {/* Writing arm & pen moving across letter */}
              <path
                d={`M-28,-46 Q-64,-22 ${-94 + penX},${-16 + penY}`}
                fill="none"
                stroke="#b51422"
                strokeWidth={17}
                strokeLinecap="round"
              />
              <line
                x1={-94 + penX}
                y1={-16 + penY}
                x2={-112 + penX}
                y2={-2 + penY}
                stroke={CREAM}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </g>

            {/* Wooden desk tabletop & legs */}
            <rect x={-210} y={0} width={385} height={24} rx={4} fill="#261c14" stroke="#523e2d" strokeWidth={3} />
            <rect x={-194} y={24} width={20} height={132} fill="#1b140e" stroke="#3d2e22" strokeWidth={2.5} />
            <rect x={140} y={24} width={20} height={132} fill="#1b140e" stroke="#3d2e22" strokeWidth={2.5} />
          </g>
        </ParallaxLayer>

        {/* LAYER 3C (MAIN_FRONT 1.15x): Flying envelope travelling to Capitol / Congress */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT} opacity={envOp}>
          {/* Dashed trajectory arc */}
          <path
            d="M165,720 Q340,425 540,510"
            fill="none"
            stroke={GOLD}
            strokeWidth={3.5}
            strokeDasharray="10 10"
            opacity={0.62}
          />
          {/* Animated cream envelope with red wax/priority band */}
          <g transform={`translate(${envX},${envY}) rotate(${envRot})`}>
            <rect x={-46} y={-28} width={92} height={56} rx={4} fill="#02050c" opacity={0.55} transform="translate(5,7)" />
            <rect x={-46} y={-28} width={92} height={56} rx={4} fill={CREAM} stroke="#2b374a" strokeWidth={3} />
            <path d="M-46,-28 L0,6 L46,-28" fill="none" stroke="#807563" strokeWidth={3} />
            <circle cx={0} cy={4} r={7.5} fill={RED} />
          </g>
        </ParallaxLayer>

        {/* LAYER 4 (FG 1.72x blurred indoor frame + FG_FOG 1.95x drifting indoor haze) */}
        <ForegroundIndoorFrame cam={cam} frame={frame} fogY={835} fogOpacity={0.17} />

        {/* Screen-space Newspaper Front Page Evidence Card */}
        <g transform={`translate(${360 - cam.x * 0.08},${468 + cardFloat}) rotate(-2.2)`} opacity={newsOp}>
          <rect x={-268} y={-168} width={552} height={352} rx={8} fill="#02050c" opacity={0.68} />
          <rect x={-276} y={-176} width={552} height={352} rx={6} fill={CREAM} />
          {/* Masthead */}
          <rect x={-276} y={-176} width={552} height={58} fill="#172030" />
          <text x={0} y={-138} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={CREAM} letterSpacing={4}>
            THE TAOS NEWS
          </text>
          <line x1={-252} y1={-106} x2={252} y2={-106} stroke="#26303f" strokeWidth={3} />
          {/* Front page headline */}
          <text x={0} y={-64} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={34} fill="#141a24">
            MYSTERIOUS HUM HAUNTS
          </text>
          <text x={0} y={-24} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={34} fill={RED}>
            SLEEPLESS RESIDENTS
          </text>
          {/* Simulated news columns */}
          <rect x={-248} y={4} width={224} height={140} rx={3} fill="#e5dac5" stroke="#bfb299" strokeWidth={2} />
          {[28, 52, 76, 100, 124].map((ly, i) => (
            <line key={i} x1={-232} y1={ly} x2={-40 - (i % 2) * 32} y2={ly} stroke="#595347" strokeWidth={5} strokeLinecap="round" />
          ))}
          <text x={18} y={36} fontFamily={MONO} fontWeight={700} fontSize={21} fill="#26303f">
            RESIDENT LETTER:
          </text>
          <text x={18} y={68} fontFamily={MONO} fontWeight={700} fontSize={20} fill="#3d4757">
            &quot;STRONGEST INDOORS
          </text>
          <text x={18} y={96} fontFamily={MONO} fontWeight={700} fontSize={20} fill="#3d4757">
            AT NIGHT... CANNOT
          </text>
          <text x={18} y={124} fontFamily={MONO} fontWeight={700} fontSize={20} fill="#3d4757">
            SLEEP.&quot;
          </text>
        </g>

        {/* Screen-space Stamp & headers */}
        <DateStamp line1="THE COMPLAINTS GO PUBLIC" line2="STRONGEST INDOORS AT NIGHT" />
        <BigText y={248} text="STRONGEST INDOORS AT NIGHT" size={34} color={GOLD} opacity={fadeWin(frame, 725, 748, 848, 868)} />
        <BigText y={248} text="THE COMPLAINTS GO PUBLIC" size={36} color={RED} opacity={publicStampOp * (1 - capOp * 0.9)} />
        <BigText y={248} text="CONGRESS DEMANDS AN INQUIRY" size={34} color={GOLD} opacity={capOp} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (1115-1780) SCIENTISTS 1993: Field investigation — van with antenna,
// sensitive microphone dish, seismic sensor spikes, electromagnetic monitor
// screens with flat lines, survey forms/map pins over the town,
// big counter "161 HEARERS · ~2%", stamp "1993 · THE INVESTIGATION".
// Camera: Right-to-left tracking (+58 -> -56), upward drift (+10 -> -16), dolly-in (-0.02 -> +0.08)
// ============================================================================
const Scene4 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1115, 1125, 1770, 1780);
  const cam = makeCam(frame, 1115, 1780, 58, -56, 10, -16, -0.02, 0.08);

  const labsOp = fadeWin(frame, 1180, 1205, 1365, 1390);
  const micHl = fadeWin(frame, 1375, 1395, 1435, 1455);
  const seisHl = fadeWin(frame, 1435, 1455, 1480, 1500);
  const emHl = fadeWin(frame, 1475, 1495, 1530, 1550);

  // Survey map & 161 counter phase (f1535..1775)
  const surveyOp = interpolate(frame, [1530, 1560], [0, 1], clamp);
  const countVal = Math.round(interpolate(frame, [1622, 1672], [0, 161], clamp));
  const counterOp = interpolate(frame, [1615, 1640], [0, 1], clamp);
  const pinsVisible = Math.floor(interpolate(frame, [1550, 1690], [0, 26], clamp));
  const scanX = ((frame * 2.4) % 108);
  const dishSweep = Math.sin(frame * 0.045) * 9;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        {/* LAYER 1 (FAR 0.15x) */}
        <FarSkyLayer cam={cam} frame={frame} moonX={150} moonY={155} moonR={32} cloudOpacity={0.48} />

        {/* LAYER 2 (MID 0.45x): Sangre de Cristo mountains + pulsing Hum rings across night valley */}
        <MidDesertMountains cam={cam} horizonY={715} variant={1} />
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <HumRings
            cx={360}
            cy={660}
            frame={frame}
            maxR={430}
            minR={38}
            count={6}
            ryRatio={0.34}
            color="#73b0de"
            accentColor={RED}
            accentEvery={3}
            speed={0.009}
            opacity={0.46}
          />
        </ParallaxLayer>

        {/* LAYER 3A (MAIN_BACK 0.85x): Field Research Van with roof mast/antenna & single warm headlight beam */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <g transform="translate(222,796)">
            {/* Single warm light source: van headlights + warm interior cabin glow */}
            <polygon points="122,-32 390,48 390,-72" fill="#ffd275" opacity={0.18} />
            <circle cx={128} cy={-26} r={90} fill="url(#warmPool)" opacity={0.75} />

            {/* Telescoping roof antenna mast */}
            <line x1={-36} y1={-114} x2={-36} y2={-236} stroke="#7c98ba" strokeWidth={5} />
            <line x1={-66} y1={-216} x2={-6} y2={-216} stroke="#9fb8d6" strokeWidth={3.5} />
            <line x1={-56} y1={-194} x2={-16} y2={-194} stroke="#9fb8d6" strokeWidth={3} />
            <circle cx={-36} cy={-240} r={5.5} fill={RED} opacity={0.5 + 0.5 * Math.sin(frame * 0.25)} />

            {/* Van chassis silhouette */}
            <path
              d="M-128,-108 L46,-108 L86,-66 L128,-54 L128,-4 L-128,-4 Z"
              fill="#111d30"
              stroke="#486487"
              strokeWidth={3.5}
            />
            {/* Warm illuminated cabin window & side stripe */}
            <polygon points="40,-98 78,-64 40,-64" fill="#ffca66" opacity={0.78} />
            <rect x={-110} y={-92} width={132} height={32} rx={3} fill="#0c1526" stroke="#364e70" strokeWidth={2} />
            <text x={-44} y={-70} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={CREAM} letterSpacing={2}>
              FIELD LAB
            </text>
            <line x1={-126} y1={-36} x2={126} y2={-36} stroke={RED} strokeWidth={4} opacity={0.85} />
            {/* Headlight */}
            <rect x={120} y={-38} width={10} height={18} rx={2} fill="#fff2b8" />
            {/* Wheels */}
            <circle cx={-74} cy={-2} r={24} fill="#060a12" stroke="#4c6482" strokeWidth={5} />
            <circle cx={-74} cy={-2} r={9} fill="#25364f" />
            <circle cx={78} cy={-2} r={24} fill="#060a12" stroke="#4c6482" strokeWidth={5} />
            <circle cx={78} cy={-2} r={9} fill="#25364f" />
          </g>
        </ParallaxLayer>

        {/* LAYER 3B (MAIN 1.0x): Sensitive Microphone Dish, Seismic Spikes, EM Monitor Screens, Faceless Scientists */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Desert ground strip */}
          <path d="M-260,828 Q160,806 360,822 Q580,808 980,832 L980,1360 L-260,1360 Z" fill="#070e1c" stroke="#1f3452" strokeWidth={3} />

          {/* 1. Sensitive Parabolic Microphone Dish on Tripod (left-center) */}
          <g transform="translate(152,852)">
            {micHl > 0.05 && (
              <circle cx={0} cy={-95} r={76} fill="none" stroke={GOLD} strokeWidth={4} opacity={micHl} />
            )}
            {/* Tripod legs */}
            <line x1={0} y1={-76} x2={-42} y2={26} stroke="#4e688a" strokeWidth={5} />
            <line x1={0} y1={-76} x2={42} y2={26} stroke="#4e688a" strokeWidth={5} />
            <line x1={0} y1={-76} x2={0} y2={30} stroke="#364d6b" strokeWidth={4} />
            {/* Sweeping parabolic dish */}
            <g transform={`translate(0,-94) rotate(${-22 + dishSweep})`}>
              <path d="M-42,-36 Q-12,0 -42,36 Q18,22 24,0 Q18,-22 -42,-36 Z" fill="#182840" stroke="#7da0c9" strokeWidth={3.5} />
              <line x1={-12} y1={0} x2={28} y2={0} stroke="#a6c4e6" strokeWidth={3} />
              <circle cx={30} cy={0} r={6} fill={RED} />
            </g>
            <text x={0} y={54} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#9fb3c8">
              ACOUSTIC MIC
            </text>
          </g>

          {/* 2. Seismic Sensor Spikes staked into desert ground (center) */}
          <g transform="translate(342,882)">
            {seisHl > 0.05 && (
              <rect x={-82} y={-56} width={164} height={96} rx={10} fill="none" stroke={GOLD} strokeWidth={4} opacity={seisHl} />
            )}
            {/* Connecting field cable */}
            <path d="M-54,-8 Q-20,16 0,-8 Q26,16 56,-8 Q110,18 164,-12" fill="none" stroke="#4c6482" strokeWidth={3} />
            {[-54, 0, 56].map((sx, i) => (
              <g key={i} transform={`translate(${sx},0)`}>
                {/* Steel spike driven into earth */}
                <polygon points="-5,-2 5,-2 0,24" fill="#8ca8c9" />
                <rect x={-12} y={-24} width={24} height={22} rx={3} fill="#1b2b42" stroke="#6f90b5" strokeWidth={2.5} />
                <circle cx={0} cy={-14} r={3.5} fill={RED} opacity={0.55 + 0.45 * Math.sin(frame * 0.2 + i)} />
                <line x1={0} y1={-24} x2={0} y2={-42} stroke="#8ca8c9" strokeWidth={2.5} />
              </g>
            ))}
            <text x={0} y={48} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#9fb3c8">
              SEISMIC SPIKES
            </text>
          </g>

          {/* 3. Electromagnetic Monitor Console with Flat-Line Screens (right) */}
          <g transform="translate(556,842)">
            {emHl > 0.05 && (
              <rect x={-96} y={-114} width={192} height={154} rx={10} fill="none" stroke={GOLD} strokeWidth={4} opacity={emHl} />
            )}
            {/* Field folding table & rack */}
            <rect x={-82} y={-8} width={164} height={14} rx={3} fill="#25344a" />
            <line x1={-66} y1={6} x2={-74} y2={62} stroke="#3c5270" strokeWidth={5} />
            <line x1={66} y1={6} x2={74} y2={62} stroke="#3c5270" strokeWidth={5} />
            {/* Dual EM oscilloscope monitors */}
            <rect x={-76} y={-96} width={152} height={88} rx={6} fill="#0e1726" stroke="#536f91" strokeWidth={3} />
            {/* Screen 1: flatline green/cyan trace */}
            <rect x={-64} y={-84} width={128} height={30} rx={3} fill="#050d14" stroke="#2a4559" strokeWidth={2} />
            <line x1={-58} y1={-69} x2={58} y2={-69} stroke="#4cd4a0" strokeWidth={2.5} />
            <circle cx={-54 + scanX} cy={-69} r={3.5} fill="#baffdf" />
            {/* Screen 2: flatline amber trace */}
            <rect x={-64} y={-46} width={128} height={30} rx={3} fill="#050d14" stroke="#2a4559" strokeWidth={2} />
            <line x1={-58} y1={-31} x2={58} y2={-31} stroke={GOLD} strokeWidth={2.5} />
            <circle cx={-54 + ((scanX + 54) % 108)} cy={-31} r={3.5} fill="#fff3b0" />
            <text x={0} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#9fb3c8">
              EM MONITORS
            </text>
          </g>

          {/* Two faceless field scientists (no facial details) */}
          <Figure x={252} y={892} s={0.62} arm={14} bob={Math.sin(frame * 0.06) * 2} />
          <Figure x={452} y={890} s={0.65} subject arm={-18} bob={Math.sin(frame * 0.06 + 2) * 2} />
        </ParallaxLayer>

        {/* LAYER 4 (FG 1.72x blurred desert rocks/brush + dust + FG_FOG 1.95x drifting mist) */}
        <ForegroundDesertFrame cam={cam} frame={frame} rockHeight={0.96} fogY={825} fogOpacity={0.21} />

        {/* Survey Form / Taos Town Map Pins Overlay (f1530..1775) */}
        <g transform={`translate(${360 - cam.x * 0.06},472)`} opacity={surveyOp}>
          <rect x={-278} y={-166} width={572} height={348} rx={12} fill="#02050c" opacity={0.72} />
          <rect x={-286} y={-174} width={572} height={348} rx={10} fill="#0b1526" stroke={CREAM} strokeWidth={4} />
          <rect x={-286} y={-174} width={572} height={48} rx={6} fill="#18263d" />
          <text x={0} y={-142} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={23} fill={CREAM} letterSpacing={2}>
            TAOS RESIDENT SURVEY · MAP PINS
          </text>

          {/* Stylized town road grid on left */}
          <g transform="translate(-110,16)">
            <rect x={-152} y={-124} width={304} height={248} rx={6} fill="#070e1c" stroke="#2b4263" strokeWidth={2.5} />
            {/* Town streets & highway */}
            {[-90, -30, 30, 90].map((gx, i) => (
              <line key={i} x1={gx} y1={-120} x2={gx} y2={120} stroke="#192b47" strokeWidth={2} />
            ))}
            {[-80, -25, 30, 85].map((gy, i) => (
              <line key={i} x1={-148} y1={gy} x2={148} y2={gy} stroke="#192b47" strokeWidth={2} />
            ))}
            <path d="M-148,96 Q-40,18 22,-18 Q84,-52 148,-108" fill="none" stroke="#395780" strokeWidth={4} />
            {/* Deterministic red hearer pins popping in over Taos */}
            {Array.from({length: 26}).map((_, i) => {
              if (i >= pinsVisible) return null;
              const px = -126 + rnd(i, 71) * 252;
              const py = -102 + rnd(i, 72) * 204;
              return (
                <g key={i} transform={`translate(${px},${py})`}>
                  <circle r={9} fill={RED} opacity={0.28} />
                  <circle r={4.5} fill={RED} stroke="#ff9aa3" strokeWidth={1.2} />
                </g>
              );
            })}
          </g>

          {/* Survey form checklist on right */}
          <g transform="translate(152,16)">
            <rect x={-102} y={-124} width={212} height={248} rx={6} fill={CREAM} />
            <text x={4} y={-92} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill="#182233">
              SURVEY FORM
            </text>
            <line x1={-86} y1={-78} x2={94} y2={-78} stroke="#2a3547" strokeWidth={2} />
            {['THOUSANDS', 'SURVEYED', 'ACROSS TAOS', 'COUNTY, NM'].map((txt, i) => (
              <text key={i} x={-84} y={-44 + i * 32} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#253042">
                {txt}
              </text>
            ))}
            <rect x={-84} y={76} width={176} height={34} rx={4} fill={RED} />
            <text x={4} y={99} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={CREAM} letterSpacing={1}>
              CLASSIFIED
            </text>
          </g>
        </g>

        {/* Big Counter: "161 HEARERS · ~2%" */}
        <g opacity={counterOp}>
          <rect x={76} y={668} width={568} height={86} rx={12} fill="rgba(7,12,24,0.9)" stroke={RED} strokeWidth={4} />
          <text
            x={360}
            y={726}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={44}
            fill={GOLD}
            letterSpacing={2}
          >
            {countVal} HEARERS · ~2%
          </text>
        </g>

        {/* Screen-space DateStamp & headers */}
        <DateStamp line1="1993 · THE INVESTIGATION" line2="FIELD MONITORING TEAM" />
        <g opacity={labsOp}>
          <BigText y={240} text="UNM · LOS ALAMOS · SANDIA" size={32} color={GOLD} />
          <BigText y={286} text="+ AIR FORCE LABORATORY" size={30} color={CREAM} />
        </g>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (1770-2280) MATCHING/NOTHING: Laboratory tone-matching —
// hearer silhouette with headphones turning a dial, frequency readout sweeping
// "32–80 Hz", waveform flattening to nothing, three instrument cards stamped
// "NO SOUND", "NO VIBRATION", "NO SIGNAL" in red.
// Camera: Dolly-out + downward tilt + left-to-right drift (-44 -> +44, y: -18 -> +18, zoom: +0.09 -> -0.01)
// ============================================================================
const Scene5 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1770, 1780, 2270, 2280);
  const cam = makeCam(frame, 1770, 2280, -44, 44, -18, 18, 0.09, -0.01);

  // Frequency sweep 32..80 Hz while hearer turns dial (f1810..2035)
  const sweepT = interpolate(frame, [1810, 2025], [0, 1], clamp);
  const hzVal = Math.round(32 + sweepT * 48);
  const dialAngle = -115 + sweepT * 230;

  // Waveform amplitude active during matching, then collapses to DEAD FLAT at f2042..2068!
  const waveAmp = interpolate(frame, [2038, 2068], [34, 0], clamp);
  const isFlat = frame >= 2060;
  const lampFlick = 0.9 + 0.1 * Math.sin(frame * 0.35);

  // Three red-stamped instrument cards appear synced to narration:
  // "no airborne sound" (~2065), "no ground vibration" (~2135), "no electromagnetic signal" (~2190)
  const card1Op = interpolate(frame, [2062, 2082], [0, 1], clamp);
  const card2Op = interpolate(frame, [2132, 2152], [0, 1], clamp);
  const card3Op = interpolate(frame, [2188, 2208], [0, 1], clamp);
  const matchHeaderOp = fadeWin(frame, 1785, 1808, 2032, 2052);
  const nothingHeaderOp = interpolate(frame, [2048, 2070], [0, 1], clamp);

  // Build deterministic oscilloscope SVG path (sweeping sine wave -> flat line)
  const wavePoints = Array.from({length: 56}).map((_, i) => {
    const x = -215 + (i / 55) * 430;
    const freq = 0.24 + sweepT * 0.26;
    const y = Math.sin(i * freq + frame * 0.28) * waveAmp;
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        {/* LAYER 1 (FAR 0.15x): Night sky visible through high narrow lab window */}
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={190} moonR={26} cloudOpacity={0.42} />

        {/* LAYER 2 (MID 0.45x): Acoustic lab baffle wall + large wall oscilloscope display */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          {/* Overscanned lab wall with high observation window cutout */}
          <path
            d="M-300,-220 L1020,-220 L1020,1500 L-300,1500 Z M470,150 L470,235 L685,235 L685,150 Z"
            fill="url(#roomWallGrad)"
            fillRule="evenodd"
          />
          {/* Acoustic soundproof tile grid */}
          {Array.from({length: 10}).map((_, i) => (
            <line key={i} x1={-220 + i * 116} y1={260} x2={-220 + i * 116} y2={920} stroke="#142138" strokeWidth={2} />
          ))}
          {Array.from({length: 6}).map((_, i) => (
            <line key={i} x1={-260} y1={310 + i * 105} x2={980} y2={310 + i * 105} stroke="#142138" strokeWidth={2} />
          ))}
          <rect x={470} y={150} width={215} height={85} fill="none" stroke="#364e70" strokeWidth={5} />

          {/* Large Wall Oscilloscope & Frequency Readout Monitor */}
          <g transform="translate(360,445)">
            <rect x={-248} y={-112} width={496} height={224} rx={12} fill="#0a1220" stroke="#425d80" strokeWidth={5} />
            <rect x={-228} y={-92} width={456} height={146} rx={6} fill="#040a12" stroke="#223852" strokeWidth={2.5} />
            {/* Oscilloscope grid */}
            {[-150, -75, 0, 75, 150].map((gx, i) => (
              <line key={i} x1={gx} y1={-90} x2={gx} y2={52} stroke="#102536" strokeWidth={1.5} />
            ))}
            {[-54, -18, 18].map((gy, i) => (
              <line key={i} x1={-226} y1={gy} x2={226} y2={gy} stroke="#102536" strokeWidth={1.5} />
            ))}
            {/* Active sweeping waveform -> flattens to dead red line */}
            <g transform="translate(0,-19)">
              <path
                d={wavePoints}
                fill="none"
                stroke={isFlat ? RED : '#52e0b8'}
                strokeWidth={isFlat ? 3.5 : 4.2}
                strokeLinecap="round"
              />
            </g>
            {/* Digital frequency readout strip at bottom of oscilloscope */}
            <text x={-216} y={92} fontFamily={MONO} fontWeight={900} fontSize={28} fill={isFlat ? RED : GOLD} letterSpacing={2}>
              {isFlat ? '0.00 Hz · FLAT' : `${hzVal} Hz`}
            </text>
            <text x={216} y={92} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={24} fill={CREAM} letterSpacing={2}>
              32–80 Hz
            </text>
          </g>
        </ParallaxLayer>

        {/* LAYER 3 (MAIN 1.0x): Lab console, warm console lamp, hearer silhouette with headphones turning dial */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Lab floor */}
          <rect x={-260} y={850} width={1240} height={650} fill="#060b16" />

          {/* Single warm laboratory desk lamp glow */}
          <circle cx={535} cy={705} r={240} fill="url(#warmPool)" opacity={0.75 * lampFlick} />

          {/* Hearer faceless silhouette wearing oversized headphones turning the frequency dial */}
          <g transform="translate(238,835)">
            {/* Concentric Hum rings STILL pulsing slowly around the hearer's headphones */}
            <HumRings
              cx={0}
              cy={-165}
              frame={frame}
              maxR={265}
              minR={34}
              count={6}
              color="#72b0de"
              accentColor={RED}
              accentEvery={2}
              speed={0.011}
              opacity={0.5}
              strokeWidth={2.5}
            />
            <circle cx={0} cy={-130} r={96} fill="url(#redPulse)" opacity={0.9} />
            {/* Seated torso */}
            <path d="M-54,48 L-42,-104 Q0,-128 42,-104 L54,48 Z" fill={RED} stroke="#ff6370" strokeWidth={3.5} />
            {/* Faceless head (back/profile silhouette — no face) */}
            <circle cx={0} cy={-162} r={34} fill={RED} stroke="#ff6370" strokeWidth={3.5} />
            {/* Large studio headphones over head */}
            <path d="M-40,-164 A42,44 0 0 1 40,-164" fill="none" stroke="#182233" strokeWidth={11} strokeLinecap="round" />
            <rect x={-48} y={-182} width={18} height={38} rx={7} fill="#1d2b40" stroke="#7d9ab8" strokeWidth={3} />
            <rect x={30} y={-182} width={18} height={38} rx={7} fill="#1d2b40" stroke="#7d9ab8" strokeWidth={3} />
            {/* Right arm reaching out to turn the rotary tone dial */}
            <path d="M36,-86 Q112,-78 178,-62" fill="none" stroke="#b51422" strokeWidth={19} strokeLinecap="round" />
            <circle cx={182} cy={-62} r={11} fill="#ff4d5c" />
          </g>

          {/* Tone Generator Console & Rotary Frequency Dial */}
          <g transform="translate(462,796)">
            {/* Console table */}
            <rect x={-295} y={32} width={540} height={24} rx={4} fill="#141f33" stroke="#364e70" strokeWidth={3} />
            {/* Tone generator chassis */}
            <rect x={-96} y={-92} width={224} height={124} rx={8} fill="#101b2e" stroke="#4f6c8f" strokeWidth={3.5} />
            <text x={16} y={-64} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill={CREAM} letterSpacing={2}>
              TONE GENERATOR
            </text>
            {/* Rotating Frequency Dial */}
            <g transform="translate(-26,-16)">
              <circle r={34} fill="#1a2840" stroke="#85a6cc" strokeWidth={3.5} />
              <circle r={24} fill="#0c1526" />
              <g transform={`rotate(${dialAngle})`}>
                <line x1={0} y1={-6} x2={0} y2={-26} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
              </g>
              <circle r={5} fill={RED} />
            </g>
            {/* Mini LED readout */}
            <rect x={24} y={-44} width={88} height={36} rx={4} fill="#050a12" stroke="#2c4463" strokeWidth={2} />
            <text x={68} y={-19} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={GOLD}>
              {hzVal}Hz
            </text>
            <text x={68} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#8ca6c4">
              32–80 Hz
            </text>
          </g>
        </ParallaxLayer>

        {/* LAYER 4 (FG 1.72x blurred lab frame + FG_FOG 1.95x drifting haze) */}
        <ForegroundIndoorFrame cam={cam} frame={frame} fogY={845} fogOpacity={0.16} />

        {/* Three Instrument Evidence Cards Stamped in RED: NO SOUND / NO VIBRATION / NO SIGNAL */}
        {[
          {op: card1Op, y: 382, label: 'ACOUSTIC MIC · AIRBORNE', stamp: 'NO SOUND', rot: -1.4},
          {op: card2Op, y: 520, label: 'SEISMIC ARRAY · GROUND', stamp: 'NO VIBRATION', rot: 1.3},
          {op: card3Op, y: 658, label: 'EM MONITOR · SPECTRUM', stamp: 'NO SIGNAL', rot: -1.1},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${360 - cam.x * 0.06},${c.y}) rotate(${c.rot})`} opacity={c.op}>
            <rect x={-262} y={-50} width={540} height={114} rx={8} fill="#02050c" opacity={0.72} />
            <rect x={-270} y={-58} width={540} height={114} rx={8} fill={CREAM} stroke="#1d2738" strokeWidth={3} />
            <rect x={-270} y={-58} width={540} height={34} rx={5} fill="#182233" />
            <text x={-250} y={-35} fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
              {c.label}
            </text>
            {/* Flat sensor trace line */}
            <line x1={-246} y1={16} x2={-28} y2={16} stroke="#36465c" strokeWidth={3} strokeDasharray="6 4" />
            <line x1={-246} y1={16} x2={-28} y2={16} stroke="#182233" strokeWidth={3.5} />
            {/* Bold RED stamp box */}
            <g transform="translate(116,14) rotate(-5)">
              <rect x={-134} y={-28} width={268} height={54} rx={5} fill="none" stroke={RED} strokeWidth={5.5} />
              <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={RED} letterSpacing={2}>
                {c.stamp}
              </text>
            </g>
          </g>
        ))}

        {/* Screen-space DateStamp & headers */}
        <DateStamp line1="TONE MATCHING · LAB" line2="EDGE OF HUMAN HEARING" />
        <g opacity={matchHeaderOp}>
          <BigText y={244} text="8 OF 10 MATCHED: 32–80 Hz" size={36} color={GOLD} />
        </g>
        <g opacity={nothingHeaderOp}>
          <BigText y={244} text="INSTRUMENTS FOUND NOTHING" size={36} color={RED} />
        </g>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (2270-2679) CLOSING: Lone figure on rooftop/desert road under HUGE moon,
// rings still pulsing, three question cards "TINNITUS? MACHINE? SOMETHING ELSE?",
// end title card THE HUM held to final frame with "COULD YOU HEAR IT?".
// Camera: Pull-back dolly-out (+0.10 -> -0.02) + crane-up (+18 -> -20) + right-to-left drift (+40 -> -44)
// ============================================================================
const Scene6 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2270, 2280], [0, 1], clamp);
  const cam = makeCam(frame, 2270, 2679, 40, -44, 18, -20, 0.1, -0.02);

  // Three question cards timed to narration (f2330..2512) then clearing for title card
  const qClear = interpolate(frame, [2496, 2518], [1, 0], clamp);
  const q1Op = interpolate(frame, [2326, 2344], [0, 1], clamp) * qClear;
  const q2Op = interpolate(frame, [2386, 2404], [0, 1], clamp) * qClear;
  const q3Op = interpolate(frame, [2430, 2450], [0, 1], clamp) * qClear;

  // End title card THE HUM held to final frame 2679 + "COULD YOU HEAR IT?"
  const titleIn = interpolate(frame, [2518, 2542], [0, 1], clamp);
  const titleScale = interpolate(frame, [2518, 2546], [1.34, 1], clamp);
  const subIn = interpolate(frame, [2544, 2566], [0, 1], clamp);
  const hookQIn = interpolate(frame, [2592, 2614], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        {/* LAYER 1 (FAR 0.15x): HUGE luminous moon over Taos night sky */}
        <FarSkyLayer cam={cam} frame={frame} moonX={360} moonY={335} moonR={84} cloudOpacity={0.46} />

        {/* LAYER 2 (MID 0.45x): Sangre de Cristo mountain ridge + distant warm adobe horizon dots */}
        <MidDesertMountains cam={cam} horizonY={745} variant={2} />
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          {/* Concentric Hum rings still pulsing slowly across the huge moon & desert horizon */}
          <HumRings
            cx={360}
            cy={335}
            frame={frame}
            maxR={420}
            minR={88}
            count={6}
            color="#88bfe8"
            accentColor={RED}
            accentEvery={3}
            speed={0.0075}
            opacity={0.42}
            strokeWidth={2.5}
          />
          {/* Tiny warm glow points of distant Taos town along basin floor */}
          {[145, 188, 242, 488, 535, 582].map((lx, i) => (
            <circle key={i} cx={lx} cy={742 + (i % 2) * 5} r={3.2} fill="#ffca66" opacity={0.72} />
          ))}
        </ParallaxLayer>

        {/* LAYER 3 (MAIN 1.0x): Desert road receding to mountains + low adobe rooftop ledge + lone faceless figure */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Receding empty desert road */}
          <polygon points="342,745 378,745 645,1280 75,1280" fill="#0b1322" stroke="#243a59" strokeWidth={3} />
          {/* Dashed gold highway centerline */}
          {[0, 1, 2, 3, 4].map((i) => {
            const y0 = 768 + i * 74;
            const h = 24 + i * 10;
            return (
              <line
                key={i}
                x1={360}
                y1={y0}
                x2={360}
                y2={y0 + h}
                stroke={GOLD}
                strokeWidth={3 + i * 0.9}
                opacity={0.42}
              />
            );
          })}

          {/* Single warm roadside / rooftop porch lantern on left edge */}
          <g transform="translate(152,852)">
            <circle cx={0} cy={-26} r={140} fill="url(#warmPool)" opacity={0.62} />
            <line x1={0} y1={48} x2={0} y2={-34} stroke="#3c506b" strokeWidth={5} />
            <circle cx={0} cy={-36} r={8} fill="#ffd98a" />
          </g>

          {/* Low adobe rooftop parapet / roadside overlook ledge */}
          <rect x={210} y={892} width={300} height={18} rx={3} fill="#141f33" stroke="#364f70" strokeWidth={3} />

          {/* Pulsing Hum rings radiating around the lone figure */}
          <HumRings
            cx={360}
            cy={815}
            frame={frame}
            maxR={260}
            minR={32}
            count={5}
            ryRatio={0.35}
            color="#7cb3e0"
            accentColor={RED}
            accentEvery={2}
            speed={0.01}
            opacity={0.48}
          />

          {/* Lone faceless figure (hooded/back of head, RED subject accent) gazing at the moon & horizon */}
          <Figure x={360} y={894} s={0.84} subject hood arm={8} bob={Math.sin(frame * 0.05) * 2.5} />
        </ParallaxLayer>

        {/* LAYER 4 (FG 1.72x blurred roadside rocks/brush + dust + FG_FOG 1.95x drifting closing mist) */}
        <ForegroundDesertFrame cam={cam} frame={frame} rockHeight={1.06} fogY={820} fogOpacity={0.23} />

        {/* Three Question Cards: TINNITUS? / MACHINE? / SOMETHING ELSE? */}
        {[
          {op: q1Op, y: 478, text: 'TINNITUS?', sub: 'INTERNAL AUDITORY', color: CREAM, rot: -1.6},
          {op: q2Op, y: 582, text: 'MACHINE?', sub: 'HIDDEN INDUSTRIAL SOURCE', color: GOLD, rot: 1.4},
          {op: q3Op, y: 686, text: 'SOMETHING ELSE?', sub: 'BEYOND OUR INSTRUMENTS', color: RED, rot: -1.1},
        ].map((q, idx) => (
          <g key={idx} transform={`translate(${360 - cam.x * 0.06},${q.y}) rotate(${q.rot})`} opacity={q.op}>
            <rect x={-232} y={-36} width={480} height={84} rx={8} fill="#02050c" opacity={0.72} />
            <rect x={-240} y={-44} width={480} height={84} rx={8} fill="#0b1526" stroke={q.color} strokeWidth={4} />
            <text
              x={0}
              y={-2}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={900}
              fontSize={34}
              fill={q.color}
              letterSpacing={3}
            >
              {q.text}
            </text>
            <text
              x={0}
              y={26}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={700}
              fontSize={16}
              fill="#9fb3c8"
              letterSpacing={2}
            >
              {q.sub}
            </text>
          </g>
        ))}

        <DateStamp line1="TAOS, NEW MEXICO" line2="UNEXPLAINED SINCE 1991" opacity={qClear} />
        <Grain frame={frame} />
      </svg>

      {/* End Title Card: THE HUM typewriter stamp held to final frame with COULD YOU HEAR IT? */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 196}}>
        <div
          style={{
            opacity: titleIn,
            transform: `scale(${titleScale})`,
            padding: '16px 42px',
            border: `6px solid ${RED}`,
            borderRadius: 10,
            background: 'rgba(6, 10, 20, 0.78)',
            boxShadow: '0 0 42px rgba(225,29,46,0.35), 0 12px 32px rgba(0,0,0,0.8)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontWeight: 900,
              fontSize: 84,
              letterSpacing: 8,
              color: GOLD,
              whiteSpace: 'nowrap',
              textShadow: '0 0 32px rgba(255,210,31,0.5), 0 6px 0 rgba(0,0,0,0.9)',
            }}
          >
            THE HUM
          </div>
        </div>
        <div
          style={{
            opacity: subIn,
            marginTop: 18,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 28,
            letterSpacing: 3,
            color: CREAM,
            textShadow: '0 3px 0 rgba(0,0,0,0.9)',
          }}
        >
          TAOS, NEW MEXICO — 1991
        </div>
        <div
          style={{
            opacity: hookQIn,
            marginTop: 22,
            fontFamily: MONO,
            fontWeight: 900,
            fontSize: 36,
            letterSpacing: 3,
            color: RED,
            textShadow: '0 0 22px rgba(225,29,46,0.45), 0 3px 0 rgba(0,0,0,0.95)',
          }}
        >
          COULD YOU HEAR IT?
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Word-by-word captions matching REFERENSI-25D.jsx exactly
const Captions = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  let active = -1;
  PHRASES.forEach(([a, b], i) => {
    if (t >= WORDS[a][1] - 0.04 && t <= WORDS[b - 1][2] + 0.22) active = i;
  });
  if (active < 0) return null;
  const [a, b] = PHRASES[active];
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
          fontSize: 45,
          lineHeight: 1.25,
          textTransform: 'uppercase',
        }}
      >
        {WORDS.slice(a, b).map(([w, s], i) => (
          <span
            key={i}
            style={{
              color: t >= s - 0.03 ? GOLD : '#f4f6f9',
              textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 -2px 0 #000',
              marginRight: 12,
            }}
          >
            {w}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const ZelvaTaos = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-taos.mp3')} />
      {frame < 245 && <Scene1 />}
      {frame >= 230 && frame < 725 && <Scene2 />}
      {frame >= 710 && frame < 1130 && <Scene3 />}
      {frame >= 1115 && frame < 1785 && <Scene4 />}
      {frame >= 1770 && frame < 2285 && <Scene5 />}
      {frame >= 2270 && <Scene6 />}
      <Captions />
    </AbsoluteFill>
  );
};
