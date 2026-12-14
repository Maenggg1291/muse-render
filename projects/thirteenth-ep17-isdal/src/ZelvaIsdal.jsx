import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_isdal';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep17 THE WOMAN WITH NO NAME — The Isdal Woman (84.8s, 2545 frames @30fps)
// Night File 2.5D parallax edition: dark navy night, single warm light source, red = subject,
// faceless figures only, evidence inserts, typewriter date stamps, explicit multi-depth parallax.
// Beats:
// 1 Hook (0-140) | 2 Discovery (130-640) | 3 Autopsy File (630-1060) |
// 4 Suitcases + sim inset (1050-1585) | 5 Aliases / Room 407 (1575-2020) |
// 6 Teeth / Isotope / Closing (2010-2545)

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const MONO = 'Courier New, monospace';

// Explicit depth parallax factors (camera pan & dolly scale multiply by depth)
const DEPTH = {
  FAR: 0.15,       // moon, stars, distant clouds
  MID: 0.45,       // distant Norwegian peaks, station arches, hotel corridors, maps
  MAIN_BACK: 0.85, // architectural back plane, walls, pine ridges, key board
  MAIN: 1.0,       // primary subject, hikers, desk, suitcases, register, lab lightbox
  MAIN_FRONT: 1.15,// near-subject plane (fanned passports, foreground props, snowflakes)
  FG: 1.72,        // large blurred dark framing silhouettes (rocks, pines, pillars, desk edges)
  FG_FOG: 1.95,    // drifting foreground fog bands crossing in front of subject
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

// Shared SVG defs for atmospheric lighting, depth-of-field blur, and soft mist
const SceneDefs = () => (
  <defs>
    <linearGradient id="nfsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#03050d" />
      <stop offset="52%" stopColor="#091326" />
      <stop offset="100%" stopColor="#142642" />
    </linearGradient>
    <linearGradient id="snowMidGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#14233b" />
      <stop offset="50%" stopColor="#0b1526" />
      <stop offset="100%" stopColor="#040812" />
    </linearGradient>
    <linearGradient id="deskGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#171f2e" />
      <stop offset="48%" stopColor="#0d131f" />
      <stop offset="100%" stopColor="#050810" />
    </linearGradient>
    <linearGradient id="horizonHaze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#26436b" stopOpacity="0" />
      <stop offset="55%" stopColor="#2c4c78" stopOpacity="0.22" />
      <stop offset="100%" stopColor="#0b172b" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="fogBandGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#8ca9c9" stopOpacity="0" />
      <stop offset="28%" stopColor="#a7c2de" stopOpacity="0.85" />
      <stop offset="72%" stopColor="#94b2d1" stopOpacity="0.78" />
      <stop offset="100%" stopColor="#8ca9c9" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="lampCone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.34" />
      <stop offset="55%" stopColor="#ffae42" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="vig" cx="50%" cy="46%" r="76%">
      <stop offset="58%" stopColor="#000" stopOpacity="0" />
      <stop offset="100%" stopColor="#000" stopOpacity="0.64" />
    </radialGradient>
    <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8f1ff" stopOpacity="0.42" />
      <stop offset="38%" stopColor="#8fb2db" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#5d82b0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lanternPool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcb66" stopOpacity="0.38" />
      <stop offset="48%" stopColor="#ff9e3d" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="redAura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.45" />
      <stop offset="52%" stopColor="#e11d2e" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="isotopeGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.72" />
      <stop offset="38%" stopColor="#e11d2e" stopOpacity="0.36" />
      <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
    </radialGradient>
    <filter id="fgBlur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.8" />
    </filter>
    <filter id="fogSoft" x="-20%" y="-45%" width="140%" height="190%">
      <feGaussianBlur stdDeviation="9" />
    </filter>
  </defs>
);

// LAYER 1 (FAR, 0.15x): Overscanned sky, twinkling stars, pale moon, slow drifting clouds
const FarSkyLayer = ({cam, frame, moonX = 590, moonY = 128, storm = 0.25}) => {
  const cloudDrift1 = ((frame * (0.28 + storm * 0.25)) % 1360) - 260;
  const cloudDrift2 = ((frame * (0.18 + storm * 0.18) + 640) % 1360) - 260;
  const cloudDrift3 = ((frame * (0.36 + storm * 0.3) + 320) % 1360) - 260;
  const cloudFill = storm > 0.5 ? '#122038' : '#182b47';
  const cloudRim = storm > 0.5 ? '#263d5e' : '#314d75';

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      {/* Overscanned sky canvas (-260..980 x -220..1500) */}
      <rect x={-260} y={-220} width={1240} height={1720} fill="url(#nfsky)" />

      {/* Deterministic starfield */}
      <g opacity={storm > 0.6 ? 0.52 : 0.85}>
        {Array.from({length: 105}).map((_, i) => {
          const sx = -200 + rnd(i, 11) * 1120;
          const sy = -140 + rnd(i, 12) * 860;
          const r = 0.65 + rnd(i, 13) * 1.35;
          const tw = 0.72 + 0.28 * Math.sin(frame * (0.04 + rnd(i, 14) * 0.05) + i * 2.1);
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={r}
              fill="#cfe4ff"
              opacity={(0.22 + rnd(i, 15) * 0.55) * tw}
            />
          );
        })}
      </g>

      {/* Pale winter moon & atmospheric halo */}
      <g transform={`translate(${moonX},${moonY})`}>
        <circle r={130} fill="url(#moonHalo)" opacity={storm > 0.6 ? 0.68 : 1} />
        <circle r={30} fill="#dfe8f5" opacity={storm > 0.6 ? 0.6 : 0.84} />
        <circle cx={-8} cy={-6} r={7} fill="#b8c9e0" opacity={0.32} />
        <circle cx={9} cy={7} r={5} fill="#b8c9e0" opacity={0.28} />
        <circle cx={-3} cy={12} r={4} fill="#b8c9e0" opacity={0.22} />
      </g>

      {/* Distant slow-drifting cloud bands */}
      <g opacity={storm > 0.5 ? 0.74 : 0.5}>
        {[
          {x: cloudDrift1, y: 175, s: 1.05},
          {x: cloudDrift1 - 1360, y: 175, s: 1.05},
          {x: cloudDrift2, y: 270, s: 0.9},
          {x: cloudDrift2 - 1360, y: 270, s: 0.9},
          {x: cloudDrift3, y: 390, s: 1.15},
          {x: cloudDrift3 - 1360, y: 390, s: 1.15},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-210,18 Q-150,-28 -75,-12 Q-10,-46 72,-18 Q145,-34 215,8 Q240,26 205,36 L-215,36 Q-245,28 -210,18 Z"
              fill={cloudFill}
            />
            <path
              d="M-185,12 Q-130,-20 -70,-8 Q-5,-38 70,-14 Q132,-26 190,6"
              fill="none"
              stroke={cloudRim}
              strokeWidth={2.5}
              opacity={0.48}
            />
          </g>
        ))}
      </g>

      {/* Distant horizon haze */}
      <rect x={-260} y={620} width={1240} height={260} fill="url(#horizonHaze)" />
    </ParallaxLayer>
  );
};

// Deterministic multi-depth snowfall for outdoor Norwegian winter scenes
const SnowLayer = ({
  cam,
  frame,
  depth = DEPTH.MAIN_FRONT,
  count = 46,
  speedMul = 1,
  sizeMul = 1,
  opacity = 0.7,
  wind = -0.55,
  salt = 60,
}) => (
  <ParallaxLayer cam={cam} depth={depth}>
    <g opacity={opacity}>
      {Array.from({length: count}).map((_, i) => {
        const sp = (1.1 + rnd(i, salt + 1) * 1.9) * speedMul;
        const baseX = rnd(i, salt + 2) * 1280;
        const drift = frame * wind * (0.7 + rnd(i, salt + 3) * 0.6);
        const sway = Math.sin((frame + i * 19) * 0.032) * 18;
        const x = (((baseX + drift + sway) % 1280) + 1280) % 1280 - 280;
        const y = ((rnd(i, salt + 4) * 1580 + frame * sp) % 1580) - 180;
        const r = (1.4 + rnd(i, salt + 5) * 2.4) * sizeMul;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            fill="#e4f0ff"
            opacity={0.35 + rnd(i, salt + 6) * 0.55}
          />
        );
      })}
    </g>
  </ParallaxLayer>
);

// Drifting foreground fog bands (DEPTH.FG_FOG = 1.95x) crossing IN FRONT of the main subject
const FogBandsLayer = ({cam, frame, fogOpacity = 0.2, fogY = 790, speed = 1}) => {
  const fogX1 = -340 + ((frame * 1.25 * speed) % 1560);
  const fogX2 = -340 + ((frame * 0.85 * speed + 760) % 1560);
  const fogX3 = 1180 - ((frame * 1.05 * speed + 420) % 1560);

  if (fogOpacity <= 0.01) return null;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
      <g filter="url(#fogSoft)">
        <ellipse cx={fogX1} cy={fogY} rx={330} ry={44} fill="url(#fogBandGrad)" opacity={fogOpacity} />
        <ellipse cx={fogX1 - 1560} cy={fogY} rx={330} ry={44} fill="url(#fogBandGrad)" opacity={fogOpacity} />
        <ellipse cx={fogX2} cy={fogY + 112} rx={390} ry={52} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.85} />
        <ellipse cx={fogX2 - 1560} cy={fogY + 112} rx={390} ry={52} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.85} />
        <ellipse cx={fogX3} cy={fogY - 92} rx={270} ry={34} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.62} />
      </g>
    </ParallaxLayer>
  );
};

// Blurred dark foreground corner framing silhouettes (DEPTH.FG = 1.72x)
const ForegroundFrame = ({cam, mode = 'rocks', heightScale = 1}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.FG}>
    {mode === 'rocks' && (
      <>
        <g filter="url(#fgBlur)" opacity={0.88}>
          <path
            d={`M-320,1520 L-320,${1040 - 155 * heightScale} L-170,${980 - 145 * heightScale} L-55,${1015 - 120 * heightScale} L48,${1075 - 88 * heightScale} L152,${1148 - 45 * heightScale} L218,1520 Z`}
            fill="#02050b"
          />
          <path
            d={`M1040,1520 L1040,${1025 - 165 * heightScale} L885,${968 - 150 * heightScale} L762,${1008 - 125 * heightScale} L658,${1072 - 86 * heightScale} L556,${1145 - 42 * heightScale} L495,1520 Z`}
            fill="#02050b"
          />
        </g>
        <path
          d={`M-310,1520 L-310,${1055 - 140 * heightScale} L-160,${998 - 135 * heightScale} L-52,${1030 - 110 * heightScale} L42,${1088 - 78 * heightScale} L138,${1158 - 35 * heightScale} L198,1520 Z`}
          fill="#040812"
          stroke="#192d4a"
          strokeWidth={3}
        />
        <path
          d={`M1030,1520 L1030,${1040 - 150 * heightScale} L878,${985 - 140 * heightScale} L758,${1022 - 115 * heightScale} L664,${1085 - 76 * heightScale} L570,${1155 - 32 * heightScale} L515,1520 Z`}
          fill="#040812"
          stroke="#192d4a"
          strokeWidth={3}
        />
      </>
    )}

    {mode === 'interior' && (
      <g filter="url(#fgBlur)" opacity={0.86}>
        {/* Dark foreground pillar/frame edges left & right + bottom table ledge */}
        <path d="M-320,-220 L55,-220 L24,420 L48,1520 L-320,1520 Z" fill="#02040a" />
        <path d="M1040,-220 L665,-220 L696,420 L672,1520 L1040,1520 Z" fill="#02040a" />
        <path d="M-320,1135 Q360,1112 1040,1135 L1040,1520 L-320,1520 Z" fill="#02040a" opacity={0.78} />
      </g>
    )}

    {mode === 'station' && (
      <g filter="url(#fgBlur)" opacity={0.88}>
        {/* Foreground iron station stanchion left & bench corner right */}
        <path d="M-320,-220 L58,-220 L58,1520 L-320,1520 Z" fill="#02050c" />
        <rect x={44} y={-220} width={22} height={1740} fill="#050b16" />
        <path d="M1040,860 L725,950 L620,1120 L565,1520 L1040,1520 Z" fill="#02050c" />
        <path d="M-320,955 L110,1045 L178,1520 L-320,1520 Z" fill="#02050c" />
      </g>
    )}

    {mode === 'lab' && (
      <g filter="url(#fgBlur)" opacity={0.86}>
        {/* Foreground blurred microscope/flask silhouettes at corners */}
        <path d="M-320,1520 L-320,860 L-28,895 L18,965 L22,1040 L92,1150 L145,1520 Z" fill="#02050b" />
        <path d="M-40,895 L-18,790 L22,790 L38,895 Z" fill="#030712" />
        <path d="M1040,1520 L1040,840 L740,888 L690,990 L630,1130 L575,1520 Z" fill="#02050b" />
        <rect x={695} y={760} width={34} height={155} rx={8} fill="#030712" />
      </g>
    )}
  </ParallaxLayer>
);

// Editorial HUD components (copied from reference structure)
const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={92} fontSize={30} fill={CREAM} letterSpacing={1.5}>{line1}</text>
    <text x={44} y={134} fontSize={24} fill="#9fb3c8" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={152} x2={360} y2={152} stroke={RED} strokeWidth={4} />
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

const StampBadge = ({x = 360, y = 268, text, rot = -3, opacity = 1, scale = 1, color = RED, w = 480}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <rect x={-w / 2} y={-34} width={w} height={68} rx={6} fill="#050812" fillOpacity={0.78} stroke={color} strokeWidth={5} />
    <text
      x={0}
      y={11}
      textAnchor="middle"
      fontFamily={MONO}
      fontWeight={900}
      fontSize={30}
      fill={color}
      letterSpacing={3}
    >
      {text}
    </text>
  </g>
);

const Lantern = ({x, y, frame, s = 1}) => {
  const flick = 0.86 + 0.14 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={240} fill="url(#lanternPool)" opacity={flick} />
      <circle r={135} fill="#ffb84d" opacity={0.14 * flick} />
      <circle r={62} fill="#ffb84d" opacity={0.24 * flick} />
      <rect x={-13} y={-26} width={26} height={40} rx={5} fill="#1a1206" stroke="#ffb84d" strokeWidth={3} />
      <circle cy={-6} r={9} fill="#ffd98a" opacity={flick} />
      <line x1={0} y1={-26} x2={0} y2={-44} stroke="#ffb84d" strokeWidth={4} />
    </g>
  );
};

// Overhead warm lamp fixture casting single warm cone
const OverheadLamp = ({x = 360, y = 230, frame = 0, coneH = 620, coneW = 540}) => {
  const flick = 0.93 + 0.07 * Math.sin(frame * 0.42) * Math.cos(frame * 0.23);
  return (
    <g transform={`translate(${x},${y})`}>
      <line x1={0} y1={-320} x2={0} y2={0} stroke="#36465c" strokeWidth={4} />
      {/* Warm light cone */}
      <polygon
        points={`-26,18 26,18 ${coneW / 2},${coneH} ${-coneW / 2},${coneH}`}
        fill="url(#lampCone)"
        opacity={flick}
      />
      {/* Lamp shade */}
      <path d="M-48,22 Q0,-18 48,22 Z" fill="#182233" stroke="#536b8a" strokeWidth={3} />
      <ellipse cx={0} cy={22} rx={48} ry={8} fill="#ffcf70" opacity={0.85 * flick} />
      <circle cx={0} cy={26} r={11} fill="#fff3cc" opacity={flick} />
    </g>
  );
};

// Faceless hooded woman (red = subject, zero facial features, back/hood silhouette)
const HoodedWoman = ({x, y, s = 1, bob = 0, opacity = 1, glow = 1}) => (
  <g transform={`translate(${x},${y + bob}) scale(${s})`} opacity={opacity}>
    {glow > 0.01 && <circle cy={-165} r={140} fill="url(#redAura)" opacity={glow} />}
    <ellipse cx={0} cy={6} rx={58} ry={13} fill="#02050b" opacity={0.62} />
    {/* Long belted trench coat silhouette */}
    <path
      d="M-56,0 L-38,-148 L-48,-222 Q-28,-248 0,-252 Q28,-248 48,-222 L38,-148 L56,0 Z"
      fill={RED}
      stroke="#ff5a68"
      strokeWidth={3}
    />
    {/* Coat shadow & belt crease */}
    <path d="M4,-250 Q28,-246 48,-222 L38,-148 L56,0 L12,0 Z" fill="#8f0f1b" opacity={0.48} />
    <path d="M-40,-148 Q0,-140 40,-148" fill="none" stroke="#6b0b14" strokeWidth={7} strokeLinecap="round" />
    {/* Deep hood obscuring head completely (faceless) */}
    <path
      d="M-34,-244 C-44,-282 -30,-326 0,-328 C30,-326 44,-282 34,-244 Q0,-232 -34,-244 Z"
      fill={RED}
      stroke="#ff6b77"
      strokeWidth={3}
    />
    <path
      d="M-24,-256 C-28,-282 -18,-310 0,-312 C14,-310 20,-288 16,-258 Z"
      fill="#47070d"
      opacity={0.78}
    />
  </g>
);

// Faceless standing figure (witness / hiker / child)
const Figure = ({x, y, s = 1, subject = false, arm = 0, bob = 0, opacity = 1, rot = 0}) => {
  const fill = subject ? RED : '#0a0e16';
  const stroke = subject ? '#ff5a68' : 'rgba(225,29,46,0.52)';
  return (
    <g transform={`translate(${x},${y + bob}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      {subject && <circle cy={-95} r={88} fill={RED} opacity={0.2} />}
      <ellipse cx={0} cy={4} rx={36} ry={9} fill="#02050b" opacity={0.55} />
      <circle cy={-168} r={28} fill={fill} stroke={stroke} strokeWidth={3} />
      <path d="M-34,0 L-26,-118 Q0,-138 26,-118 L34,0 Z" fill={fill} stroke={stroke} strokeWidth={3} />
      <line x1={-24} y1={-108} x2={-56} y2={-108 + arm} stroke={fill} strokeWidth={16} strokeLinecap="round" />
      <line x1={24} y1={-108} x2={56} y2={-108 - arm} stroke={fill} strokeWidth={16} strokeLinecap="round" />
    </g>
  );
};

// Nordic snow-dusted pine tree silhouette
const PineTree = ({x, y, s = 1, fill = '#0b1424', snow = true, opacity = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
    <rect x={-7} y={-34} width={14} height={36} fill="#080e1a" />
    <polygon points="0,-210 -42,-130 42,-130" fill={fill} />
    <polygon points="0,-168 -56,-78 56,-78" fill={fill} />
    <polygon points="0,-120 -68,-26 68,-26" fill={fill} />
    {snow && (
      <g fill="#7fa2c9" opacity={0.34}>
        <polygon points="0,-210 -22,-168 18,-172" />
        <polygon points="-14,-154 -40,-116 8,-122" />
        <polygon points="-18,-104 -48,-64 14,-72" />
      </g>
    )}
  </g>
);

// Evidence dossier card (from reference)
const Evidence = ({x, y, w, h, title, lines, rot = -2, opacity = 1, stamp}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2 + 8} y={-h / 2 + 12} width={w} height={h} rx={8} fill="#02050c" opacity={0.68} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={CREAM} />
    <rect x={-w / 2} y={-h / 2} width={w} height={52} fill="#1c2433" />
    <text
      x={0}
      y={-h / 2 + 35}
      textAnchor="middle"
      fontFamily={MONO}
      fontWeight={700}
      fontSize={24}
      fill={CREAM}
      letterSpacing={2}
    >
      {title}
    </text>
    {lines.map((ln, i) => (
      <text
        key={i}
        x={-w / 2 + 26}
        y={-h / 2 + 102 + i * 44}
        fontFamily={MONO}
        fontWeight={700}
        fontSize={ln.size || 25}
        fill={ln.color || '#26303f'}
      >
        {ln.text}
      </text>
    ))}
    {stamp && (
      <g transform={`rotate(-11) translate(0,${h / 2 - 54})`}>
        <rect x={-172} y={-32} width={344} height={60} fill="none" stroke={RED} strokeWidth={6} rx={6} />
        <text
          y={11}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={900}
          fontSize={32}
          fill={RED}
          letterSpacing={3}
        >
          {stamp}
        </text>
      </g>
    )}
  </g>
);

// Deterministic film grain + full-screen vignette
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

// ============================================================================
// BEAT 1 (0-140): HOOK — Eight passports fanned on dark table under lamp,
// red hooded woman silhouette behind, stamp "8 PASSPORTS · 8 NAMES"
// Camera: left-to-right slow push (-44 -> +44, y +12 -> -10, zoom -0.02 -> +0.09)
// ============================================================================
const PASSPORT_PALETTES = [
  {fill: '#3c141c', stroke: '#7a3340', label: 'PASSEPORT'},
  {fill: '#14243d', stroke: '#3c5b87', label: 'PASSPORT'},
  {fill: '#162f28', stroke: '#3e6e5f', label: 'REISEPASS'},
  {fill: '#2b1b36', stroke: '#5f4375', label: 'PASPOORT'},
  {fill: '#3a1a1a', stroke: '#7d4141', label: 'PASSEPORT'},
  {fill: '#192a40', stroke: '#4c6d94', label: 'PASS'},
  {fill: '#262118', stroke: '#695b42', label: 'REISEPASS'},
  {fill: '#40141c', stroke: '#8c3242', label: 'PASSEPORT'},
];

const Scene1 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 0, 10, 130, 140);
  const cam = makeCam(frame, 0, 140, -44, 44, 12, -10, -0.02, 0.09);

  const stampIn = interpolate(frame, [14, 28], [0, 1], clamp);
  const stampScale = interpolate(frame, [14, 30], [1.28, 1], clamp);
  const noneHers = interpolate(frame, [74, 96], [0, 1], clamp);
  const bob = Math.sin(frame * 0.07) * 3.5;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={135} storm={0.35} />

        {/* MID (0.45x): distant Norwegian mountain ridge seen through tall night window */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <path
            d="M-260,720 L-120,560 L40,610 L190,485 L350,585 L520,468 L690,575 L880,505 L980,720 L980,1280 L-260,1280 Z"
            fill="#0b172b"
            stroke="#203859"
            strokeWidth={2.5}
          />
        </ParallaxLayer>

        {/* MAIN_BACK (0.85x): dark archive room walls framing tall arched night window + warm overhead lamp */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <path
            d="M-260,-220 L980,-220 L980,1500 L-260,1500 Z M170,190 L550,190 L550,660 L170,660 Z"
            fill="#070d18"
            fillRule="evenodd"
          />
          <rect x={170} y={190} width={380} height={470} fill="none" stroke="#253b59" strokeWidth={8} />
          <line x1={360} y1={190} x2={360} y2={660} stroke="#1d304a" strokeWidth={5} />
          <line x1={170} y1={425} x2={550} y2={425} stroke="#1d304a" strokeWidth={5} />
          <OverheadLamp x={360} y={248} frame={frame} coneH={690} coneW={640} />
        </ParallaxLayer>

        {/* MAIN (1.0x): faceless red hooded woman standing silently behind the desk */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <HoodedWoman x={360} y={845} s={1.15} bob={bob} opacity={0.94} glow={1} />
        </ParallaxLayer>

        {/* MAIN_FRONT (1.15x): dark wooden table + 8 fanned passports under warm spotlight */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          {/* Overscanned tabletop */}
          <path d="M-280,768 L1000,768 L1040,1460 L-320,1460 Z" fill="url(#deskGrad)" stroke="#2c415e" strokeWidth={4} />
          <ellipse cx={360} cy={875} rx={310} ry={95} fill="#ffb84d" opacity={0.14} />

          {/* Eight passport booklets fanned across the table */}
          <g transform="translate(360,885)">
            {PASSPORT_PALETTES.map((p, i) => {
              const appear = interpolate(frame, [4 + i * 5, 22 + i * 5], [0, 1], clamp);
              const t = i / 7 - 0.5; // -0.5 .. +0.5
              const angle = t * 62 * appear;
              const px = t * 340;
              const py = Math.abs(t) * 44 + (1 - appear) * 35;
              return (
                <g key={i} transform={`translate(${px},${py}) rotate(${angle})`} opacity={appear}>
                  <rect x={-48} y={-74} width={96} height={138} rx={6} fill="#02050c" opacity={0.55} transform="translate(6,10)" />
                  <rect x={-48} y={-74} width={96} height={138} rx={6} fill={p.fill} stroke={p.stroke} strokeWidth={3} />
                  <line x1={-40} y1={-74} x2={-40} y2={64} stroke="#0a0e17" strokeWidth={3} opacity={0.7} />
                  {/* Embossed gold emblem & passport text */}
                  <circle cx={4} cy={-8} r={19} fill="none" stroke={GOLD} strokeWidth={2.2} opacity={0.72} />
                  <circle cx={4} cy={-8} r={9} fill={GOLD} opacity={0.35} />
                  <text
                    x={4}
                    y={-42}
                    textAnchor="middle"
                    fontFamily={MONO}
                    fontWeight={700}
                    fontSize={10.5}
                    fill={GOLD}
                    opacity={0.85}
                    letterSpacing={1}
                  >
                    {p.label}
                  </text>
                  <line x1={-22} y1={32} x2={30} y2={32} stroke={GOLD} strokeWidth={2} opacity={0.55} />
                  <line x1={-14} y1={42} x2={22} y2={42} stroke={GOLD} strokeWidth={1.5} opacity={0.4} />
                </g>
              );
            })}
          </g>
        </ParallaxLayer>

        <ForegroundFrame cam={cam} mode="interior" />
        <FogBandsLayer cam={cam} frame={frame} fogOpacity={0.21} fogY={770} speed={0.95} />

        {/* Screen-space editorial HUD */}
        <DateStamp line1="CASE 134/70" line2="BERGEN, NORWAY" />
        <StampBadge
          x={360}
          y={254}
          text="8 PASSPORTS · 8 NAMES"
          rot={-2.5}
          opacity={stampIn}
          scale={stampScale}
          color={CREAM}
          w={490}
        />
        <BigText y={342} text="NOT ONE OF THEM WAS HERS" size={34} color={RED} opacity={noneHers} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (130-640): DISCOVERY — Snowy Isdalen valley, steep rocky slopes,
// pine trees, man + 2 small daughters with lantern finding scattered belongings
// (umbrella, boots, bottle — NO body), clothing tags close-up cut/rubbed away.
// Camera: right-to-left sweeping pan (+52 -> -52, y -14 -> +16, zoom 0 -> +0.08)
// ============================================================================
const Scene2 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 130, 140, 630, 640);
  const cam = makeCam(frame, 130, 640, 52, -52, -14, 16, 0, 0.08);

  const valleyHeader = fadeWin(frame, 230, 255, 405, 425);
  const foundHeader = fadeWin(frame, 420, 442, 504, 522);
  const labelsCardOp = fadeWin(frame, 510, 535, 624, 638);
  const snipMove = interpolate(frame, [535, 585], [0, 1], clamp);
  const bob = Math.sin(frame * 0.075) * 3;
  const lanternFlick = 0.88 + 0.12 * Math.sin(frame * 0.85);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={580} moonY={124} storm={0.55} />

        {/* MID (0.45x): steep snowy V-shaped Isdalen ("Ice Valley") mountain walls */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          {/* Left steep valley wall */}
          <path
            d="M-300,320 L-120,415 L75,555 L265,695 L385,780 L385,1120 L-300,1120 Z"
            fill="#0d1a30"
            stroke="#2b456b"
            strokeWidth={3}
          />
          {/* Right steep valley wall */}
          <path
            d="M1020,295 L810,410 L615,565 L425,705 L310,795 L310,1120 L1020,1120 Z"
            fill="#0a1528"
            stroke="#243c5e"
            strokeWidth={3}
          />
          {/* Pale moonlit snow ridges on slopes */}
          <path d="M-240,360 L-75,455 L95,585 L220,685" fill="none" stroke="#85a6cc" strokeWidth={5} opacity={0.32} />
          <path d="M960,340 L765,455 L585,595 L445,700" fill="none" stroke="#85a6cc" strokeWidth={5} opacity={0.28} />
        </ParallaxLayer>

        {/* Mid snowfall */}
        <SnowLayer cam={cam} frame={frame} depth={DEPTH.MID} count={36} speedMul={0.75} sizeMul={0.75} opacity={0.48} salt={70} />

        {/* MAIN_BACK (0.85x): rugged snowy slopes & Nordic pine forest */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <path
            d="M-280,580 L-80,665 L120,765 L355,815 L590,745 L820,635 L1000,560 L1000,1480 L-280,1480 Z"
            fill="url(#snowMidGrad)"
            stroke="#274061"
            strokeWidth={3}
          />
          <PineTree x={-45} y={710} s={1.08} fill="#081120" />
          <PineTree x={75} y={762} s={0.96} fill="#0a1526" />
          <PineTree x={182} y={795} s={0.78} fill="#0c182c" />
          <PineTree x={555} y={770} s={0.86} fill="#091324" />
          <PineTree x={662} y={725} s={1.05} fill="#07101f" />
          <PineTree x={785} y={665} s={1.15} fill="#060d1a" />
        </ParallaxLayer>

        {/* MAIN (1.0x): Snowy rocky hollow — father + 2 young daughters with lantern,
            and scattered personal belongings among rocks (umbrella, boots, bottle — NO body) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Snowy ground contour */}
          <path
            d="M-280,865 Q60,828 360,852 Q660,832 1000,872 L1000,1480 L-280,1480 Z"
            fill="#0b1526"
            stroke="#365378"
            strokeWidth={3.5}
          />
          {/* Snow drifts */}
          <ellipse cx={230} cy={908} rx={210} ry={34} fill="#1d324f" opacity={0.5} />
          <ellipse cx={525} cy={925} rx={195} ry={30} fill="#182b45" opacity={0.46} />

          {/* Warm lantern ground pool reaching toward scattered belongings */}
          <ellipse cx={395} cy={905} rx={220} ry={58} fill="#ffbc52" opacity={0.14 * lanternFlick} />

          {/* Scattered boulders on right-center */}
          <path d="M405,916 L448,848 L518,832 L578,864 L625,922 Z" fill="#0d1626" stroke="#314969" strokeWidth={3} />
          <path d="M485,935 L540,875 L615,868 L665,916 L678,945 Z" fill="#09111f" stroke="#283d59" strokeWidth={3} />
          {/* Snow caps on boulders */}
          <path d="M448,848 L518,832 L548,848 L480,858 Z" fill="#a8c3e0" opacity={0.34} />

          {/* Scattered belongings among rocks (umbrella, rubber boots, bottle, dark scarf edge — NO corpse) */}
          <g transform="translate(472,912)">
            {/* Bent dark umbrella */}
            <line x1={-62} y1={14} x2={26} y2={-22} stroke="#8ea4bf" strokeWidth={4} strokeLinecap="round" />
            <path d="M-28,-4 Q-4,-34 28,-22 Q0,-10 -28,-4 Z" fill="#182336" stroke="#4f6785" strokeWidth={2.5} />
            <path d="M-62,14 Q-72,20 -64,28" fill="none" stroke="#a6895b" strokeWidth={4} strokeLinecap="round" />

            {/* Pair of rubber boots */}
            <g transform="translate(52,16)">
              <path d="M-12,-28 L4,-28 L8,4 L22,8 L22,15 L-12,15 Z" fill="#141c29" stroke="#536b8a" strokeWidth={2.5} />
              <path d="M24,-22 L38,-22 L42,6 L54,10 L54,16 L24,16 Z" fill="#101724" stroke="#455b78" strokeWidth={2.5} />
            </g>

            {/* Tipped glass bottle */}
            <g transform="translate(-14,24) rotate(-18)">
              <rect x={-18} y={-8} width={30} height={16} rx={4} fill="#1f3a36" stroke="#7fb3a8" strokeWidth={2} />
              <rect x={12} y={-4} width={11} height={8} rx={2} fill="#2a4d47" stroke="#7fb3a8" strokeWidth={2} />
            </g>

            {/* Subtle red fabric accent on rocks (implies missing identity without any graphic body) */}
            <path
              d="M12,-40 Q36,-54 64,-36 Q46,-28 24,-30 Z"
              fill={RED}
              opacity={0.78}
              stroke="#ff6370"
              strokeWidth={2}
            />
          </g>

          {/* Father + two young daughters (faceless dark silhouettes with warm lantern) */}
          <g transform="translate(215,918)">
            <Figure x={-68} y={4} s={0.44} arm={14} bob={bob * 0.7} />
            <Figure x={-26} y={8} s={0.5} arm={-10} bob={Math.sin(frame * 0.075 + 1.4) * 2.2} />
            <Figure x={36} y={0} s={0.78} arm={-28} bob={bob} />
            <Lantern x={88} y={-86 + bob} frame={frame} s={1.08} />
          </g>
        </ParallaxLayer>

        {/* Near snowfall */}
        <SnowLayer cam={cam} frame={frame} depth={DEPTH.MAIN_FRONT} count={48} speedMul={1.15} sizeMul={1.05} opacity={0.72} salt={80} />

        {/* Blurred foreground boulders + close heavy snow + drifting icy valley fog */}
        <ForegroundFrame cam={cam} mode="rocks" heightScale={1.04} />
        <SnowLayer cam={cam} frame={frame} depth={DEPTH.FG} count={18} speedMul={1.65} sizeMul={1.55} opacity={0.52} salt={90} />
        <FogBandsLayer cam={cam} frame={frame} fogOpacity={0.25} fogY={805} speed={1.15} />

        {/* Close-up evidence card: cut & rubbed-away clothing tags (frames 510-638) */}
        <g transform={`translate(${360 - cam.x * 0.08},525)`} opacity={labelsCardOp}>
          <rect x={-278} y={-168} width={556} height={336} rx={12} fill="#02050c" opacity={0.72} transform="translate(8,12)" />
          <rect x={-278} y={-168} width={556} height={336} rx={10} fill="#101929" stroke={CREAM} strokeWidth={4} />
          <rect x={-278} y={-168} width={556} height={50} rx={6} fill="#1c2638" />
          <text x={0} y={-135} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={23} fill={CREAM} letterSpacing={2}>
            EVIDENCE — GARMENT LABELS
          </text>

          {/* Stylized dark coat collar curve */}
          <path d="M-210,-60 Q0,-105 210,-60 L230,115 L-230,115 Z" fill="#182233" stroke="#364b69" strokeWidth={3} />
          <path d="M-195,-52 Q0,-92 195,-52" fill="none" stroke="#536b8a" strokeWidth={2.5} strokeDasharray="8 6" />

          {/* Left sewn label: cut out with jagged scissor notch */}
          <g transform="translate(-95,-18) rotate(-4)">
            <polygon
              points="-68,-34 68,-34 68,6 42,-6 22,12 2,-8 -20,10 -44,-4 -68,10"
              fill={CREAM}
              stroke="#9e9584"
              strokeWidth={2}
            />
            <line x1={-56} y1={-22} x2={56} y2={-22} stroke="#8f8676" strokeWidth={2} strokeDasharray="6 4" />
            {/* Animated dashed cut line */}
            <line
              x1={-76}
              y1={8}
              x2={-76 + 154 * snipMove}
              y2={2}
              stroke={RED}
              strokeWidth={4}
              strokeDasharray="8 6"
            />
            <text x={0} y={54} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill={RED}>
              CUT OUT
            </text>
          </g>

          {/* Right sewn label: rubbed blank/scratched away */}
          <g transform="translate(105,-14) rotate(3)">
            <rect x={-68} y={-34} width={136} height={70} rx={3} fill={CREAM} stroke="#9e9584" strokeWidth={2} />
            {/* Rubbed smudge streaks */}
            <path d="M-46,-8 L42,-12 M-50,6 L48,2 M-38,20 L34,18" stroke="#b8af9e" strokeWidth={7} strokeLinecap="round" opacity={0.85} />
            <text x={0} y={64} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill={GOLD}>
              RUBBED BLANK
            </text>
          </g>

          <g transform="translate(0,118) rotate(-4)">
            <rect x={-148} y={-24} width={296} height={46} rx={5} fill="none" stroke={RED} strokeWidth={4} />
            <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={RED} letterSpacing={3}>
              NO TRACE OF ORIGIN
            </text>
          </g>
        </g>

        {/* Screen-space HUD */}
        <DateStamp line1="29 NOV 1970 · ISDALEN, BERGEN" line2="THE ICE VALLEY, NORWAY" />
        <BigText y={248} text="A FATHER AND TWO DAUGHTERS" size={34} opacity={valleyHeader} />
        <BigText y={298} text="INTO THE ICE VALLEY" size={38} color={GOLD} opacity={valleyHeader} />
        <BigText y={258} text="SCATTERED AMONG THE ROCKS" size={36} color={CREAM} opacity={foundHeader} />
        <BigText y={258} text="EVERY LABEL ERASED" size={40} color={RED} opacity={labelsCardOp} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (630-1060): AUTOPSY FILE — Clinical evidence desk: Case 134/70 folder,
// pill bottle silhouette, abstract lung/airway diagram with soot specks,
// red question marks, stamp "LIKELY SUICIDE?"
// Camera: upward crane tilt + gentle drift (-18 -> +24, y +34 -> -28, zoom -0.02 -> +0.09)
// ============================================================================
const Scene3 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 630, 640, 1050, 1060);
  const cam = makeCam(frame, 630, 1060, -18, 24, 34, -28, -0.02, 0.09);

  const pillsHl = fadeWin(frame, 648, 668, 742, 762);
  const lungsHl = fadeWin(frame, 742, 764, 886, 906);
  const stampIn = interpolate(frame, [900, 916], [0, 1], clamp);
  const stampScale = interpolate(frame, [900, 920], [1.4, 1], clamp);
  const qMarksIn = interpolate(frame, [948, 976], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={132} storm={0.3} />

        {/* MID (0.45x): distant Bergen roofs & dim frosted window blinds */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <path d="M-260,620 L-80,550 L80,585 L220,520 L420,570 L610,510 L980,590 L980,1280 L-260,1280 Z" fill="#0a1426" />
          {[190, 230, 270, 310, 350, 390, 430].map((by, idx) => (
            <line key={idx} x1={-220} y1={by} x2={940} y2={by} stroke="#070e1c" strokeWidth={12} opacity={0.48} />
          ))}
        </ParallaxLayer>

        {/* MAIN_BACK (0.85x): precinct forensic archive wall & warm overhead desk lamp */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <rect x={-260} y={420} width={1240} height={1080} fill="#080f1c" />
          <line x1={-260} y1={420} x2={980} y2={420} stroke="#233754" strokeWidth={5} />
          <OverheadLamp x={360} y={240} frame={frame} coneH={740} coneW={680} />
        </ParallaxLayer>

        {/* MAIN (1.0x): Clinical evidence desk — CASE 134/70 folder, pill bottle, lung schematic card */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Overscanned evidence desk */}
          <path d="M-280,510 L1000,510 L1040,1480 L-320,1480 Z" fill="url(#deskGrad)" stroke="#2b405c" strokeWidth={4} />
          <ellipse cx={360} cy={765} rx={340} ry={180} fill="#ffbf59" opacity={0.11} />

          {/* Manila Case File Folder: CASE 134/70 */}
          <g transform="translate(245,730) rotate(-3)">
            <rect x={-168} y={-205} width={336} height={410} rx={8} fill="#02050c" opacity={0.62} transform="translate(10,14)" />
            {/* Folder tab */}
            <path d="M-168,-205 L-35,-205 L-18,-234 L-168,-234 Z" fill="#c7b58f" />
            <rect x={-168} y={-205} width={336} height={410} rx={8} fill="#d6c6a3" stroke="#8c7d5e" strokeWidth={3} />
            {/* Inner clinical report sheet */}
            <rect x={-148} y={-176} width={296} height={362} rx={4} fill={CREAM} />
            <rect x={-148} y={-176} width={296} height={48} fill="#1b2434" />
            <text x={0} y={-144} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={CREAM} letterSpacing={2}>
              CASE 134/70
            </text>
            <text x={-130} y={-96} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#26303f">
              SUBJECT: UNIDENTIFIED
            </text>
            <line x1={-130} y1={-82} x2={130} y2={-82} stroke="#8f8676" strokeWidth={2} />
            <text x={-130} y={-48} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#26303f">
              TOXICOLOGY:
            </text>
            <text x={-130} y={-20} fontFamily={MONO} fontWeight={700} fontSize={19} fill={RED}>
              50+ SLEEPING PILLS
            </text>
            <text x={-130} y={22} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#26303f">
              RESPIRATORY:
            </text>
            <text x={-130} y={50} fontFamily={MONO} fontWeight={700} fontSize={19} fill="#1b2434">
              SOOT IN AIRWAYS
            </text>
            <text x={-130} y={92} fontFamily={MONO} fontWeight={700} fontSize={17} fill="#5c6470">
              NAME: [ REDACTED ]
            </text>
            <rect x={-130} y={114} width={215} height={18} fill="#1c2433" opacity={0.85} />
            <rect x={-130} y={142} width={160} height={16} fill="#1c2433" opacity={0.65} />
          </g>

          {/* Pill bottle silhouette + scattered pills (bottom-left of desk) */}
          <g transform="translate(155,955)">
            {pillsHl > 0.05 && (
              <circle r={88} fill="none" stroke={GOLD} strokeWidth={4} strokeDasharray="10 6" opacity={pillsHl} />
            )}
            <g transform="rotate(-14)">
              <rect x={-46} y={-24} width={72} height={48} rx={6} fill="#3d2410" stroke="#c98942" strokeWidth={3} />
              <rect x={26} y={-18} width={16} height={36} rx={3} fill={CREAM} stroke="#8f8676" strokeWidth={2} />
              <rect x={-32} y={-14} width={44} height={28} rx={2} fill={CREAM} opacity={0.9} />
              <line x1={-24} y1={-4} x2={4} y2={-4} stroke="#26303f" strokeWidth={3} />
              <line x1={-24} y1={6} x2={-2} y2={6} stroke={RED} strokeWidth={3} />
            </g>
            {/* Small scattered sleeping pills */}
            {[
              {px: 56, py: 22},
              {px: 76, py: 6},
              {px: 92, py: 28},
              {px: 66, py: 40},
              {px: 108, py: 12},
              {px: 44, py: 44},
            ].map((p, idx) => (
              <g key={idx} transform={`translate(${p.px},${p.py})`}>
                <ellipse cx={2} cy={4} rx={9} ry={5} fill="#02050c" opacity={0.5} />
                <circle r={7.5} fill={CREAM} stroke="#9fb3c8" strokeWidth={1.8} />
                <line x1={-5} y1={0} x2={5} y2={0} stroke="#7c8794" strokeWidth={1.4} />
              </g>
            ))}
          </g>

          {/* Abstract clinical lung/airway diagram card (right side of desk — clean schematic, not graphic) */}
          <g transform="translate(522,740) rotate(2.5)">
            {lungsHl > 0.05 && (
              <rect x={-136} y={-172} width={272} height={344} rx={12} fill="none" stroke={GOLD} strokeWidth={4} opacity={lungsHl} />
            )}
            <rect x={-124} y={-160} width={248} height={320} rx={8} fill="#02050c" opacity={0.62} transform="translate(8,10)" />
            <rect x={-124} y={-160} width={248} height={320} rx={8} fill="#0f1b2e" stroke="#4c6b94" strokeWidth={3} />
            <rect x={-124} y={-160} width={248} height={42} rx={6} fill="#1a2c47" />
            <text x={0} y={-133} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill="#a8c3e0" letterSpacing={1.5}>
              AIRWAY SCHEMATIC
            </text>

            {/* Clean abstract trachea & bilateral lung outlines */}
            <g transform="translate(0,12)">
              {/* Trachea */}
              <rect x={-9} y={-112} width={18} height={66} rx={5} fill="none" stroke="#85a8d1" strokeWidth={3} />
              {[-98, -84, -70, -56].map((ry, idx) => (
                <line key={idx} x1={-8} y1={ry} x2={8} y2={ry} stroke="#52759e" strokeWidth={2} />
              ))}
              {/* Bronchi forks */}
              <path d="M-4,-48 L-42,-18 M4,-48 L42,-18" stroke="#85a8d1" strokeWidth={5} strokeLinecap="round" />
              <path d="M-42,-18 L-68,14 M-42,-18 L-34,26 M42,-18 L68,14 M42,-18 L34,26" stroke="#6488b3" strokeWidth={3} strokeLinecap="round" />
              {/* Left & right abstract lung lobe curves */}
              <path
                d="M-16,-54 C-68,-60 -98,-4 -92,56 C-86,98 -44,104 -18,86 C-12,72 -12,-24 -16,-54 Z"
                fill="#172a45"
                stroke="#7da1cc"
                strokeWidth={2.5}
                opacity={0.85}
              />
              <path
                d="M16,-54 C68,-60 98,-4 92,56 C86,98 44,104 18,86 C12,72 12,-24 16,-54 Z"
                fill="#172a45"
                stroke="#7da1cc"
                strokeWidth={2.5}
                opacity={0.85}
              />

              {/* Subtle floating soot specks inside airway schematic */}
              {Array.from({length: 18}).map((_, i) => {
                const side = i % 2 === 0 ? -1 : 1;
                const sx = side * (22 + rnd(i, 111) * 52);
                const sy = -22 + rnd(i, 112) * 96 + Math.sin(frame * 0.06 + i) * 3.5;
                const sr = 2.4 + rnd(i, 113) * 3;
                return (
                  <circle
                    key={i}
                    cx={sx}
                    cy={sy}
                    r={sr}
                    fill={i % 4 === 0 ? RED : '#080c14'}
                    stroke="#4d5d73"
                    strokeWidth={1}
                    opacity={0.78}
                  />
                );
              })}
            </g>
            <text x={0} y={142} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill={GOLD}>
              SOOT PARTICLES FOUND
            </text>
          </g>

          {/* Red question marks rising around the desk when "nothing else added up" */}
          <g opacity={qMarksIn}>
            {[
              {qx: 112, qy: 545, qs: 66, qr: -14},
              {qx: 608, qy: 525, qs: 74, qr: 12},
              {qx: 392, qy: 530, qs: 56, qr: -6},
              {qx: 585, qy: 945, qs: 62, qr: 15},
              {qx: 365, qy: 960, qs: 52, qr: -10},
            ].map((q, idx) => (
              <text
                key={idx}
                x={q.qx}
                y={q.qy + Math.sin(frame * 0.08 + idx * 1.6) * 7}
                textAnchor="middle"
                fontFamily={MONO}
                fontWeight={900}
                fontSize={q.qs}
                fill={RED}
                opacity={0.78}
                transform={`rotate(${q.qr} ${q.qx} ${q.qy})`}
              >
                ?
              </text>
            ))}
          </g>
        </ParallaxLayer>

        {/* Red stamp "LIKELY SUICIDE?" slamming onto the file */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <StampBadge
            x={360}
            y={712}
            text="LIKELY SUICIDE?"
            rot={-9}
            opacity={stampIn}
            scale={stampScale}
            color={RED}
            w={410}
          />
        </ParallaxLayer>

        <ForegroundFrame cam={cam} mode="interior" />
        <FogBandsLayer cam={cam} frame={frame} fogOpacity={0.16} fogY={820} speed={0.8} />

        {/* Screen-space HUD */}
        <DateStamp line1="CASE 134/70" line2="AUTOPSY REPORT · BERGEN" />
        <BigText y={256} text="DOZENS OF SLEEPING PILLS" size={36} color={GOLD} opacity={pillsHl} />
        <BigText y={256} text="SOOT IN HER LUNGS" size={40} color={CREAM} opacity={lungsHl} />
        <BigText y={308} text="STILL BREATHING IN THE FIRE" size={30} color={RED} opacity={lungsHl} />
        <BigText y={266} text="NOTHING ELSE ADDED UP" size={40} color={RED} opacity={qMarksIn} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (1050-1585): SUITCASES — Bergen railway station platform at night,
// two vintage suitcases opening (wigs, plain glasses, foreign coins, cash in
// lining, coded notepad, sunglasses with fingerprint) + isdal-sim.jpg framed inset.
// Camera: pull-out + left-to-right tracking (-56 -> +48, y -10 -> +8, zoom +0.07 -> -0.02)
// ============================================================================
const Scene4 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1050, 1060, 1575, 1585);
  const cam = makeCam(frame, 1050, 1585, -56, 48, -10, 8, 0.07, -0.02);

  // Framed isdal-sim.jpg inset (1080-1238) during "two suitcases she had left at Bergen Railway Station"
  const simOp = fadeWin(frame, 1080, 1102, 1216, 1238);
  const simZoom = 1.04 + interpolate(frame, [1080, 1238], [0, 0.09], clamp);
  const simPanX = interpolate(frame, [1080, 1238], [-6, 6], clamp);

  // Suitcases open smoothly right as the inset clears
  const lidOpen = interpolate(frame, [1175, 1235], [0, 1], clamp);
  const wigsHl = fadeWin(frame, 1228, 1248, 1295, 1315);
  const coinsHl = fadeWin(frame, 1292, 1312, 1360, 1380);
  const cashHl = fadeWin(frame, 1358, 1378, 1418, 1438);
  const codeCardOp = fadeWin(frame, 1412, 1434, 1478, 1498);
  const printCardOp = fadeWin(frame, 1482, 1502, 1568, 1582);
  const stationHeader = fadeWin(frame, 1066, 1086, 1215, 1235);
  const contentsHeader = fadeWin(frame, 1238, 1258, 1472, 1490);
  const lampFlick = 0.92 + 0.08 * Math.sin(frame * 0.55);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={126} storm={0.42} />

        {/* MID (0.45x): Bergen railway station arched roof, distant train coach silhouette, warm globes */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          {/* Distant Bergen hillside */}
          <path d="M-280,680 L-100,560 L120,605 L340,545 L580,595 L840,535 L1000,680 L1000,1280 L-280,1280 Z" fill="#0b1526" />
          {/* Station arched steel canopy */}
          <path d="M-240,360 Q360,210 960,360" fill="none" stroke="#243a59" strokeWidth={12} />
          <path d="M-240,415 Q360,275 960,415" fill="none" stroke="#1b2d47" strokeWidth={6} />
          {[-140, 20, 180, 360, 540, 700, 860].map((tx, i) => (
            <line key={i} x1={tx} y1={315} x2={tx} y2={785} stroke="#16253b" strokeWidth={5} />
          ))}
          {/* Parked 1970s dark train carriage on left tracks */}
          <g transform="translate(-140,595)">
            <rect x={0} y={0} width={380} height={140} rx={12} fill="#0e1829" stroke="#2f4666" strokeWidth={3} />
            {[36, 112, 188, 264, 326].map((wx, i) => (
              <rect key={i} x={wx} y={32} width={52} height={48} rx={4} fill={i === 2 ? '#ffcf70' : '#16253b'} opacity={i === 2 ? 0.55 : 0.85} />
            ))}
          </g>
        </ParallaxLayer>

        {/* Mid snowfall */}
        <SnowLayer cam={cam} frame={frame} depth={DEPTH.MID} count={32} speedMul={0.8} sizeMul={0.75} opacity={0.45} salt={120} />

        {/* MAIN_BACK (0.85x): Station platform sign, warm platform globe lamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          {/* Platform warm globe lamps */}
          {[140, 580].map((lx, i) => (
            <g key={i} transform={`translate(${lx},405)`}>
              <line x1={0} y1={-110} x2={0} y2={0} stroke="#364a66" strokeWidth={4} />
              <circle r={130} fill="url(#lanternPool)" opacity={0.75 * lampFlick} />
              <circle r={16} fill="#ffe49e" opacity={0.95 * lampFlick} />
            </g>
          ))}
          {/* Enamel station sign */}
          <g transform="translate(360,425)">
            <rect x={-168} y={-24} width={336} height={48} rx={4} fill="#14233b" stroke={CREAM} strokeWidth={3} />
            <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={23} fill={CREAM} letterSpacing={3}>
              BERGEN STASJON
            </text>
          </g>
        </ParallaxLayer>

        {/* MAIN (1.0x): Railway platform surface & TWO opening vintage suitcases with evidence */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Overscanned wet/snowy station platform */}
          <path d="M-280,750 L1000,750 L1040,1480 L-320,1480 Z" fill="#0b1322" stroke="#2d4363" strokeWidth={4} />
          <line x1={-280} y1={786} x2={1000} y2={786} stroke={GOLD} strokeWidth={4} opacity={0.35} strokeDasharray="24 16" />
          <ellipse cx={360} cy={865} rx={330} ry={85} fill="#ffbe55" opacity={0.12 * lampFlick} />

          {/* LEFT VINTAGE SUITCASE (Wigs + Plain Glasses + Foreign Coins) */}
          <g transform="translate(212,845)">
            <rect x={-132} y={-52} width={264} height={152} rx={12} fill="#02050c" opacity={0.62} transform="translate(8,14)" />
            {/* Open lid behind */}
            <g transform={`translate(0,-52) scale(1,${0.18 + 0.82 * lidOpen})`}>
              <rect x={-130} y={-136} width={260} height={136} rx={10} fill="#332014" stroke="#6e4b30" strokeWidth={4} />
              <rect x={-116} y={-122} width={232} height={108} rx={6} fill="#211610" />
              {/* Wigs tucked inside lid */}
              <g opacity={lidOpen}>
                {wigsHl > 0.05 && (
                  <rect x={-110} y={-114} width={220} height={94} rx={8} fill="none" stroke={GOLD} strokeWidth={3.5} opacity={wigsHl} />
                )}
                {/* Dark bob wig silhouette */}
                <path d="M-92,-38 C-96,-94 -58,-108 -34,-104 C-8,-100 2,-76 -6,-36 Q-48,-52 -92,-38 Z" fill="#111622" stroke="#475c78" strokeWidth={2.5} />
                {/* Auburn/red-tinted wig silhouette */}
                <path d="M16,-36 C12,-92 48,-106 74,-102 C98,-98 106,-72 98,-34 Q58,-50 16,-36 Z" fill="#591c1e" stroke="#a64449" strokeWidth={2.5} />
              </g>
            </g>
            {/* Suitcase bottom compartment */}
            <rect x={-130} y={-52} width={260} height={148} rx={10} fill="#472d1c" stroke="#7d5538" strokeWidth={4} />
            <rect x={-116} y={-38} width={232} height={120} rx={6} fill="#1f1714" />
            {/* Brass latches & handle */}
            <rect x={-82} y={88} width={24} height={12} rx={2} fill="#c49b4f" />
            <rect x={58} y={88} width={24} height={12} rx={2} fill="#c49b4f" />
            <path d="M-32,96 Q0,118 32,96" fill="none" stroke="#6b472d" strokeWidth={7} strokeLinecap="round" />

            {/* Plain glasses & foreign coins inside left suitcase */}
            <g opacity={lidOpen}>
              {/* Plain wire-frame glasses */}
              <g transform="translate(-44,18)">
                <circle cx={-28} cy={0} r={20} fill="#1a2c47" fillOpacity={0.55} stroke="#c8d6e5" strokeWidth={3} />
                <circle cx={28} cy={0} r={20} fill="#1a2c47" fillOpacity={0.55} stroke="#c8d6e5" strokeWidth={3} />
                <line x1={-8} y1={0} x2={8} y2={0} stroke="#c8d6e5" strokeWidth={3} />
              </g>
              {/* Foreign coins scatter */}
              <g transform="translate(56,22)">
                {coinsHl > 0.05 && (
                  <circle r={44} fill="none" stroke={GOLD} strokeWidth={3.5} opacity={coinsHl} />
                )}
                {[
                  {cx: -18, cy: -12, r: 10, c: '#d4af37'},
                  {cx: 4, cy: -16, r: 9, c: '#b8c4d4'},
                  {cx: 22, cy: -4, r: 11, c: '#d4af37'},
                  {cx: -6, cy: 8, r: 11, c: '#c49b4f'},
                  {cx: 16, cy: 18, r: 9, c: '#b8c4d4'},
                  {cx: -24, cy: 16, r: 8, c: '#d4af37'},
                ].map((c, idx) => (
                  <circle key={idx} cx={c.cx} cy={c.cy} r={c.r} fill={c.c} stroke="#2b2416" strokeWidth={1.8} />
                ))}
              </g>
            </g>
          </g>

          {/* RIGHT VINTAGE SUITCASE (Banknotes hidden in lining + Coded Notepad + Sunglasses) */}
          <g transform="translate(508,855)">
            <rect x={-132} y={-52} width={264} height={152} rx={12} fill="#02050c" opacity={0.62} transform="translate(8,14)" />
            {/* Open lid behind */}
            <g transform={`translate(0,-52) scale(1,${0.18 + 0.82 * lidOpen})`}>
              <rect x={-130} y={-136} width={260} height={136} rx={10} fill="#291d16" stroke="#634836" strokeWidth={4} />
              <rect x={-116} y={-122} width={232} height={108} rx={6} fill="#1b1817" />
              {/* Peeled fabric lining revealing hidden foreign banknotes */}
              <g opacity={lidOpen}>
                {cashHl > 0.05 && (
                  <rect x={-106} y={-114} width={212} height={92} rx={8} fill="none" stroke={GOLD} strokeWidth={3.5} opacity={cashHl} />
                )}
                {/* Hidden cash bills */}
                <rect x={-72} y={-96} width={112} height={54} rx={3} fill="#3f634c" stroke="#85b093" strokeWidth={2} transform="rotate(-6)" />
                <rect x={-32} y={-88} width={112} height={54} rx={3} fill="#4d6e54" stroke="#98c4a4" strokeWidth={2} transform="rotate(4)" />
                <text x={18} y={-55} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={CREAM}>
                  100 DM
                </text>
                {/* Peeled lining corner flap */}
                <polygon points="-116,-122 -24,-122 -116,-24" fill="#3a2d28" stroke="#6e574d" strokeWidth={2.5} />
              </g>
            </g>
            {/* Suitcase bottom compartment */}
            <rect x={-130} y={-52} width={260} height={148} rx={10} fill="#3b281c" stroke="#75523b" strokeWidth={4} />
            <rect x={-116} y={-38} width={232} height={120} rx={6} fill="#1a1615" />
            <rect x={-82} y={88} width={24} height={12} rx={2} fill="#c49b4f" />
            <rect x={58} y={88} width={24} height={12} rx={2} fill="#c49b4f" />
            <path d="M-32,96 Q0,118 32,96" fill="none" stroke="#5e412d" strokeWidth={7} strokeLinecap="round" />

            {/* Coded notepad & dark sunglasses inside right suitcase */}
            <g opacity={lidOpen}>
              {/* Small coded notepad */}
              <g transform="translate(-52,20) rotate(-6)">
                <rect x={-42} y={-46} width={84} height={92} rx={4} fill={CREAM} stroke="#8f8676" strokeWidth={2} />
                <text x={0} y={-24} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill="#26303f">O 22 O</text>
                <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill="#26303f">B 29 N</text>
                <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill={RED}>S 20 O</text>
                <text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill="#26303f">P 11 M</text>
              </g>
              {/* Sunglasses */}
              <g transform="translate(52,22) rotate(5)">
                <rect x={-48} y={-16} width={42} height={28} rx={8} fill="#080d17" stroke="#8f9eb3" strokeWidth={3} />
                <rect x={6} y={-16} width={42} height={28} rx={8} fill="#080d17" stroke="#8f9eb3" strokeWidth={3} />
                <line x1={-6} y1={-4} x2={6} y2={-4} stroke="#8f9eb3" strokeWidth={3} />
                {/* Red fingerprint mark glint */}
                <circle cx={27} cy={-2} r={8} fill="none" stroke={RED} strokeWidth={2} opacity={0.85} />
              </g>
            </g>
          </g>
        </ParallaxLayer>

        {/* Near snowfall */}
        <SnowLayer cam={cam} frame={frame} depth={DEPTH.MAIN_FRONT} count={42} speedMul={1.1} sizeMul={1.0} opacity={0.68} salt={130} />

        {/* Blurred foreground station stanchions + drifting platform fog */}
        <ForegroundFrame cam={cam} mode="station" />
        <FogBandsLayer cam={cam} frame={frame} fogOpacity={0.22} fogY={825} speed={1.05} />

        {/* Screen-space zoomed Coded Notepad evidence card (frames 1412-1498) */}
        <Evidence
          x={360 - cam.x * 0.08}
          y={530}
          w={510}
          h={320}
          title="CODED NOTEPAD — SUITCASE #2"
          rot={-1.8}
          opacity={codeCardOp}
          lines={[
            {text: 'O 22 O   ·   S 24 O   ·   B 29 O', size: 23},
            {text: 'T 06 N   ·   B 09 N   ·   P 11 N', size: 23},
            {text: 'B 18 N   ·   H 19 N   ·   407', size: 24, color: RED},
            {text: 'TRAVEL DATES & CITIES IN CODE', size: 21, color: '#6b6355'},
          ]}
        />

        {/* Screen-space Sunglasses + Fingerprint Match evidence card (frames 1482-1582) */}
        <g transform={`translate(${360 - cam.x * 0.08},525)`} opacity={printCardOp}>
          <rect x={-265} y={-162} width={530} height={324} rx={12} fill="#02050c" opacity={0.72} transform="translate(8,12)" />
          <rect x={-265} y={-162} width={530} height={324} rx={10} fill="#101a2b" stroke={CREAM} strokeWidth={4} />
          <rect x={-265} y={-162} width={530} height={48} rx={6} fill="#1c273b" />
          <text x={0} y={-130} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={23} fill={CREAM} letterSpacing={2}>
            EVIDENCE — SUNGLASSES PRINT
          </text>
          {/* Magnified dark sunglasses */}
          <g transform="translate(0,4)">
            <rect x={-168} y={-54} width={144} height={94} rx={24} fill="#060b14" stroke="#8ca4bf" strokeWidth={5} />
            <rect x={24} y={-54} width={144} height={94} rx={24} fill="#060b14" stroke="#8ca4bf" strokeWidth={5} />
            <path d="M-24,-18 Q0,-30 24,-18" fill="none" stroke="#8ca4bf" strokeWidth={5} />
            {/* Glowing red concentric fingerprint whorl on right lens */}
            <g transform="translate(96,-6)">
              <circle r={42} fill={RED} opacity={0.14} />
              {[10, 17, 24, 31, 38].map((r, i) => (
                <ellipse
                  key={i}
                  rx={r * 0.72}
                  ry={r}
                  fill="none"
                  stroke={RED}
                  strokeWidth={2.4}
                  strokeDasharray={i % 2 ? '16 6' : '22 5'}
                  opacity={0.9}
                />
              ))}
            </g>
          </g>
          <text x={0} y={120} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={GOLD} letterSpacing={2}>
            FINGERPRINT MATCH: CONFIRMED
          </text>
        </g>

        {/* Screen-space HUD */}
        <DateStamp line1="02 DEC 1970" line2="BERGEN RAILWAY STATION" />
        <BigText y={256} text="TWO UNCLAIMED SUITCASES" size={38} opacity={stationHeader} />
        <BigText y={308} text="OPENED BY POLICE" size={34} color={GOLD} opacity={stationHeader} />
        <BigText y={258} text="WIGS • GLASSES • HIDDEN CASH" size={34} color={GOLD} opacity={contentsHeader} />
        <BigText y={308} text="AND A NOTEPAD IN CODE" size={32} color={CREAM} opacity={contentsHeader} />
        <BigText y={266} text="PROVED THEY WERE HERS" size={38} color={RED} opacity={printCardOp} />
        <Grain frame={frame} />
      </svg>

      {/* Framed simulation image inset (isdal-sim.jpg) with slow zoom */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 365, opacity: simOp}}>
        <div
          style={{
            width: 472,
            height: 492,
            overflow: 'hidden',
            borderRadius: 14,
            border: '5px solid #f3ead8',
            boxShadow: '0 14px 38px rgba(0,0,0,0.8)',
            position: 'relative',
          }}
        >
          <Img
            src={staticFile('isdal-sim.jpg')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '50% 62%',
              transform: `translateX(${simPanX}px) scale(${simZoom})`,
            }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (1575-2020): ALIASES — Hotel corridor / reception desk, key board,
// register book flipping through aliases, cash payment, European route map
// (Oslo/Trondheim/Stavanger/Bergen/Paris), door "407" closing.
// Stamp "ROOM 407 · 23 NOV 1970".
// Camera: right-to-left creep + upward lift + push (+48 -> -44, y +14 -> -12, zoom -0.01 -> +0.10)
// ============================================================================
const ALIAS_ENTRIES = [
  {name: 'Genevieve Lancier', city: 'LOUVAIN', date: '19 NOV'},
  {name: 'Claudia Tielt', city: 'BRUSSELS', date: '09 NOV'},
  {name: 'Vera Jarle', city: 'ANTWERP', date: '06 NOV'},
  {name: 'Fenella Lorck', city: 'GHENT', date: '29 OCT'},
  {name: 'Alexia Zarne-Merchez', city: 'LJUBLJANA', date: '22 OCT'},
  {name: 'Elizabeth Leenhouwer', city: 'OSTEND', date: '15 OCT'},
  {name: 'Jenevieve Lancia', city: 'PARIS', date: '11 OCT'},
  {name: 'Finella Lorck', city: 'BERGEN', date: '23 NOV'},
];

const Scene5 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1575, 1585, 2010, 2020);
  const cam = makeCam(frame, 1575, 2020, 48, -44, 14, -12, -0.01, 0.1);

  // Smooth crossfade from Reception/Register/Route (Part A) to Corridor Door 407 (Part B)
  const corridorMix = interpolate(frame, [1822, 1852], [0, 1], clamp);
  const routeProgress = interpolate(frame, [1590, 1715], [0, 1], clamp);
  const cashIn = interpolate(frame, [1750, 1785], [0, 1], clamp);

  // Deterministic flipping register pages
  const aliasIdx = Math.min(ALIAS_ENTRIES.length - 1, Math.max(0, Math.floor((frame - 1595) / 28)));
  const pagePhase = ((frame - 1595) % 28) / 28;
  const flipStretch = Math.abs(Math.cos(Math.min(1, Math.max(0, pagePhase)) * Math.PI));
  const currentAlias = ALIAS_ENTRIES[aliasIdx];

  // Door 407 slowly swinging shut as faceless red silhouette departs
  const doorShut = interpolate(frame, [1855, 1985], [0, 1], clamp);
  const slitW = 78 * (1 - doorShut);
  const womanWalkX = interpolate(frame, [1845, 2010], [405, 515], clamp);
  const womanWalkOp = interpolate(frame, [1930, 2005], [0.95, 0.25], clamp);
  const bob = Math.sin(frame * 0.085) * 3;
  const sconceFlick = 0.9 + 0.1 * Math.sin(frame * 0.65);

  const aliasesHeader = fadeWin(frame, 1590, 1612, 1748, 1768);
  const cashHeader = fadeWin(frame, 1756, 1776, 1824, 1842);
  const roomHeader = interpolate(frame, [1842, 1865], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={595} moonY={126} storm={0.25} />

        {/* PART A: Hotel Reception, Route Map & Flipping Register (1575-1850) */}
        <g opacity={1 - corridorMix}>
          {/* MID (0.45x): European route map backdrop (Trondheim - Oslo - Stavanger - Bergen - Paris) */}
          <ParallaxLayer cam={cam} depth={DEPTH.MID}>
            <rect x={-260} y={240} width={1240} height={1180} fill="#091222" />
            {/* Subtle cartographic grid */}
            {[320, 420, 520, 620, 720].map((gy, i) => (
              <line key={i} x1={-220} y1={gy} x2={940} y2={gy} stroke="#172945" strokeWidth={1.5} opacity={0.65} />
            ))}
            {[60, 180, 300, 420, 540, 660].map((gx, i) => (
              <line key={i} x1={gx} y1={240} x2={gx} y2={760} stroke="#172945" strokeWidth={1.5} opacity={0.65} />
            ))}

            {/* Animated red travel route line connecting European cities */}
            <path
              d="M445,355 L465,442 L292,482 L262,438 L315,612"
              fill="none"
              stroke={RED}
              strokeWidth={5}
              strokeDasharray="600"
              strokeDashoffset={600 * (1 - routeProgress)}
              strokeLinecap="round"
            />
            {[
              {x: 445, y: 355, label: 'TRONDHEIM', t: 0.1},
              {x: 465, y: 442, label: 'OSLO', t: 0.3},
              {x: 292, y: 482, label: 'STAVANGER', t: 0.55},
              {x: 262, y: 438, label: 'BERGEN', t: 0.72},
              {x: 315, y: 612, label: 'PARIS', t: 0.9},
            ].map((pt, idx) => {
              const pinOp = interpolate(routeProgress, [pt.t - 0.1, pt.t + 0.08], [0, 1], clamp);
              return (
                <g key={idx} transform={`translate(${pt.x},${pt.y})`} opacity={pinOp}>
                  <circle r={14} fill={RED} opacity={0.25} />
                  <circle r={6} fill={GOLD} stroke={RED} strokeWidth={2.5} />
                  <text
                    x={idx === 2 || idx === 3 ? -14 : 14}
                    y={5}
                    textAnchor={idx === 2 || idx === 3 ? 'end' : 'start'}
                    fontFamily={MONO}
                    fontWeight={700}
                    fontSize={19}
                    fill={CREAM}
                    letterSpacing={1.5}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </ParallaxLayer>

          {/* MAIN_BACK (0.85x): Wooden hotel reception key board (pigeonholes + brass keys) */}
          <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
            <g transform="translate(555,535)">
              <rect x={-102} y={-118} width={204} height={224} rx={8} fill="#1f1612" stroke="#594132" strokeWidth={4} />
              <text x={0} y={-90} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={GOLD} letterSpacing={2}>
                KEYS · RECEPTION
              </text>
              {[0, 1, 2].map((row) =>
                [0, 1, 2].map((col) => {
                  const kx = -62 + col * 62;
                  const ky = -52 + row * 62;
                  const roomNum = 401 + row * 3 + col;
                  const is407 = roomNum === 407;
                  return (
                    <g key={`${row}-${col}`} transform={`translate(${kx},${ky})`}>
                      <rect
                        x={-24}
                        y={-22}
                        width={48}
                        height={44}
                        rx={4}
                        fill="#0f0b09"
                        stroke={is407 ? RED : '#423025'}
                        strokeWidth={is407 ? 3 : 2}
                      />
                      <text x={0} y={-8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill={is407 ? GOLD : '#8c7965'}>
                        {roomNum}
                      </text>
                      {!is407 ? (
                        <g>
                          <circle cx={0} cy={8} r={5} fill="none" stroke="#c9a155" strokeWidth={2} />
                          <line x1={0} y1={13} x2={0} y2={22} stroke="#c9a155" strokeWidth={2} />
                        </g>
                      ) : (
                        <circle cx={0} cy={10} r={4} fill={RED} />
                      )}
                    </g>
                  );
                })
              )}
            </g>
          </ParallaxLayer>

          {/* MAIN (1.0x): Reception desk, open flipping guest register book & cash payment */}
          <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
            {/* Reception counter */}
            <path d="M-280,730 L1000,730 L1040,1480 L-320,1480 Z" fill="#181210" stroke="#4d382a" strokeWidth={4} />
            <ellipse cx={340} cy={855} rx={320} ry={95} fill="#ffbe55" opacity={0.14 * sconceFlick} />

            {/* Open Hotel Register Book */}
            <g transform="translate(330,858)">
              <rect x={-230} y={-112} width={460} height={224} rx={10} fill="#02050c" opacity={0.62} transform="translate(8,14)" />
              {/* Leather binding */}
              <rect x={-230} y={-112} width={460} height={224} rx={8} fill="#381d18" stroke="#6e3c32" strokeWidth={4} />
              {/* Left static page */}
              <rect x={-214} y={-98} width={210} height={196} rx={3} fill="#e8dec6" />
              {/* Right flipping page */}
              <g transform={`scale(${Math.max(0.2, flipStretch)},1)`}>
                <rect x={4} y={-98} width={210} height={196} rx={3} fill={CREAM} stroke="#c7baa0" strokeWidth={2} />
              </g>
              {/* Center spine */}
              <line x1={0} y1={-106} x2={0} y2={106} stroke="#1f110e" strokeWidth={7} />

              {/* Left page register headers */}
              <text x={-196} y={-68} fontFamily={MONO} fontWeight={700} fontSize={15} fill="#4a4035">HOTEL REGISTER</text>
              <line x1={-196} y1={-56} x2={-18} y2={-56} stroke="#8f8370" strokeWidth={2} />
              <text x={-196} y={-24} fontFamily={MONO} fontWeight={700} fontSize={16} fill="#26303f">
                DATE: {currentAlias.date}
              </text>
              <text x={-196} y={10} fontFamily={MONO} fontWeight={700} fontSize={16} fill="#26303f">
                ORIGIN: {currentAlias.city}
              </text>
              <text x={-196} y={46} fontFamily={MONO} fontWeight={700} fontSize={16} fill={RED}>
                ALIAS #{aliasIdx + 1} OF 8
              </text>
              <text x={-196} y={78} fontFamily={MONO} fontWeight={700} fontSize={15} fill="#5c5347">
                PAY: CASH ONLY
              </text>

              {/* Right page dynamic handwritten-style alias signature */}
              <text x={22} y={-66} fontFamily={MONO} fontWeight={700} fontSize={14} fill="#6e6456">SIGNATURE:</text>
              <line x1={22} y1={-12} x2={198} y2={-12} stroke="#b8ac95" strokeWidth={1.5} />
              <text
                x={110}
                y={-22}
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontStyle="italic"
                fontWeight={700}
                fontSize={19}
                fill="#141e30"
              >
                {currentAlias.name}
              </text>
              <line x1={22} y1={34} x2={198} y2={34} stroke="#b8ac95" strokeWidth={1.5} />
              <text x={110} y={24} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={RED}>
                FALSE PASSPORT
              </text>
              <text x={110} y={70} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill="#4a4035">
                NO ID VERIFIED
              </text>
            </g>

            {/* Cash banknotes sliding across reception counter */}
            <g transform={`translate(${545 - cashIn * 42},980)`} opacity={cashIn}>
              <rect x={-56} y={-28} width={118} height={56} rx={4} fill="#3f634c" stroke="#8ab899" strokeWidth={2.5} transform="rotate(-8)" />
              <rect x={-46} y={-22} width={118} height={56} rx={4} fill="#4e755b" stroke="#9ec9ab" strokeWidth={2.5} transform="rotate(4)" />
              <text x={12} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={CREAM}>
                CASH
              </text>
            </g>
          </ParallaxLayer>
        </g>

        {/* PART B: Dim Hotel Corridor & Door "407" Closing (1825-2020) */}
        <g opacity={corridorMix}>
          {/* MID (0.45x): receding hotel hallway perspective */}
          <ParallaxLayer cam={cam} depth={DEPTH.MID}>
            <rect x={-260} y={200} width={1240} height={1220} fill="#0a101d" />
            {/* Hallway perspective walls */}
            <polygon points="-240,220 220,380 220,900 -240,1180" fill="#121a2b" stroke="#263752" strokeWidth={3} />
            <polygon points="960,220 500,380 500,900 960,1180" fill="#101828" stroke="#263752" strokeWidth={3} />
            {/* Corridor red carpet runner */}
            <polygon points="220,900 500,900 840,1360 -120,1360" fill="#2b0c14" stroke="#5e1b28" strokeWidth={3} />
            <polygon points="265,900 455,900 710,1360 10,1360" fill="#47101b" opacity={0.8} />
          </ParallaxLayer>

          {/* MAIN_BACK (0.85x): Corridor warm brass sconce */}
          <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
            <g transform="translate(155,545)">
              <circle r={175} fill="url(#lanternPool)" opacity={0.85 * sconceFlick} />
              <rect x={-12} y={-22} width={24} height={40} rx={6} fill="#ffcf70" stroke="#7d5d2b" strokeWidth={3} />
            </g>
          </ParallaxLayer>

          {/* MAIN (1.0x): Hotel Door "407" swinging shut + red hooded woman departing down corridor */}
          <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
            {/* Doorway frame */}
            <g transform="translate(360,670)">
              <rect x={-118} y={-236} width={236} height={466} rx={4} fill="#050810" stroke="#453326" strokeWidth={10} />
              {/* Warm interior light slit narrowing as door closes */}
              {slitW > 1 && (
                <rect x={112 - slitW} y={-228} width={slitW} height={450} fill="#ffcf70" opacity={0.62 * (1 - doorShut * 0.6)} />
              )}
              {/* Heavy dark mahogany door panel */}
              <rect
                x={-112}
                y={-228}
                width={224 - slitW}
                height={450}
                fill="#241712"
                stroke="#573a2d"
                strokeWidth={4}
              />
              {/* Inset door molding */}
              <rect
                x={-90}
                y={-188}
                width={Math.max(20, 180 - slitW)}
                height={160}
                fill="none"
                stroke="#3d281f"
                strokeWidth={3}
              />
              <rect
                x={-90}
                y={18}
                width={Math.max(20, 180 - slitW)}
                height={176}
                fill="none"
                stroke="#3d281f"
                strokeWidth={3}
              />
              {/* Brass door handle */}
              <circle cx={92 - slitW} cy={12} r={8} fill="#d4af37" />
              {/* Brass plate "407" */}
              <g transform={`translate(${-slitW * 0.5},-116)`}>
                <rect x={-52} y={-28} width={104} height={54} rx={5} fill="#140e0b" stroke={GOLD} strokeWidth={3} />
                <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={GOLD} letterSpacing={3}>
                  407
                </text>
              </g>
            </g>

            {/* Faceless red hooded silhouette departing into hallway shadow */}
            <HoodedWoman x={womanWalkX} y={965} s={0.96} bob={bob} opacity={womanWalkOp} glow={0.75} />
          </ParallaxLayer>
        </g>

        <ForegroundFrame cam={cam} mode="interior" />
        <FogBandsLayer cam={cam} frame={frame} fogOpacity={0.18} fogY={820} speed={0.9} />

        {/* Screen-space HUD */}
        <DateStamp line1="ROOM 407 · 23 NOV 1970" line2="HOTELS ACROSS EUROPE" />
        <BigText y={248} text="AT LEAST EIGHT FALSE NAMES" size={36} color={CREAM} opacity={aliasesHeader} />
        <BigText y={298} text="NORWAY TO PARIS" size={34} color={GOLD} opacity={aliasesHeader} />
        <BigText y={266} text="ALWAYS PAYING CASH" size={40} color={GOLD} opacity={cashHeader} />
        <BigText y={252} text="LAST SEEN: 23 NOVEMBER" size={36} color={CREAM} opacity={roomHeader} />
        <BigText y={304} text="LEAVING ROOM 407" size={40} color={RED} opacity={roomHeader} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (2010-2545): TEETH / CLOSING — Laboratory, respectful abstract
// preserved jaw/teeth silhouette card, isotope map glow over Germany near
// Nuremberg, question "SPY — OR ERASING HERSELF?", end typewriter title card
// "THE WOMAN WITH NO NAME" held cleanly to frame 2545.
// Camera: haunting slow pull-back dolly-out (-36 -> +36, y -14 -> +14, zoom +0.09 -> -0.02)
// ============================================================================
const Scene6 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2010, 2020], [0, 1], clamp);
  const cam = makeCam(frame, 2010, 2545, -36, 36, -14, 14, 0.09, -0.02);

  const dentalOp = fadeWin(frame, 2018, 2040, 2195, 2225);
  const scanY = -66 + ((frame * 2.2) % 132);
  const mapOp = fadeWin(frame, 2155, 2190, 2415, 2455);
  const pulse = 0.72 + 0.28 * Math.sin(frame * 0.14);

  const teethHeader = fadeWin(frame, 2028, 2050, 2152, 2172);
  const nurembergHeader = fadeWin(frame, 2168, 2192, 2292, 2312);
  const unknownHeader = fadeWin(frame, 2305, 2325, 2382, 2400);
  const spyQuestionOp = fadeWin(frame, 2394, 2414, 2462, 2480);

  const dateFadeOut = interpolate(frame, [2450, 2472], [1, 0], clamp);
  const womanClosingOp = interpolate(frame, [2225, 2285], [0, 0.85], clamp) *
    interpolate(frame, [2440, 2545], [1, 0.48], clamp);

  // Final title card stamped cleanly and held to final frame 2545
  const titleIn = interpolate(frame, [2474, 2494], [0, 1], clamp);
  const titleScale = interpolate(frame, [2474, 2498], [1.3, 1], clamp);
  const subIn = interpolate(frame, [2492, 2512], [0, 1], clamp);
  const bob = Math.sin(frame * 0.065) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={590} moonY={122} storm={0.22} />

        {/* MID (0.45x): Dark forensic lab backdrop & faint mass-spectrometer chemical trace lines */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-260} y={440} width={1240} height={1060} fill="#08101f" opacity={0.86} />
          {/* Scientific spectrometer waveform */}
          <path
            d={`M-200,590 L-40,590 L20,545 L55,590 L130,590 L165,512 L200,590 L310,590 L350,485 L388,590 L495,590 L535,532 L575,590 L760,590 L940,590`}
            fill="none"
            stroke="#2a4c75"
            strokeWidth={3}
            opacity={0.55}
          />
          {/* Faint lab cabinet silhouettes */}
          <rect x={-160} y={460} width={220} height={310} fill="#0a1426" stroke="#1b2d47" strokeWidth={2.5} />
          <rect x={660} y={460} width={220} height={310} fill="#0a1426" stroke="#1b2d47" strokeWidth={2.5} />
        </ParallaxLayer>

        {/* MAIN_BACK (0.85x): European isotope map glowing over Germany near Nuremberg */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <OverheadLamp x={360} y={225} frame={frame} coneH={740} coneW={640} />

          <g transform="translate(360,670)" opacity={mapOp}>
            {/* Stylized abstract European landmass contours */}
            <rect x={-275} y={-205} width={550} height={410} rx={12} fill="#0c1729" stroke="#365178" strokeWidth={3} opacity={0.94} />
            {/* Latitude/longitude lines */}
            {[-120, -40, 40, 120].map((ly, i) => (
              <line key={i} x1={-265} y1={ly} x2={265} y2={ly} stroke="#1a2f4d" strokeWidth={1.5} />
            ))}
            {[-160, -80, 0, 80, 160].map((lx, i) => (
              <line key={i} x1={lx} y1={-195} x2={lx} y2={195} stroke="#1a2f4d" strokeWidth={1.5} />
            ))}
            {/* Abstract Central Europe / Germany silhouette */}
            <path
              d="M-190,-120 L-110,-155 L-35,-125 L15,-148 L95,-118 L165,-75 L185,20 L145,115 L55,148 L-55,135 L-155,85 L-215,-20 Z"
              fill="#142642"
              stroke="#4d73a3"
              strokeWidth={3}
            />
            {/* Germany highlight outline */}
            <path
              d="M-42,-88 L35,-96 L88,-32 L78,62 L12,92 L-58,64 L-72,-22 Z"
              fill="#1c3559"
              stroke="#85a8d1"
              strokeWidth={2.5}
            />

            {/* Pulsing Isotope Glow over Nuremberg, Germany */}
            <g transform="translate(22,28)">
              <circle r={118 * pulse} fill="url(#isotopeGlow)" opacity={0.92} />
              <circle r={64 * pulse} fill="none" stroke={RED} strokeWidth={3} strokeDasharray="8 6" opacity={0.85} />
              <circle r={34} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={0.9} />
              <circle r={7} fill={GOLD} stroke={RED} strokeWidth={3} />
              <text x={0} y={-48} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={GOLD} letterSpacing={2}>
                NUREMBERG
              </text>
              <text x={0} y={88} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
                GERMANY · BORN c. 1930
              </text>
            </g>

            <text x={-248} y={-168} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#8fb3d9" letterSpacing={2}>
              OXYGEN / STRONTIUM ISOTOPE MAP
            </text>
          </g>
        </ParallaxLayer>

        {/* MAIN (1.0x): Respectful abstract dental schematic card, then haunting faceless red silhouette */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Abstract preserved jaw/teeth silhouette lightbox card (frames 2018-2225) */}
          <g transform="translate(360,685)" opacity={dentalOp}>
            <rect x={-246} y={-166} width={492} height={332} rx={12} fill="#02050c" opacity={0.68} transform="translate(8,12)" />
            <rect x={-246} y={-166} width={492} height={332} rx={10} fill="#0d1a2e" stroke="#5b80ad" strokeWidth={3.5} />
            <rect x={-246} y={-166} width={492} height={46} rx={6} fill="#182b47" />
            <text x={0} y={-136} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} fill={CREAM} letterSpacing={2}>
              DENTAL ENAMEL ANALYSIS · ARCHIVE
            </text>

            {/* Clean schematic dental arch diagram (abstract, scientific, respectful) */}
            <g transform="translate(0,14)">
              {/* Upper & lower arch guide curves */}
              <path d="M-126,38 C-118,-78 118,-78 126,38" fill="none" stroke="#5f86b5" strokeWidth={2.5} strokeDasharray="6 6" />
              {/* Stylized schematic tooth crowns along arch */}
              {Array.from({length: 11}).map((_, i) => {
                const a = (-75 + i * 15) * (Math.PI / 180);
                const tx = Math.sin(a) * 108;
                const ty = 46 - Math.cos(a) * 96;
                const isMarker = i === 3 || i === 7;
                return (
                  <g key={i} transform={`translate(${tx},${ty}) rotate(${-75 + i * 15})`}>
                    <rect
                      x={-11}
                      y={-15}
                      width={22}
                      height={30}
                      rx={7}
                      fill={isMarker ? '#3b2429' : '#182c47'}
                      stroke={isMarker ? GOLD : '#9dc0e6'}
                      strokeWidth={isMarker ? 3 : 2.2}
                    />
                  </g>
                );
              })}

              {/* Scanning analysis line */}
              <line x1={-175} y1={scanY} x2={175} y2={scanY} stroke={GOLD} strokeWidth={2.5} opacity={0.75} />

              {/* Chemical isotope tags */}
              <text x={-165} y={96} fontFamily={MONO} fontWeight={700} fontSize={18} fill={GOLD}>δ¹⁸O</text>
              <text x={0} y={96} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill="#9dc0e6">
                ⁸⁷Sr / ⁸⁶Sr RATIO
              </text>
              <text x={165} y={96} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={18} fill={RED}>c. 1930</text>
            </g>
          </g>

          {/* Haunting faceless red woman silhouette emerging & dissolving into final frame */}
          <HoodedWoman x={360} y={950} s={1.16} bob={bob} opacity={womanClosingOp} glow={0.95} />
        </ParallaxLayer>

        <ForegroundFrame cam={cam} mode="lab" />
        <FogBandsLayer cam={cam} frame={frame} fogOpacity={0.23} fogY={800} speed={0.85} />

        {/* Screen-space HUD */}
        <DateStamp line1="ISOTOPE ANALYSIS" line2="NUREMBERG · c. 1930" opacity={dateFadeOut} />
        <BigText y={258} text="CHEMISTRY OF HER TEETH" size={38} color={CREAM} opacity={teethHeader} />
        <BigText y={256} text="BORN AROUND 1930" size={38} color={CREAM} opacity={nurembergHeader} />
        <BigText y={310} text="NEAR NUREMBERG, GERMANY" size={34} color={GOLD} opacity={nurembergHeader} />
        <BigText y={266} text="HER REAL NAME: UNKNOWN" size={38} color={RED} opacity={unknownHeader} />
        <g opacity={spyQuestionOp}>
          <BigText y={256} text="SPY — OR" size={44} color={CREAM} />
          <BigText y={318} text="ERASING HERSELF?" size={48} color={GOLD} />
        </g>
        <Grain frame={frame} />
      </svg>

      {/* Final Typewriter Stamp Title Card held to final frame 2545 */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 205}}>
        <div
          style={{
            opacity: titleIn,
            transform: `scale(${titleScale})`,
            padding: '24px 30px',
            border: `5px solid ${GOLD}`,
            borderRadius: 10,
            backgroundColor: 'rgba(5, 8, 18, 0.78)',
            boxShadow: '0 0 38px rgba(255,210,31,0.3), 0 12px 28px rgba(0,0,0,0.85)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 21,
              letterSpacing: 4,
              color: RED,
              marginBottom: 10,
            }}
          >
            CASE 134/70 · UNSOLVED
          </div>
          <div
            style={{
              fontFamily: MONO,
              fontWeight: 900,
              fontSize: 54,
              lineHeight: 1.12,
              letterSpacing: 2,
              color: GOLD,
              textShadow: '0 0 28px rgba(255,210,31,0.45), 0 5px 0 rgba(0,0,0,0.9)',
            }}
          >
            THE WOMAN
            <br />
            WITH NO NAME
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
          ISDALEN, NORWAY — 1970
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Word-by-word captions matching reference exactly (gold highlight, flex-wrap, bottom area)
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
          fontSize: 47,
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

export const ZelvaIsdal = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-isdal.mp3')} />
      {frame < 145 && <Scene1 />}
      {frame >= 130 && frame < 645 && <Scene2 />}
      {frame >= 630 && frame < 1065 && <Scene3 />}
      {frame >= 1050 && frame < 1590 && <Scene4 />}
      {frame >= 1575 && frame < 2025 && <Scene5 />}
      {frame >= 2010 && <Scene6 />}
      <Captions />
    </AbsoluteFill>
  );
};
