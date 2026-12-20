import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_dancing';
import {clamp, fadeWin, rnd} from './zelva_shared';

// The Thirteenth Drawer Ep24 — THE DANCING PLAGUE (Strasbourg, 1518)
// 88.5s (2655 frames @ 30fps), 720x1280 vertical, Night File 2.5D parallax edition.
// Beats (with overlapping crossfades, zero black frames, zero flicker):
// 1 Hook (0-12.9s / 0-416) | 2 Contagion (13.7-25.2s / 388-784) |
// 3 Guildhall (25.8-36.3s / 756-1117) | 4 Ban & Shrine (37.1-52.3s / 1089-1576) |
// 5 Archive Notes (52.3-64.0s / 1548-1928) | 6 Theories (64.0-80.8s / 1900-2450) |
// 7 End Card (81.5-88.5s / 2422-2655)

const RED = '#e11d2e';
const CRIMSON = '#b91c28';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const AMBER = '#ffb84d';
const MONO = 'Courier New, monospace';
const SANS = 'Arial, Helvetica, sans-serif';

const DEPTH = {
  FAR: 0.15,       // dusk sky, stars, clouds, Strasbourg Cathedral spire
  MID: 0.45,       // half-timbered Alsatian rooftops, gables, chimneys
  MAIN_BACK: 0.85, // street walls, guildhall facade, shrine chapel
  MAIN: 1.0,       // primary subject: Frau Troffea, dancers, musicians, archive cards
  MAIN_FRONT: 1.15,// near dancers, foreground lanterns, decree post
  FG: 1.72,        // blurred foreground eaves, stone piers, wrought-iron brackets
  FG_FOG: 1.95,    // translucent dusk fog drifting in front of subject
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

// Shared SVG defs (steady atmospheric gradients & filters — NO flickering)
const SceneDefs = () => (
  <defs>
    <linearGradient id="dpDuskSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#03060f" />
      <stop offset="46%" stopColor="#0a162d" />
      <stop offset="78%" stopColor="#172c4e" />
      <stop offset="100%" stopColor="#263c5e" />
    </linearGradient>
    <linearGradient id="dpSeptSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050914" />
      <stop offset="50%" stopColor="#11213d" />
      <stop offset="82%" stopColor="#263d5c" />
      <stop offset="100%" stopColor="#425169" />
    </linearGradient>
    <linearGradient id="dpHorizonGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ff9e3d" stopOpacity="0" />
      <stop offset="58%" stopColor="#c4743b" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#0a1426" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="dpCobbleGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0b1424" />
      <stop offset="45%" stopColor="#111d30" />
      <stop offset="100%" stopColor="#070c16" />
    </linearGradient>
    <linearGradient id="dpFogGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#8ba7c7" stopOpacity="0" />
      <stop offset="28%" stopColor="#a7c1de" stopOpacity="0.82" />
      <stop offset="72%" stopColor="#92afd1" stopOpacity="0.74" />
      <stop offset="100%" stopColor="#8ba7c7" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="dpLanternPool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd780" stopOpacity="0.52" />
      <stop offset="40%" stopColor="#ff9e3d" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="dpRedAura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.28" />
      <stop offset="60%" stopColor="#e11d2e" stopOpacity="0.08" />
      <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="dpMoonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e6effc" stopOpacity="0.34" />
      <stop offset="45%" stopColor="#89aad4" stopOpacity="0.11" />
      <stop offset="100%" stopColor="#587ca8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="dpDrawerGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe599" stopOpacity="0.85" />
      <stop offset="45%" stopColor="#ffb84d" stopOpacity="0.32" />
      <stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="dpVig" cx="50%" cy="47%" r="76%">
      <stop offset="56%" stopColor="#000" stopOpacity="0" />
      <stop offset="100%" stopColor="#000" stopOpacity="0.64" />
    </radialGradient>
    <filter id="dpFgBlur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3.2" />
    </filter>
    <filter id="dpFogSoft" x="-20%" y="-45%" width="140%" height="190%">
      <feGaussianBlur stdDeviation="10" />
    </filter>
  </defs>
);

// FAR LAYER (0.15x): Dark blue dusk sky, steady stars, dusk clouds, iconic Strasbourg Cathedral spire
const FarDuskLayer = ({
  cam,
  frame,
  cathedralX = 360,
  cathedralY = 740,
  cathedralScale = 1,
  september = 0,
  moonX = 580,
  moonY = 148,
}) => {
  const c1 = ((frame * 0.24) % 1360) - 260;
  const c2 = ((frame * 0.16 + 610) % 1360) - 260;
  const c3 = ((frame * 0.3 + 290) % 1360) - 260;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-280} y={-220} width={1280} height={1720} fill="url(#dpDuskSky)" />
      {september > 0.01 && (
        <rect x={-280} y={-220} width={1280} height={1720} fill="url(#dpSeptSky)" opacity={september} />
      )}

      {/* Steady dusk stars (ultra-slow gentle shimmer only, zero flicker) */}
      <g opacity={0.78 - september * 0.28}>
        {Array.from({length: 84}).map((_, i) => {
          const sx = -220 + rnd(i, 11) * 1160;
          const sy = -140 + rnd(i, 12) * 620;
          const r = 0.65 + rnd(i, 13) * 1.25;
          const slow = 0.88 + 0.12 * Math.sin(frame * 0.025 + i * 1.9);
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={r}
              fill="#d2e4ff"
              opacity={(0.2 + rnd(i, 14) * 0.5) * slow}
            />
          );
        })}
      </g>

      {/* Dusk moon */}
      <g transform={`translate(${moonX},${moonY})`}>
        <circle r={115} fill="url(#dpMoonHalo)" />
        <circle r={25} fill="#e4ecf7" opacity={0.78} />
        <circle cx={9} cy={-5} r={22} fill="#0a162d" opacity={0.62} />
      </g>

      {/* Slow drifting dusk clouds */}
      <g opacity={0.56}>
        {[
          {x: c1, y: 195, s: 1.05},
          {x: c1 - 1360, y: 195, s: 1.05},
          {x: c2, y: 310, s: 0.92},
          {x: c2 - 1360, y: 310, s: 0.92},
          {x: c3, y: 425, s: 1.12},
          {x: c3 - 1360, y: 425, s: 1.12},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-210,18 Q-145,-26 -72,-10 Q-8,-44 74,-16 Q146,-32 212,10 Q238,26 202,36 L-214,36 Q-242,26 -210,18 Z"
              fill="#142642"
            />
            <path
              d="M-185,12 Q-130,-18 -68,-7 Q-6,-36 72,-12 Q132,-24 190,6"
              fill="none"
              stroke="#2e4a73"
              strokeWidth={2.2}
              opacity={0.45}
            />
          </g>
        ))}
      </g>

      {/* Subtle warm dusk glow low on the horizon */}
      <rect x={-280} y={540} width={1280} height={310} fill="url(#dpHorizonGlow)" />

      {/* Strasbourg Cathedral (Notre-Dame de Strasbourg) — signature single north spire */}
      <g transform={`translate(${cathedralX},${cathedralY}) scale(${cathedralScale})`}>
        {/* Cathedral nave & west facade */}
        <path
          d="M-132,120 L-132,-210 L-108,-228 L-86,-210 L-86,-255 L-38,-255 L-38,-212 L38,-212 L38,-255 L86,-255 L86,-190 L132,-190 L132,120 Z"
          fill="#0d1c34"
          stroke="#274066"
          strokeWidth={2.5}
        />
        {/* Iconic single north octagonal belfry & open Gothic spire */}
        <path
          d="M-84,-255 L-80,-380 L-42,-380 L-38,-255 Z"
          fill="#0f213d"
          stroke="#314e78"
          strokeWidth={2.2}
        />
        {/* Pinnacles around spire base */}
        <polygon points="-86,-378 -78,-418 -70,-378" fill="#132747" />
        <polygon points="-52,-378 -44,-418 -36,-378" fill="#132747" />
        {/* Tapering spire & cross */}
        <polygon
          points="-76,-380 -61,-555 -46,-380"
          fill="#122442"
          stroke="#395985"
          strokeWidth={2}
        />
        <line x1={-61} y1={-555} x2={-61} y2={-584} stroke="#5c7ea8" strokeWidth={2.5} />
        <line x1={-70} y1={-572} x2={-52} y2={-572} stroke="#5c7ea8" strokeWidth={2.5} />
        {/* Spire filigree bands */}
        {[-415, -450, -485, -518].map((sy, idx) => (
          <line
            key={idx}
            x1={-73 + idx * 3}
            y1={sy}
            x2={-49 - idx * 3}
            y2={sy}
            stroke="#365580"
            strokeWidth={1.8}
          />
        ))}
        {/* Gothic rose window & warm distant stained-glass hint */}
        <circle cx={0} cy={-152} r={24} fill="#182e50" stroke="#446594" strokeWidth={2.2} />
        <circle cx={0} cy={-152} r={14} fill={AMBER} opacity={0.18} />
        {/* Pointed Gothic portal arches */}
        {[-52, 0, 52].map((ax, idx) => (
          <path
            key={idx}
            d={`M${ax - 15},12 L${ax - 15},-46 Q${ax},-74 ${ax + 15},-46 L${ax + 15},12 Z`}
            fill="#07101f"
            stroke="#2a4369"
            strokeWidth={1.8}
          />
        ))}
        {/* Lancet upper windows */}
        {[-68, -54].map((lx, idx) => (
          <rect key={idx} x={lx - 3} y={-355} width={6} height={46} rx={3} fill="#07101f" />
        ))}
      </g>
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Half-timbered Alsatian rooftops, gabled eaves, chimneys, amber windows
const MidStrasbourgLayer = ({cam, variant = 0, horizonY = 795, hillMode = false}) => {
  const shift = variant * 32;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {hillMode ? (
        <g>
          {/* Distant Vosges hills & forest ridge for Shrine procession */}
          <path
            d={`M-320,${horizonY + 120} L-320,${horizonY - 95} Q-120,${horizonY - 175} 120,${horizonY - 90} Q340,${horizonY - 165} 580,${horizonY - 110} Q820,${horizonY - 185} 1060,${horizonY - 85} L1060,${horizonY + 260} Z`}
            fill="#0b172b"
            stroke="#1e3557"
            strokeWidth={2}
          />
          <path
            d={`M-320,${horizonY + 140} L-320,${horizonY - 30} Q-40,${horizonY - 95} 260,${horizonY - 35} Q520,${horizonY - 90} 820,${horizonY - 40} L1060,${horizonY - 60} L1060,${horizonY + 260} Z`}
            fill="#0e1d34"
          />
          {/* Distant Alsatian roofs tucked at hill foot */}
          <g transform={`translate(${shift - 40},${horizonY - 22})`}>
            <polygon points="-140,20 -80,-64 -20,20" fill="#101f36" stroke="#284166" strokeWidth={2} />
            <polygon points="-35,20 22,-48 80,20" fill="#0d1a2e" stroke="#243c5e" strokeWidth={2} />
            <rect x={-95} y={-10} width={12} height={16} fill={AMBER} opacity={0.45} />
            <rect x={16} y={-8} width={11} height={15} fill={AMBER} opacity={0.38} />
          </g>
        </g>
      ) : (
        <g transform={`translate(${shift},0)`}>
          {/* Left half-timbered Alsatian block */}
          <g transform={`translate(-180,${horizonY})`}>
            <polygon points="0,40 0,-215 95,-325 190,-215 190,40" fill="#0d192d" stroke="#263f63" strokeWidth={2.5} />
            <rect x={125} y={-305} width={22} height={58} fill="#0c1729" stroke="#223859" strokeWidth={2} />
            <polygon points="165,40 165,-165 255,-265 345,-165 345,40" fill="#101f36" stroke="#2b456b" strokeWidth={2.5} />
            {/* Half-timber beams */}
            <line x1={15} y1={-175} x2={175} y2={-175} stroke="#1d3150" strokeWidth={4} />
            <line x1={15} y1={-95} x2={175} y2={-95} stroke="#1d3150" strokeWidth={4} />
            <line x1={95} y1={-215} x2={95} y2={20} stroke="#1d3150" strokeWidth={4} />
            <line x1={180} y1={-125} x2={330} y2={-125} stroke="#1f3557" strokeWidth={4} />
            <line x1={255} y1={-165} x2={255} y2={20} stroke="#1f3557" strokeWidth={4} />
            <line x1={180} y1={-125} x2={255} y2={-45} stroke="#1c304f" strokeWidth={3} />
            {/* Warm glowing mullioned windows */}
            {[
              {x: 44, y: -152, w: 22, h: 30, op: 0.62},
              {x: 122, y: -152, w: 22, h: 30, op: 0.42},
              {x: 205, y: -102, w: 20, h: 28, op: 0.72},
              {x: 282, y: -102, w: 20, h: 28, op: 0.54},
              {x: 215, y: -206, w: 18, h: 24, op: 0.48},
            ].map((w, i) => (
              <g key={i}>
                <rect x={w.x} y={w.y} width={w.w} height={w.h} rx={2} fill={AMBER} opacity={w.op} />
                <line x1={w.x + w.w / 2} y1={w.y} x2={w.x + w.w / 2} y2={w.y + w.h} stroke="#1a1208" strokeWidth={1.5} />
                <line x1={w.x} y1={w.y + w.h / 2} x2={w.x + w.w} y2={w.y + w.h / 2} stroke="#1a1208" strokeWidth={1.5} />
              </g>
            ))}
          </g>

          {/* Right half-timbered Alsatian block */}
          <g transform={`translate(515,${horizonY})`}>
            <polygon points="0,40 0,-178 92,-282 184,-178 184,40" fill="#101f36" stroke="#2b456b" strokeWidth={2.5} />
            <polygon points="155,40 155,-228 258,-342 362,-228 362,40" fill="#0c182b" stroke="#253d61" strokeWidth={2.5} />
            <rect x={290} y={-328} width={24} height={64} fill="#0a1424" stroke="#223859" strokeWidth={2} />
            {/* Half-timber beams */}
            <line x1={12} y1={-135} x2={172} y2={-135} stroke="#1e3454" strokeWidth={4} />
            <line x1={12} y1={-60} x2={172} y2={-60} stroke="#1e3454" strokeWidth={4} />
            <line x1={92} y1={-178} x2={92} y2={20} stroke="#1e3454" strokeWidth={4} />
            <line x1={12} y1={-135} x2={92} y2={-60} stroke="#1b2f4d" strokeWidth={3} />
            <line x1={172} y1={-182} x2={345} y2={-182} stroke="#1b2f4d" strokeWidth={4} />
            <line x1={258} y1={-228} x2={258} y2={20} stroke="#1b2f4d" strokeWidth={4} />
            {/* Warm glowing mullioned windows */}
            {[
              {x: 34, y: -112, w: 22, h: 30, op: 0.68},
              {x: 118, y: -112, w: 22, h: 30, op: 0.48},
              {x: 78, y: -212, w: 20, h: 24, op: 0.56},
              {x: 194, y: -154, w: 24, h: 32, op: 0.6},
              {x: 282, y: -154, w: 24, h: 32, op: 0.44},
            ].map((w, i) => (
              <g key={i}>
                <rect x={w.x} y={w.y} width={w.w} height={w.h} rx={2} fill={AMBER} opacity={w.op} />
                <line x1={w.x + w.w / 2} y1={w.y} x2={w.x + w.w / 2} y2={w.y + w.h} stroke="#1a1208" strokeWidth={1.5} />
                <line x1={w.x} y1={w.y + w.h / 2} x2={w.x + w.w} y2={w.y + w.h / 2} stroke="#1a1208" strokeWidth={1.5} />
              </g>
            ))}
          </g>

          {/* Mid-distance stone archway bridge across the narrow lane */}
          <path
            d={`M165,${horizonY - 125} L555,${horizonY - 125} L555,${horizonY - 58} L475,${horizonY - 58} Q360,${horizonY - 112} 245,${horizonY - 58} L165,${horizonY - 58} Z`}
            fill="#0b1526"
            stroke="#223859"
            strokeWidth={2}
            opacity={0.78}
          />
        </g>
      )}
    </ParallaxLayer>
  );
};

// Perspective cobbled street plane (placed inside MAIN_BACK or MAIN)
const CobbleStreet = ({topY = 775, bottomY = 1380, lanternGlows = []}) => (
  <g>
    <rect x={-260} y={topY} width={1240} height={bottomY - topY} fill="url(#dpCobbleGrad)" />
    {/* Subtle converging street kerbs */}
    <line x1={235} y1={topY} x2={-120} y2={bottomY} stroke="#233754" strokeWidth={4} opacity={0.55} />
    <line x1={485} y1={topY} x2={840} y2={bottomY} stroke="#233754" strokeWidth={4} opacity={0.55} />
    {/* Perspective cobblestone rows */}
    {Array.from({length: 11}).map((_, row) => {
      const t = row / 10;
      const y = topY + 20 + t * t * (bottomY - topY - 40);
      const count = 8 + Math.floor(t * 7);
      const w = 18 + t * 44;
      const h = 4 + t * 9;
      return (
        <g key={row} opacity={0.22 + t * 0.25}>
          {Array.from({length: count}).map((__, col) => {
            const cx = -120 + (col + (row % 2) * 0.5) * (960 / count);
            return (
              <ellipse
                key={col}
                cx={cx}
                cy={y}
                rx={w * 0.44}
                ry={h * 0.48}
                fill="#1d304d"
                stroke="#09111f"
                strokeWidth={1.5}
              />
            );
          })}
        </g>
      );
    })}
    {/* Warm amber reflections on damp cobblestones */}
    {lanternGlows.map((g, i) => (
      <ellipse key={i} cx={g.x} cy={g.y} rx={g.rx || 110} ry={g.ry || 28} fill="url(#dpLanternPool)" opacity={0.5} />
    ))}
  </g>
);

// Steady warm street lantern (NO flicker — ultra-gentle slow breath only)
const StreetLantern = ({x, y, s = 1, side = 'left', frame = 0}) => {
  const breath = 0.96 + 0.04 * Math.sin(frame * 0.045);
  const dir = side === 'left' ? 1 : -1;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={170} fill="url(#dpLanternPool)" opacity={breath} />
      <circle r={72} fill={AMBER} opacity={0.18 * breath} />
      {/* Wrought iron wall bracket */}
      <path
        d={`M${-dir * 52},-32 L0,-32 M${-dir * 52},-6 Q${-dir * 26},-12 ${-dir * 12},-32`}
        stroke="#1c2536"
        strokeWidth={4.5}
        fill="none"
        strokeLinecap="round"
      />
      <line x1={0} y1={-32} x2={0} y2={-18} stroke="#2b384f" strokeWidth={3} />
      {/* Lantern housing */}
      <polygon points="-14,-18 14,-18 10,16 -10,16" fill="#221608" stroke="#664b26" strokeWidth={2.5} />
      <polygon points="-10,-14 10,-14 7,12 -7,12" fill="#ffd98a" opacity={0.92 * breath} />
      <path d="M-16,-18 Q0,-30 16,-18 Z" fill="#171e2b" />
      <line x1={0} y1={-16} x2={0} y2={14} stroke="#3b2a14" strokeWidth={1.8} />
    </g>
  );
};

// FOREGROUND LAYER (1.72x blurred framing + 1.95x drifting fog in front of subject)
const ForegroundFrameLayer = ({
  cam,
  frame,
  fogOpacity = 0.22,
  fogY = 820,
  eaveDepth = 1,
  showLantern = true,
}) => {
  const fogX1 = -340 + ((frame * 1.15) % 1560);
  const fogX2 = -340 + ((frame * 0.78 + 740) % 1560);
  const fogX3 = 1180 - ((frame * 0.95 + 390) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#dpFgBlur)" opacity={0.9}>
          {/* Upper left & right overhanging medieval timber eaves */}
          <path
            d={`M-320,-180 L${125 * eaveDepth},-180 L${78 * eaveDepth},170 L${-12 * eaveDepth},245 L-320,270 Z`}
            fill="#03060d"
          />
          <path
            d={`M1040,-180 L${720 - 125 * eaveDepth},-180 L${720 - 78 * eaveDepth},150 L${720 + 12 * eaveDepth},230 L1040,260 Z`}
            fill="#03060d"
          />
          {/* Lower corner stone piers / cobbled curb framing */}
          <path
            d="M-320,1500 L-320,975 L-115,1010 L-10,1080 L95,1165 L155,1500 Z"
            fill="#03060d"
          />
          <path
            d="M1040,1500 L1040,965 L835,1005 L730,1075 L625,1160 L565,1500 Z"
            fill="#03060d"
          />
          {showLantern && (
            <g transform="translate(658,425) scale(1.15)">
              <circle r={115} fill="url(#dpLanternPool)" opacity={0.42} />
              <line x1={80} y1={-28} x2={0} y2={-28} stroke="#050810" strokeWidth={8} />
              <polygon points="-16,-16 16,-16 11,22 -11,22" fill="#060912" />
              <polygon points="-9,-10 9,-10 6,16 -6,16" fill={AMBER} opacity={0.78} />
            </g>
          )}
        </g>
      </ParallaxLayer>

      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#dpFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={340} ry={46} fill="url(#dpFogGrad)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={340} ry={46} fill="url(#dpFogGrad)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 120} rx={400} ry={56} fill="url(#dpFogGrad)" opacity={fogOpacity * 0.85} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 120} rx={400} ry={56} fill="url(#dpFogGrad)" opacity={fogOpacity * 0.85} />
            <ellipse cx={fogX3} cy={fogY - 105} rx={275} ry={36} fill="url(#dpFogGrad)" opacity={fogOpacity * 0.6} />
          </g>
        </ParallaxLayer>
      )}
    </>
  );
};

// Anatomically correct 16th-century Dancer (two articulated legs, two articulated arms,
// vacant exhausted expression, period attire; Frau Troffea in red dress motif; supports collapse & redShoes)
const Dancer = ({
  x,
  y,
  s = 1,
  frame = 0,
  phase = 0,
  isWoman = true,
  isTroffea = false,
  dressColor = '#283952',
  tunicColor = '#2b3445',
  pantsColor = '#1b2230',
  hairColor = '#2b1d15',
  skin = '#d9bea6',
  collapse = 0,     // 0 = upright dancing, 1 = collapsed on cobblestones
  danceAmp = 1,     // 0 = standing still / walking, 1 = full compulsive dancing
  walkCycle = 0,    // >0 for slow procession walking
  redShoes = false,
  silhouette = false,
  opacity = 1,
  flip = false,
}) => {
  const t = frame * 0.14 + phase;
  const active = (1 - collapse) * danceAmp;
  const walk = (1 - collapse) * walkCycle;

  // Deterministic rhythmic dance / procession limb angles
  const sway = Math.sin(t) * 9 * active + Math.sin(frame * 0.08 + phase) * 2.5 * walk;
  const bob = -Math.abs(Math.sin(t)) * 11 * active - Math.abs(Math.sin(frame * 0.09 + phase)) * 4 * walk;
  const legL = Math.sin(t) * 24 * active + Math.sin(frame * 0.09 + phase) * 18 * walk;
  const legR = -Math.sin(t) * 24 * active - Math.sin(frame * 0.09 + phase) * 18 * walk;
  const armL = -115 + Math.sin(t + 0.6) * 34 * active + (1 - danceAmp) * 98;
  const armR = -65 - Math.cos(t + 0.4) * 38 * active + (1 - danceAmp) * 52;
  const headTilt = Math.sin(t * 0.5) * 10 * active + collapse * 28;

  const mainFill = silhouette
    ? isTroffea ? CRIMSON : '#0c1322'
    : isTroffea ? CRIMSON : isWoman ? dressColor : tunicColor;
  const shadeFill = silhouette
    ? isTroffea ? '#7c111b' : '#060a14'
    : isTroffea ? '#87111c' : '#162033';
  const rimStroke = isTroffea ? '#ff616e' : silhouette ? '#2c4469' : '#101829';
  const skinCol = silhouette ? (isTroffea ? '#d9b59e' : '#131d30') : skin;
  const shoeCol = redShoes ? RED : '#16141a';
  const sleeveCol = silhouette ? mainFill : isTroffea ? '#e6dac5' : '#b8b0a2';

  // Collapsed posture on cobblestones
  if (collapse > 0.02) {
    const c = collapse;
    const dropY = c * 112;
    const torsoRot = c * 68;
    return (
      <g transform={`translate(${x},${y + bob * (1 - c)}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
        {isTroffea && <circle cy={-85 + dropY * 0.5} r={105} fill="url(#dpRedAura)" />}
        <ellipse cx={0} cy={4} rx={42 + c * 28} ry={10 + c * 4} fill="#02050b" opacity={0.62} />
        <g transform={`translate(0,${dropY})`}>
          {/* Two legs tucking/folding as she collapses */}
          <g transform={`translate(-14,-82) rotate(${legL * (1 - c) - c * 62})`}>
            <rect x={-7} y={0} width={14} height={44} rx={7} fill={skinCol} />
            <g transform={`translate(0,40) rotate(${c * 95})`}>
              <rect x={-6.5} y={0} width={13} height={42} rx={6.5} fill={skinCol} />
              <ellipse cx={3} cy={43} rx={11} ry={5.5} fill={shoeCol} />
            </g>
          </g>
          <g transform={`translate(14,-82) rotate(${legR * (1 - c) + c * 52})`}>
            <rect x={-7} y={0} width={14} height={44} rx={7} fill={skinCol} />
            <g transform={`translate(0,40) rotate(${-c * 72})`}>
              <rect x={-6.5} y={0} width={13} height={42} rx={6.5} fill={skinCol} />
              <ellipse cx={3} cy={43} rx={11} ry={5.5} fill={shoeCol} />
            </g>
          </g>

          {/* Upper body leaning/slumping forward */}
          <g transform={`translate(0,-84) rotate(${torsoRot})`}>
            {/* Back arm */}
            <g transform={`translate(-22,-58) rotate(${armL * (1 - c) + c * 32})`}>
              <rect x={-6.5} y={0} width={13} height={34} rx={6.5} fill={sleeveCol} />
              <g transform={`translate(0,30) rotate(${c * -25})`}>
                <rect x={-5.5} y={0} width={11} height={32} rx={5.5} fill={skinCol} />
                <circle cx={0} cy={34} r={6} fill={skinCol} />
              </g>
            </g>
            {/* Skirt / dress pooled around legs */}
            <path d="M-21,-66 L21,-66 L44,48 Q0,58 -44,48 Z" fill={mainFill} stroke={rimStroke} strokeWidth={2} />
            <path d="M-12,-64 L12,-64 L18,46 L-18,46 Z" fill={shadeFill} opacity={0.34} />
            {/* Front arm reaching to ground */}
            <g transform={`translate(22,-58) rotate(${armR * (1 - c) + c * 15})`}>
              <rect x={-6.5} y={0} width={13} height={34} rx={6.5} fill={sleeveCol} />
              <g transform={`translate(0,30) rotate(${c * 24})`}>
                <rect x={-5.5} y={0} width={11} height={32} rx={5.5} fill={skinCol} />
                <circle cx={0} cy={34} r={6} fill={skinCol} />
              </g>
            </g>
            {/* Neck & head bowed with vacant tired eyes */}
            <rect x={-6} y={-82} width={12} height={18} rx={5} fill={skinCol} />
            <g transform={`translate(0,-102) rotate(${headTilt})`}>
              <path d="M-22,-6 Q-28,22 -14,34 L16,32 Q28,16 21,-8 Q0,-30 -22,-6 Z" fill={hairColor} />
              <circle r={20} fill={skinCol} />
              <path d="M-20,-4 A20,20 0 0 1 20,-4 Q0,-12 -20,-4 Z" fill={hairColor} />
              {/* Exhausted closed/vacant eyes */}
              <line x1={-10} y1={-1} x2={-4} y2={-1} stroke="#2a2422" strokeWidth={2.2} strokeLinecap="round" />
              <line x1={4} y1={-1} x2={10} y2={-1} stroke="#2a2422" strokeWidth={2.2} strokeLinecap="round" />
              <ellipse cx={0} cy={9} rx={3.5} ry={2.2} fill="#59322c" />
            </g>
          </g>
        </g>
      </g>
    );
  }

  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
      {isTroffea && <circle cy={-110} r={112} fill="url(#dpRedAura)" />}
      {/* Ground shadow */}
      <ellipse cx={0} cy={4} rx={34} ry={8.5} fill="#02050b" opacity={0.58} />

      {/* TWO ARTICULATED LEGS (thigh + calf + shoe) clearly visible */}
      <g transform={`translate(-12,-86) rotate(${legL})`}>
        <rect x={-6.5} y={0} width={13} height={44} rx={6.5} fill={isWoman ? skinCol : pantsColor} />
        <g transform={`translate(0,40) rotate(${Math.max(0, -legL * 0.45)})`}>
          <rect x={-5.8} y={0} width={11.6} height={44} rx={5.8} fill={isWoman ? '#cbb59f' : '#263042'} />
          <ellipse cx={3} cy={45} rx={11} ry={5.5} fill={shoeCol} />
          {redShoes && (
            <g stroke={CREAM} strokeWidth={1.6}>
              <line x1={3} y1={41} x2={3} y2={49} />
              <line x1={-1} y1={45} x2={7} y2={45} />
            </g>
          )}
        </g>
      </g>
      <g transform={`translate(12,-86) rotate(${legR})`}>
        <rect x={-6.5} y={0} width={13} height={44} rx={6.5} fill={isWoman ? skinCol : pantsColor} />
        <g transform={`translate(0,40) rotate(${Math.max(0, -legR * 0.45)})`}>
          <rect x={-5.8} y={0} width={11.6} height={44} rx={5.8} fill={isWoman ? '#cbb59f' : '#263042'} />
          <ellipse cx={3} cy={45} rx={11} ry={5.5} fill={shoeCol} />
          {redShoes && (
            <g stroke={CREAM} strokeWidth={1.6}>
              <line x1={3} y1={41} x2={3} y2={49} />
              <line x1={-1} y1={45} x2={7} y2={45} />
            </g>
          )}
        </g>
      </g>

      {/* TORSO + TWO ARMS + HEAD */}
      <g transform={`translate(0,-88) rotate(${sway})`}>
        {/* Left arm (upper + forearm + hand) */}
        <g transform={`translate(-22,-58) rotate(${armL})`}>
          <rect x={-6.2} y={-2} width={12.4} height={35} rx={6.2} fill={sleeveCol} />
          <g transform={`translate(0,30) rotate(${-22 + Math.sin(t) * 18 * active})`}>
            <rect x={-5.2} y={0} width={10.4} height={32} rx={5.2} fill={skinCol} />
            <circle cx={0} cy={34} r={5.8} fill={skinCol} />
          </g>
        </g>

        {/* Right arm (upper + forearm + hand) */}
        <g transform={`translate(22,-58) rotate(${armR})`}>
          <rect x={-6.2} y={-2} width={12.4} height={35} rx={6.2} fill={sleeveCol} />
          <g transform={`translate(0,30) rotate(${20 - Math.cos(t) * 18 * active})`}>
            <rect x={-5.2} y={0} width={10.4} height={32} rx={5.2} fill={skinCol} />
            <circle cx={0} cy={34} r={5.8} fill={skinCol} />
          </g>
        </g>

        {/* 16th-century torso & garment */}
        {isWoman ? (
          <g>
            {/* Underskirt cream edge */}
            <path d="M-36,42 Q0,52 36,42 L32,32 L-32,32 Z" fill={silhouette ? shadeFill : '#d8ccb6'} opacity={0.85} />
            {/* Fitted bodice & flowing pleated mid-calf skirt */}
            <path
              d="M-19,-64 L19,-64 L24,-22 L40,38 Q0,48 -40,38 L-24,-22 Z"
              fill={mainFill}
              stroke={rimStroke}
              strokeWidth={isTroffea ? 2.2 : 1.6}
            />
            {/* Bodice lacing & pleats */}
            {!silhouette && (
              <g opacity={0.45}>
                <path d="M-9,-58 L9,-58 L6,-22 L-6,-22 Z" fill={shadeFill} />
                <line x1={-6} y1={-48} x2={6} y2={-42} stroke={CREAM} strokeWidth={1.3} />
                <line x1={6} y1={-48} x2={-6} y2={-42} stroke={CREAM} strokeWidth={1.3} />
                <line x1={-6} y1={-36} x2={6} y2={-30} stroke={CREAM} strokeWidth={1.3} />
                <line x1={-15} y1={-16} x2={-24} y2={38} stroke={shadeFill} strokeWidth={2} />
                <line x1={0} y1={-18} x2={2} y2={42} stroke={shadeFill} strokeWidth={2} />
                <line x1={15} y1={-16} x2={24} y2={38} stroke={shadeFill} strokeWidth={2} />
              </g>
            )}
            {/* Peasant apron for non-Troffea women */}
            {!isTroffea && !silhouette && (
              <path d="M-16,-18 L16,-18 L22,28 L-22,28 Z" fill="#cec3af" opacity={0.72} />
            )}
          </g>
        ) : (
          <g>
            {/* Belted 16th-century doublet / tunic */}
            <path
              d="M-23,-64 L23,-64 L27,16 L-27,16 Z"
              fill={mainFill}
              stroke={rimStroke}
              strokeWidth={1.6}
            />
            {!silhouette && (
              <>
                <rect x={-26} y={-14} width={52} height={8} rx={2} fill="#14110f" />
                <rect x={-5} y={-15} width={10} height={10} rx={1.5} fill="#a88b4a" />
                <path d="M-11,-64 L0,-50 L11,-64" fill="none" stroke={CREAM} strokeWidth={2} opacity={0.7} />
              </>
            )}
          </g>
        )}

        {/* Neck & Head */}
        <rect x={-5.5} y={-80} width={11} height={18} rx={5} fill={skinCol} />
        <g transform={`translate(0,-100) rotate(${headTilt})`}>
          {isWoman && isTroffea && (
            <path d="M-22,-4 Q-29,22 -16,36 L18,34 Q29,18 22,-6 Q0,-28 -22,-4 Z" fill={hairColor} />
          )}
          <circle r={19.5} fill={skinCol} />
          {/* Period hair / linen coif / cap */}
          {isWoman ? (
            isTroffea ? (
              <path d="M-20,-4 A20,20 0 0 1 20,-4 Q0,-12 -20,-4 Z" fill={hairColor} />
            ) : (
              <path
                d="M-21,-2 A21,21 0 0 1 21,-2 L22,8 Q0,-4 -22,8 Z"
                fill={silhouette ? '#152238' : '#dcd2c0'}
              />
            )
          ) : (
            <path
              d="M-23,-8 Q0,-26 23,-8 L20,-2 Q0,-10 -20,-2 Z"
              fill={silhouette ? '#0f192b' : '#251f1b'}
            />
          )}

          {/* Vacant trance-like expression (wide hollow eyes, flat lids, slack mouth) */}
          {!silhouette && (
            <g>
              {/* Dark tired eye sockets */}
              <ellipse cx={-7} cy={-1} rx={4.5} ry={3.8} fill="#ede6db" />
              <ellipse cx={7} cy={-1} rx={4.5} ry={3.8} fill="#ede6db" />
              <circle cx={-7} cy={-1} r={1.8} fill="#1b1817" />
              <circle cx={7} cy={-1} r={1.8} fill="#1b1817" />
              {/* Flat vacant upper lids */}
              <line x1={-11.5} y1={-4.5} x2={-2.5} y2={-4.5} stroke="#362c28" strokeWidth={1.6} />
              <line x1={2.5} y1={-4.5} x2={11.5} y2={-4.5} stroke="#362c28" strokeWidth={1.6} />
              {/* Slightly slack parted mouth */}
              <ellipse cx={0} cy={9.5} rx={3.6} ry={2.4} fill="#5e332c" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};

// Period Musician (lute or fiddle) with correct anatomy (2 legs, 2 arms) for Beat 3 Guildhall
const Musician = ({x, y, s = 1, instrument = 'lute', frame = 0, flip = false}) => {
  const strum = Math.sin(frame * 0.22) * 10;
  const bow = Math.sin(frame * 0.2) * 14;
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={0} cy={4} rx={32} ry={8} fill="#02050b" opacity={0.55} />
      {/* Two legs */}
      <rect x={-17} y={-84} width={12} height={80} rx={6} fill="#1f2533" />
      <rect x={5} y={-84} width={12} height={80} rx={6} fill="#1b202d" />
      <ellipse cx={-10} cy={-2} rx={11} ry={5} fill="#141114" />
      <ellipse cx={12} cy={-2} rx={11} ry={5} fill="#141114" />
      {/* Period tunic & feathered cap */}
      <path d="M-24,-150 L24,-150 L28,-74 L-28,-74 Z" fill="#3a281d" stroke="#664833" strokeWidth={1.8} />
      <rect x={-26} y={-104} width={52} height={7} fill="#14100d" />
      {/* Head */}
      <circle cx={0} cy={-172} r={18} fill="#d6b99e" />
      <path d="M-22,-180 Q0,-198 22,-180 L19,-173 Q0,-181 -19,-173 Z" fill="#5e2124" />
      <path d="M12,-186 Q26,-204 34,-196" fill="none" stroke={CREAM} strokeWidth={2.5} strokeLinecap="round" />
      {/* Focused eyes */}
      <circle cx={-6} cy={-172} r={1.8} fill="#1f1a18" />
      <circle cx={6} cy={-172} r={1.8} fill="#1f1a18" />
      <line x1={-4} y1={-163} x2={4} y2={-163} stroke="#472d26" strokeWidth={1.8} />

      {instrument === 'lute' ? (
        <g>
          {/* Left arm holding lute neck */}
          <line x1={-20} y1={-142} x2={-44} y2={-124} stroke="#8c7558" strokeWidth={10} strokeLinecap="round" />
          {/* Lute pear body & angled neck */}
          <ellipse cx={6} cy={-114} rx={24} ry={17} transform="rotate(-18 6 -114)" fill="#8c5426" stroke="#c98b4d" strokeWidth={2} />
          <circle cx={4} cy={-114} r={6} fill="#361c0b" />
          <line x1={-14} y1={-118} x2={-52} y2={-130} stroke="#593314" strokeWidth={6} strokeLinecap="round" />
          <line x1={-52} y1={-130} x2={-62} y2={-120} stroke="#47270e" strokeWidth={5} strokeLinecap="round" />
          {/* Right strumming arm */}
          <line x1={22} y1={-142} x2={12} y2={-114 + strum * 0.5} stroke="#8c7558" strokeWidth={10} strokeLinecap="round" />
          <circle cx={12} cy={-114 + strum * 0.5} r={5.5} fill="#d6b99e" />
        </g>
      ) : (
        <g>
          {/* Left arm holding fiddle neck */}
          <line x1={-20} y1={-142} x2={-48} y2={-148} stroke="#52627a" strokeWidth={10} strokeLinecap="round" />
          {/* Fiddle tucked under chin */}
          <ellipse cx={-18} cy={-152} rx={16} ry={10} transform="rotate(-16 -18 -152)" fill="#7d411d" stroke="#c47c3e" strokeWidth={2} />
          <line x1={-32} y1={-154} x2={-56} y2={-150} stroke="#47220d" strokeWidth={4.5} />
          {/* Right bowing arm + bow */}
          <line x1={20} y1={-142} x2={16 + bow * 0.5} y2={-124} stroke="#52627a" strokeWidth={10} strokeLinecap="round" />
          <line x1={-26} y1={-166 + bow * 0.35} x2={28} y2={-116 + bow * 0.35} stroke={CREAM} strokeWidth={2.4} />
        </g>
      )}
    </g>
  );
};

// Editorial HUD components matching REFERENSI-25D.jsx
const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={34} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={140} fontSize={24} fill="#9fb3c8" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={158} x2={360} y2={158} stroke={RED} strokeWidth={4} />
  </g>
);

const BigText = ({y, text, size = 40, color = '#f5f7fa', opacity = 1}) => (
  <text
    x={360}
    y={y}
    textAnchor="middle"
    fontFamily={SANS}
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
    {Array.from({length: 65}).map((_, i) => {
      const x = (i * 173 + frame * 37) % 720;
      const y = (i * 311 + frame * 53) % 1280;
      return <circle key={i} cx={x} cy={y} r={1.25} opacity={0.04 + ((i * 7) % 4) * 0.015} />;
    })}
    <rect width={720} height={1280} fill="url(#dpVig)" />
  </g>
);

// ============================================================================
// BEAT 1 — HOOK (0 - 12.9s / frames 0..416)
// Frau Troffea alone in cobbled Strasbourg street at dusk, cathedral spire behind,
// big title THE DANCING PLAGUE, JULY 1518, collapses then rises and resumes.
// Camera: left-to-right pan (-52 -> +52), slight upward tilt (+14 -> -12), push (-0.02 -> +0.08)
// ============================================================================
const Scene1 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [404, 416], [1, 0], clamp);
  const cam = makeCam(frame, 0, 412, -52, 52, 14, -12, -0.02, 0.08);

  // Synced to narration:
  // 0.0-6.4s: steps into street & dances | 6.8-8.4s: Frau Troffea |
  // 8.8-11.2s (f 265..337): collapses from exhaustion | 11.5-12.9s (f 346..387): rises & resumes
  const stepInX = interpolate(frame, [0, 72], [290, 360], clamp);
  const collapseDown = interpolate(frame, [285, 315], [0, 1], clamp);
  const riseUp = interpolate(frame, [340, 366], [0, 1], clamp);
  const collapse = collapseDown * (1 - riseUp);

  const titleOp = interpolate(frame, [10, 32], [0, 1], clamp) * interpolate(frame, [185, 208], [1, 0], clamp);
  const nameOp = fadeWin(frame, 202, 222, 275, 295);
  const resumeOp = interpolate(frame, [342, 362], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarDuskLayer cam={cam} frame={frame} cathedralX={365} cathedralY={735} cathedralScale={0.96} />
        <MidStrasbourgLayer cam={cam} variant={0} horizonY={790} />

        {/* Main back (0.85x): flanking cobbled lane facades & lanterns */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <CobbleStreet
            topY={770}
            bottomY={1380}
            lanternGlows={[
              {x: 155, y: 890, rx: 120, ry: 30},
              {x: 565, y: 890, rx: 120, ry: 30},
              {x: 360, y: 990, rx: 145, ry: 36},
            ]}
          />
          {/* Left close half-timbered tavern wall */}
          <path d="M-240,360 L150,435 L150,865 L-240,1040 Z" fill="#0b1526" stroke="#263e61" strokeWidth={3} />
          <line x1={-80} y1={520} x2={148} y2={555} stroke="#1d304d" strokeWidth={5} />
          <line x1={-80} y1={680} x2={148} y2={695} stroke="#1d304d" strokeWidth={5} />
          <rect x={42} y={580} width={44} height={62} fill={AMBER} opacity={0.55} />
          {/* Right close half-timbered wall */}
          <path d="M960,360 L570,435 L570,865 L960,1040 Z" fill="#0b1526" stroke="#263e61" strokeWidth={3} />
          <line x1={572} y1={555} x2={800} y2={520} stroke="#1d304d" strokeWidth={5} />
          <line x1={572} y1={695} x2={800} y2={680} stroke="#1d304d" strokeWidth={5} />
          <rect x={634} y={580} width={44} height={62} fill={AMBER} opacity={0.5} />
          <StreetLantern x={175} y={640} s={0.95} side="left" frame={frame} />
          <StreetLantern x={545} y={640} s={0.95} side="right" frame={frame} />
        </ParallaxLayer>

        {/* Main subject (1.0x): Frau Troffea alone dancing in red dress */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Dancer
            x={stepInX}
            y={990}
            s={1.38}
            frame={frame}
            phase={0.3}
            isWoman={true}
            isTroffea={true}
            collapse={collapse}
            danceAmp={1}
          />
        </ParallaxLayer>

        <ForegroundFrameLayer cam={cam} frame={frame} fogOpacity={0.23} fogY={845} />

        {/* Screen-space editorial typography */}
        <DateStamp line1="JULY 1518" line2="STRASBOURG, ALSACE" />
        <g opacity={titleOp}>
          <BigText y={260} text="THE DANCING" size={62} color={GOLD} />
          <BigText y={328} text="PLAGUE" size={70} color={CREAM} />
          <line x1={210} y1={352} x2={510} y2={352} stroke={RED} strokeWidth={5} />
        </g>
        <g opacity={nameOp}>
          <BigText y={272} text="FRAU TROFFEA" size={48} color={CREAM} />
          <BigText y={324} text="ALONE IN THE STREET" size={30} color={RED} />
        </g>
        <g opacity={resumeOp}>
          <BigText y={278} text="SHE ROSE — AND" size={38} color={CREAM} />
          <BigText y={332} text="RESUMED FOR DAYS" size={44} color={GOLD} />
        </g>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 — CONTAGION (13.7 - 25.2s / frames 388..784)
// More dancers join street by street, counter 30... 50... 400 DANCING.
// Camera: right-to-left pan (+52 -> -52), slight downward drift (-10 -> +14), push (0 -> +0.085)
// ============================================================================
const Scene2 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 388, 412, 770, 784);
  const cam = makeCam(frame, 388, 780, 52, -52, -10, 14, 0, 0.085);

  const wave1 = interpolate(frame, [450, 485], [0, 1], clamp);
  const wave2 = interpolate(frame, [520, 565], [0, 1], clamp);
  const wave3 = interpolate(frame, [595, 645], [0, 1], clamp);

  const c30 = interpolate(frame, [495, 515], [0, 1], clamp);
  const c50 = interpolate(frame, [608, 626], [0, 1], clamp);
  const c400 = interpolate(frame, [642, 662], [0, 1], clamp);
  const isAugust = frame >= 572;

  const backCrowd = [
    {x: 195, y: 825, s: 0.62, w: true, p: 0.4, c: '#2a3d59', inAt: wave2},
    {x: 260, y: 816, s: 0.58, w: false, p: 1.7, c: '#332d2b', inAt: wave2},
    {x: 332, y: 812, s: 0.56, w: true, p: 2.9, c: '#3b4a5e', inAt: wave3},
    {x: 405, y: 816, s: 0.58, w: false, p: 4.1, c: '#263447', inAt: wave3},
    {x: 472, y: 824, s: 0.62, w: true, p: 5.2, c: '#473632', inAt: wave2},
    {x: 530, y: 830, s: 0.65, w: false, p: 0.9, c: '#293545', inAt: wave3},
    {x: 138, y: 836, s: 0.64, w: false, p: 2.2, c: '#2f3d52', inAt: wave3},
    {x: 586, y: 838, s: 0.64, w: true, p: 3.5, c: '#38465c', inAt: wave3},
  ];

  const midCrowd = [
    {x: 130, y: 920, s: 0.88, w: false, p: 1.1, c: '#2d3b4f', inAt: wave1},
    {x: 235, y: 905, s: 0.84, w: true, p: 2.5, c: '#3b4f6b', inAt: wave1},
    {x: 488, y: 908, s: 0.85, w: false, p: 3.9, c: '#3d332c', inAt: wave1},
    {x: 595, y: 922, s: 0.9, w: true, p: 0.7, c: '#2f4259', inAt: wave2},
    {x: 68, y: 952, s: 0.96, w: true, p: 4.6, c: '#3d4d63', inAt: wave2},
    {x: 655, y: 954, s: 0.96, w: false, p: 1.8, c: '#2b3442', inAt: wave3},
  ];

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarDuskLayer cam={cam} frame={frame} cathedralX={360} cathedralY={720} cathedralScale={0.92} />
        <MidStrasbourgLayer cam={cam} variant={1} horizonY={775} />

        {/* Back street & distant dancers joining from alleys (0.85x) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <CobbleStreet
            topY={755}
            bottomY={1380}
            lanternGlows={[
              {x: 135, y: 865, rx: 120, ry: 28},
              {x: 585, y: 865, rx: 120, ry: 28},
              {x: 360, y: 965, rx: 165, ry: 38},
            ]}
          />
          <StreetLantern x={125} y={625} s={0.85} side="left" frame={frame} />
          <StreetLantern x={595} y={625} s={0.85} side="right" frame={frame} />
          {backCrowd.map((d, i) => (
            <Dancer
              key={i}
              x={d.x}
              y={d.y}
              s={d.s}
              frame={frame}
              phase={d.p}
              isWoman={d.w}
              dressColor={d.c}
              tunicColor={d.c}
              silhouette={true}
              opacity={d.inAt * 0.88}
            />
          ))}
        </ParallaxLayer>

        {/* Mid-main street crowd + Frau Troffea in red dress (1.0x) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {midCrowd.map((d, i) => (
            <Dancer
              key={i}
              x={d.x}
              y={d.y}
              s={d.s}
              frame={frame}
              phase={d.p}
              isWoman={d.w}
              dressColor={d.c}
              tunicColor={d.c}
              opacity={d.inAt}
              flip={i % 2 === 1}
            />
          ))}
          <Dancer
            x={360}
            y={962}
            s={1.18}
            frame={frame}
            phase={0.2}
            isWoman={true}
            isTroffea={true}
          />
        </ParallaxLayer>

        {/* Near-main flanking afflicted dancers (1.15x) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <Dancer
            x={168}
            y={1048}
            s={1.14}
            frame={frame}
            phase={3.1}
            isWoman={true}
            dressColor="#293d54"
            opacity={wave2}
          />
          <Dancer
            x={558}
            y={1052}
            s={1.16}
            frame={frame}
            phase={1.4}
            isWoman={false}
            tunicColor="#382c26"
            opacity={wave3}
            flip={true}
          />
        </ParallaxLayer>

        <ForegroundFrameLayer cam={cam} frame={frame} fogOpacity={0.22} fogY={855} />

        <DateStamp
          line1={isAugust ? 'AUGUST 1518' : 'JULY 1518'}
          line2="STREET BY STREET"
        />

        {/* Escalating contagion counter: 30 ... 50 ... 400 DANCING */}
        <g opacity={c30}>
          <rect x={68} y={208} width={584} height={116} rx={10} fill="#070d1a" stroke="#2d4466" strokeWidth={3} opacity={0.86} />
          <text x={360} y={258} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={44} letterSpacing={2}>
            <tspan fill={c50 < 0.5 ? GOLD : '#8da3bd'}>30</tspan>
            <tspan fill="#5d7491" opacity={0.8}> ... </tspan>
            <tspan fill={c50 > 0.1 ? (c400 < 0.5 ? GOLD : '#8da3bd') : '#2a3c54'}>50</tspan>
            <tspan fill="#5d7491" opacity={c50 > 0.1 ? 0.8 : 0.25}> ... </tspan>
            <tspan fill={c400 > 0.1 ? RED : '#2a3c54'}>400</tspan>
          </text>
          <text
            x={360}
            y={304}
            textAnchor="middle"
            fontFamily={SANS}
            fontWeight={900}
            fontSize={34}
            letterSpacing={4}
            fill={c400 > 0.5 ? GOLD : CREAM}
          >
            DANCING
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 — GUILDHALL (25.8 - 36.3s / frames 756..1117)
// Authorities open guildhall doors, musicians with lute/fiddle,
// dancing-sim.jpg inset archive-photo card (NO SIMULATION label),
// text THE CURE MADE IT WORSE.
// Camera: diagonal left-to-right + upward glide (-38 -> +44, +16 -> -16), push (-0.03 -> +0.095)
// ============================================================================
const Scene3 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 756, 780, 1104, 1117);
  const cam = makeCam(frame, 756, 1114, -38, 44, 16, -16, -0.03, 0.095);

  // Massive guildhall wooden doors swing open around f 845..890
  const doorOpen = interpolate(frame, [840, 892], [0.22, 1], clamp);
  // Inset archive-photo card (dancing-sim.jpg) shown f 908..1030 (no SIMULATION label!)
  const cardOp = fadeWin(frame, 908, 926, 1012, 1030);
  const cardZoom = 1.03 + interpolate(frame, [908, 1030], [0, 0.08], clamp);
  const cardPanY = interpolate(frame, [908, 1030], [6, -10], clamp);
  // Final verdict banner: THE CURE MADE IT WORSE (f 1028..1114)
  const worseOp = interpolate(frame, [1028, 1046], [0, 1], clamp);
  const stageHeaderOp = fadeWin(frame, 785, 805, 896, 912);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarDuskLayer cam={cam} frame={frame} cathedralX={360} cathedralY={700} cathedralScale={0.88} />
        <MidStrasbourgLayer cam={cam} variant={-1} horizonY={770} />

        {/* Main back (0.85x): Timber-framed Strasbourg Guildhall arch & swinging doors */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          {/* Warm lantern-lit guildhall interior chamber */}
          <rect x={30} y={370} width={660} height={660} fill="#14131c" stroke="#364a66" strokeWidth={4} />
          {/* Tall arched Gothic guildhall windows showing night sky hint */}
          {[165, 360, 555].map((wx, i) => (
            <g key={i} transform={`translate(${wx},495)`}>
              <path d="M-42,60 L-42,-36 Q0,-86 42,-36 L42,60 Z" fill="#0d1e38" stroke="#475c78" strokeWidth={3} />
              <line x1={0} y1={-66} x2={0} y2={60} stroke="#32435c" strokeWidth={2.5} />
              <line x1={-42} y1={0} x2={42} y2={0} stroke="#32435c" strokeWidth={2.5} />
            </g>
          ))}
          {/* Hanging iron chandelier & warm golden guildhall light pool */}
          <circle cx={360} cy={520} r={260} fill="url(#dpLanternPool)" opacity={0.78} />
          <line x1={360} y1={370} x2={360} y2={445} stroke="#2a241d" strokeWidth={4} />
          <path d="M275,450 L445,450" stroke="#3d3022" strokeWidth={5} />
          {[290, 335, 385, 430].map((cx, i) => (
            <g key={i}>
              <rect x={cx - 4} y={432} width={8} height={18} fill={CREAM} />
              <circle cx={cx} cy={426} r={7} fill="#ffd98a" opacity={0.92} />
            </g>
          ))}

          {/* Wooden guildhall floor */}
          <path d="M-120,850 L840,850 L960,1360 L-240,1360 Z" fill="#18151d" stroke="#362c24" strokeWidth={3} />
          {/* Raised wooden musicians' stage */}
          <rect x={145} y={785} width={430} height={68} rx={3} fill="#2b1e16" stroke="#593f2e" strokeWidth={3} />
          <line x1={145} y1={802} x2={575} y2={802} stroke="#453022" strokeWidth={3} />

          {/* Heavy timber guildhall doors swinging open left & right */}
          <g transform={`translate(56,545)`}>
            <polygon
              points={`0,0 ${185 * (1 - doorOpen * 0.78)},${-20 * doorOpen} ${185 * (1 - doorOpen * 0.78)},${310 + 18 * doorOpen} 0,310`}
              fill="#2c1d14"
              stroke="#5c412d"
              strokeWidth={4}
            />
          </g>
          <g transform={`translate(664,545)`}>
            <polygon
              points={`0,0 ${-185 * (1 - doorOpen * 0.78)},${-20 * doorOpen} ${-185 * (1 - doorOpen * 0.78)},${310 + 18 * doorOpen} 0,310`}
              fill="#2c1d14"
              stroke="#5c412d"
              strokeWidth={4}
            />
          </g>
        </ParallaxLayer>

        {/* Main subject (1.0x): Musicians with Lute & Fiddle on stage + surging dancers + Frau Troffea */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Musician x={255} y={788} s={0.95} instrument="lute" frame={frame} />
          <Musician x={468} y={788} s={0.95} instrument="fiddle" frame={frame} flip={true} />

          {/* Faint drifting golden music notes above musicians */}
          {[0, 1, 2, 3].map((i) => {
            const ny = 605 - ((frame * 0.7 + i * 38) % 95);
            const nx = 290 + i * 52 + Math.sin(frame * 0.08 + i) * 10;
            return (
              <text key={i} x={nx} y={ny} fontSize={26} fill={GOLD} opacity={0.55}>
                {i % 2 === 0 ? '♪' : '♫'}
              </text>
            );
          })}

          {/* Surging crowd dancing inside guildhall */}
          <Dancer x={132} y={960} s={0.95} frame={frame} phase={0.8} isWoman={false} tunicColor="#2c3a4f" />
          <Dancer x={242} y={945} s={0.92} frame={frame} phase={2.1} isWoman={true} dressColor="#3a4a63" />
          <Dancer x={485} y={948} s={0.94} frame={frame} phase={3.6} isWoman={false} tunicColor="#3f3229" flip={true} />
          <Dancer x={596} y={962} s={0.96} frame={frame} phase={1.3} isWoman={true} dressColor="#2b3d52" flip={true} />
          <Dancer x={360} y={975} s={1.12} frame={frame} phase={0.4} isWoman={true} isTroffea={true} />
        </ParallaxLayer>

        <ForegroundFrameLayer cam={cam} frame={frame} fogOpacity={0.2} fogY={860} />

        <DateStamp line1="AUGUST 1518" line2="STRASBOURG GUILDHALLS" />

        <g opacity={stageHeaderOp}>
          <BigText y={262} text="GUILDHALLS OPENED" size={40} color={CREAM} />
          <BigText y={314} text="MUSICIANS HIRED TO PLAY" size={34} color={GOLD} />
        </g>

        <g opacity={worseOp}>
          <BigText y={262} text="THE CURE" size={44} color={CREAM} />
          <BigText y={322} text="MADE IT WORSE" size={50} color={RED} />
        </g>

        <Grain frame={frame} />
      </svg>

      {/* Inset archive-photo card showing dancing-sim.jpg (NO SIMULATION label) */}
      {cardOp > 0.01 && (
        <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 345, opacity: cardOp}}>
          <div style={{
            width: 404,
            backgroundColor: CREAM,
            padding: '12px 12px 40px 12px',
            borderRadius: 8,
            boxShadow: '0 18px 46px rgba(0,0,0,0.82)',
            transform: 'rotate(-1.2deg)',
          }}>
            <div style={{
              width: 380,
              height: 472,
              overflow: 'hidden',
              borderRadius: 4,
              border: '2px solid #2b241d',
              backgroundColor: '#09111f',
            }}>
              <Img
                src={staticFile('dancing-sim.jpg')}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: '50% 44%',
                  transform: `translateY(${cardPanY}px) scale(${cardZoom})`,
                }}
              />
            </div>
            <div style={{
              marginTop: 10,
              textAlign: 'center',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 19,
              letterSpacing: 2,
              color: '#232936',
            }}>
              STRASBOURG — SUMMER 1518
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 — BAN & SHRINE (37.1 - 52.3s / frames 1089..1576)
// NO DANCING sign, procession to Saint Vitus shrine, red shoes with painted crosses,
// crowd thinning as September light fades.
// Camera: right-to-left procession tracking (+58 -> -56), slight lift (+8 -> -14), pull-back (+0.07 -> -0.01)
// ============================================================================
const Scene4 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1089, 1113, 1564, 1576);
  const cam = makeCam(frame, 1089, 1570, 58, -56, 8, -14, 0.07, -0.01);

  const signOp = fadeWin(frame, 1105, 1126, 1205, 1228);
  const shoesOp = fadeWin(frame, 1265, 1286, 1368, 1390);
  const septFade = interpolate(frame, [1365, 1525], [0, 1], clamp);
  const processionShift = interpolate(frame, [1113, 1520], [-95, 145], clamp);

  // Crowd progressively thins out as September arrives
  const crowdA = interpolate(frame, [1375, 1435], [1, 0], clamp);
  const crowdB = interpolate(frame, [1415, 1480], [1, 0], clamp);
  const troffeaOp = interpolate(frame, [1455, 1530], [1, 0.25], clamp);
  const danceToStill = interpolate(frame, [1360, 1445], [0.55, 0], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarDuskLayer
          cam={cam}
          frame={frame}
          cathedralX={150}
          cathedralY={770}
          cathedralScale={0.56}
          september={septFade}
          moonX={590}
          moonY={140}
        />
        <MidStrasbourgLayer cam={cam} variant={0} horizonY={795} hillMode={true} />

        {/* Main back (0.85x): Hillside cobbled path & Gothic Shrine of Saint Vitus */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          {/* Rocky hill slope */}
          <path
            d="M-260,885 Q120,835 360,775 Q560,725 980,715 L980,1380 L-260,1380 Z"
            fill="#0d1728"
            stroke="#243a59"
            strokeWidth={3}
          />
          {/* Winding stone procession road climbing toward shrine */}
          <path
            d="M-240,1045 Q120,975 340,910 Q480,870 545,780 L615,780 Q535,905 375,975 Q140,1065 -240,1155 Z"
            fill="#162338"
            stroke="#2d4466"
            strokeWidth={2.5}
          />

          {/* Shrine of Saint Vitus stone chapel (upper right hill) */}
          <g transform="translate(530,772)">
            {/* Warm candle glow radiating from chapel door */}
            <circle cx={0} cy={-45} r={145} fill="url(#dpLanternPool)" opacity={0.68 - septFade * 0.24} />
            {/* Stone chapel body */}
            <rect x={-96} y={-148} width={192} height={148} fill="#142034" stroke="#3c5478" strokeWidth={3} />
            <polygon points="-112,-148 0,-238 112,-148" fill="#0d1626" stroke="#425c82" strokeWidth={3} />
            {/* Stone cross atop gable */}
            <line x1={0} y1={-238} x2={0} y2={-286} stroke={CREAM} strokeWidth={5} />
            <line x1={-16} y1={-268} x2={16} y2={-268} stroke={CREAM} strokeWidth={5} />
            {/* Gothic doorway with warm interior votive light */}
            <path d="M-34,0 L-34,-86 Q0,-124 34,-86 L34,0 Z" fill="#ffb84d" opacity={0.55 - septFade * 0.2} stroke="#557096" strokeWidth={3} />
            <path d="M-24,0 L-24,-78 Q0,-108 24,-78 L24,0 Z" fill="#ffd98a" opacity={0.45 - septFade * 0.15} />
            {/* Lancet side windows */}
            <rect x={-72} y={-105} width={16} height={42} rx={8} fill={AMBER} opacity={0.48} />
            <rect x={56} y={-105} width={16} height={42} rx={8} fill={AMBER} opacity={0.48} />
            <text x={0} y={-158} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={CREAM} letterSpacing={2}>
              ST. VITUS
            </text>
          </g>
        </ParallaxLayer>

        {/* Main subject (1.0x): Weary procession walking to Shrine wearing red shoes, thinning in September */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Dancer
            x={105 + processionShift * 0.85}
            y={985 - processionShift * 0.2}
            s={0.96}
            frame={frame}
            phase={0.5}
            isWoman={false}
            tunicColor="#2d384a"
            danceAmp={danceToStill}
            walkCycle={1}
            redShoes={true}
            opacity={crowdA}
          />
          <Dancer
            x={215 + processionShift * 0.9}
            y={952 - processionShift * 0.22}
            s={0.92}
            frame={frame}
            phase={1.9}
            isWoman={true}
            dressColor="#32465e"
            danceAmp={danceToStill}
            walkCycle={1}
            redShoes={true}
            opacity={crowdB}
          />
          <Dancer
            x={325 + processionShift * 0.95}
            y={918 - processionShift * 0.24}
            s={1.04}
            frame={frame}
            phase={0.2}
            isWoman={true}
            isTroffea={true}
            danceAmp={danceToStill}
            walkCycle={1}
            redShoes={true}
            opacity={troffeaOp}
          />
          <Dancer
            x={420 + processionShift * 0.85}
            y={878 - processionShift * 0.24}
            s={0.82}
            frame={frame}
            phase={3.1}
            isWoman={false}
            tunicColor="#3d3028"
            danceAmp={danceToStill}
            walkCycle={1}
            redShoes={true}
            opacity={crowdA}
          />
          <Dancer
            x={480 + processionShift * 0.72}
            y={836 - processionShift * 0.2}
            s={0.72}
            frame={frame}
            phase={4.4}
            isWoman={true}
            dressColor="#29384d"
            danceAmp={danceToStill}
            walkCycle={1}
            redShoes={true}
            opacity={crowdB * 0.85}
          />
        </ParallaxLayer>

        {/* Near-main (1.15x): NO DANCING wooden proclamation post */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT} opacity={signOp}>
          <g transform="translate(178,690) rotate(-3)">
            <rect x={-10} y={-20} width={20} height={380} fill="#2e2117" stroke="#523b29" strokeWidth={2.5} />
            <rect x={-124} y={-110} width={248} height={152} rx={6} fill={CREAM} stroke="#3b2b1e" strokeWidth={6} />
            <rect x={-112} y={-98} width={224} height={128} fill="none" stroke="#b39c7d" strokeWidth={2} />
            <text x={0} y={-54} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill="#4a392b" letterSpacing={2}>
              BY COUNCIL DECREE
            </text>
            <text x={0} y={-6} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={36} fill={RED}>
              NO DANCING
            </text>
            <circle cx={82} cy={14} r={14} fill={RED} stroke="#780c15" strokeWidth={2} />
          </g>
        </ParallaxLayer>

        <ForegroundFrameLayer cam={cam} frame={frame} fogOpacity={0.24} fogY={875} showLantern={false} />

        {/* Archival detail card: RED SHOES WITH PAINTED CROSSES & holy water */}
        <g transform="translate(360,520) rotate(1.2)" opacity={shoesOp}>
          <rect x={-236} y={-136} width={480} height={278} rx={10} fill="#02050c" opacity={0.68} />
          <rect x={-240} y={-140} width={472} height={272} rx={8} fill={CREAM} stroke="#2e241b" strokeWidth={5} />
          <rect x={-240} y={-140} width={472} height={46} rx={6} fill="#182233" />
          <text x={-4} y={-109} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={CREAM} letterSpacing={2}>
            RITUAL AT ST. VITUS SHRINE
          </text>

          {/* Pair of medieval red leather shoes with painted white crosses */}
          <g transform="translate(-86,18)">
            <path d="M-64,28 Q-68,-14 -32,-18 L18,-14 Q62,-4 76,22 Q68,38 24,38 L-52,38 Q-64,38 -64,28 Z" fill={CRIMSON} stroke="#6e0e16" strokeWidth={3} />
            <path d="M-38,-14 Q-16,4 8,-10" fill="none" stroke="#520a10" strokeWidth={3} />
            {/* Painted cross on shoe */}
            <line x1={18} y1={-6} x2={18} y2={26} stroke={CREAM} strokeWidth={5} strokeLinecap="round" />
            <line x1={4} y1={8} x2={32} y2={8} stroke={CREAM} strokeWidth={5} strokeLinecap="round" />
          </g>
          <g transform="translate(88,26) scale(-1,1)">
            <path d="M-64,28 Q-68,-14 -32,-18 L18,-14 Q62,-4 76,22 Q68,38 24,38 L-52,38 Q-64,38 -64,28 Z" fill={RED} stroke="#780f18" strokeWidth={3} />
            <path d="M-38,-14 Q-16,4 8,-10" fill="none" stroke="#520a10" strokeWidth={3} />
            {/* Painted cross on shoe */}
            <line x1={18} y1={-6} x2={18} y2={26} stroke={CREAM} strokeWidth={5} strokeLinecap="round" />
            <line x1={4} y1={8} x2={32} y2={8} stroke={CREAM} strokeWidth={5} strokeLinecap="round" />
          </g>

          {/* Holy water droplets */}
          {[-120, -45, 25, 95, 145].map((dx, i) => {
            const dy = -68 + ((frame * 1.4 + i * 27) % 68);
            return <circle key={i} cx={dx} cy={dy} r={3.2} fill="#6ea6e0" opacity={0.78} />;
          })}

          <text x={-4} y={108} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} fill="#26303f" letterSpacing={1.5}>
            RED SHOES • PAINTED CROSSES
          </text>
        </g>

        <DateStamp
          line1={septFade > 0.35 ? 'SEPTEMBER 1518' : 'AUGUST 1518'}
          line2="SHRINE OF ST. VITUS"
        />

        <g opacity={septFade}>
          <BigText y={266} text="BY EARLY SEPTEMBER" size={38} color={CREAM} />
          <BigText y={322} text="THE MANIA FADED" size={44} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 — ARCHIVE NOTES (52.3 - 64.0s / frames 1548..1928)
// Chronicle page + sequential stamps:
// DOCUMENTED EVENT / EXPLANATION UNPROVEN / DEATH TOLL DISPUTED
// Camera: diagonal downward-right drift (-36 -> +36, -18 -> +16), gentle push (-0.01 -> +0.065)
// ============================================================================
const Stamp = ({x, y, text, color = RED, rot = -6, progress = 1}) => {
  if (progress <= 0.01) return null;
  const sc = interpolate(progress, [0, 1], [1.45, 1], clamp);
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${sc})`} opacity={progress}>
      <rect x={-228} y={-32} width={456} height={64} rx={6} fill={CREAM} fillOpacity={0.86} stroke={color} strokeWidth={5.5} />
      <rect x={-220} y={-25} width={440} height={50} rx={3} fill="none" stroke={color} strokeWidth={1.8} opacity={0.65} />
      <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={29} fill={color} letterSpacing={2.5}>
        {text}
      </text>
    </g>
  );
};

const Scene5 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1548, 1572, 1916, 1928);
  const cam = makeCam(frame, 1548, 1924, -36, 36, -18, 16, -0.01, 0.065);

  const s1 = interpolate(frame, [1560, 1582], [0, 1], clamp); // DOCUMENTED EVENT
  const s2 = interpolate(frame, [1612, 1634], [0, 1], clamp); // EXPLANATION UNPROVEN
  const s3 = interpolate(frame, [1695, 1718], [0, 1], clamp); // DEATH TOLL DISPUTED
  const cardFloat = Math.sin(frame * 0.04) * 4;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarDuskLayer cam={cam} frame={frame} cathedralX={360} cathedralY={730} cathedralScale={0.9} />
        <MidStrasbourgLayer cam={cam} variant={2} horizonY={790} />

        {/* Main back (0.85x): moody street & warm study lantern glow behind archive chronicle */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <CobbleStreet topY={785} bottomY={1380} lanternGlows={[{x: 360, y: 920, rx: 190, ry: 55}]} />
          <StreetLantern x={115} y={640} s={0.9} side="left" frame={frame} />
          <StreetLantern x={605} y={640} s={0.9} side="right" frame={frame} />
        </ParallaxLayer>

        {/* Main subject (1.0x): Aged 1518 Strasbourg Chronicle Page + Archive Stamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g transform={`translate(360,${595 + cardFloat}) rotate(-1.2)`}>
            {/* Shadow & stacked parchment sheet */}
            <rect x={-278} y={-322} width={572} height={648} rx={10} fill="#02050c" opacity={0.72} />
            <rect x={-292} y={-328} width={572} height={644} rx={8} fill="#dfd1b6" transform="rotate(2.2)" />
            <rect x={-286} y={-330} width={572} height={646} rx={8} fill={CREAM} stroke="#473828" strokeWidth={4} />

            {/* Chronicle dark archival header strip */}
            <rect x={-286} y={-330} width={572} height={68} rx={6} fill="#182233" />
            <text x={0} y={-286} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={GOLD} letterSpacing={3}>
              ARCHIVE NOTES • 1518
            </text>

            {/* Ruled chronicle lines & primary source excerpts */}
            <text x={-246} y={-222} fontFamily={MONO} fontWeight={700} fontSize={22} fill="#252c38">
              FILE: STRASBOURG COUNCIL MINUTES
            </text>
            <line x1={-246} y1={-206} x2={246} y2={-206} stroke="#b5a386" strokeWidth={2} />
            <text x={-246} y={-172} fontFamily={MONO} fontWeight={700} fontSize={20} fill="#4a4033">
              &quot;A STRANGE AFFLICTION OF DANCING...&quot;
            </text>
            <text x={-246} y={-138} fontFamily={MONO} fontWeight={700} fontSize={19} fill="#5e5243">
              STRASBOURG CITY RECORDS (1518)
            </text>
            <line x1={-246} y1={-118} x2={246} y2={-118} stroke="#cbbba0" strokeWidth={1.8} strokeDasharray="6 5" />

            {/* Subtle background ledger lines */}
            {[-75, -25, 25, 75, 125, 175, 225].map((ly, i) => (
              <line key={i} x1={-246} y1={ly} x2={246} y2={ly} stroke="#d4c6ac" strokeWidth={1.5} />
            ))}

            {/* Small archival wax seal at bottom right */}
            <circle cx={215} cy={258} r={28} fill={CRIMSON} stroke="#780e16" strokeWidth={3} opacity={0.88} />
            <text x={215} y={265} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={CREAM}>
              1518
            </text>

            {/* Three crisp archival status stamps */}
            <Stamp x={0} y={-44} text="DOCUMENTED EVENT" color="#1c4a38" rot={-3.2} progress={s1} />
            <Stamp x={0} y={66} text="EXPLANATION UNPROVEN" color={RED} rot={2.4} progress={s2} />
            <Stamp x={0} y={178} text="DEATH TOLL DISPUTED" color={RED} rot={-2.8} progress={s3} />
          </g>
        </ParallaxLayer>

        <ForegroundFrameLayer cam={cam} frame={frame} fogOpacity={0.18} fogY={880} />

        <DateStamp line1="ARCHIVE NOTES" line2="STRASBOURG CHRONICLES" />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 — THEORIES (64.0 - 80.8s / frames 1900..2450)
// Three archive cards:
//   1. POSSESSION
//   2. ERGOT POISONING
//   3. MASS PSYCHOGENIC DISORDER (highlighted MOST WIDELY ACCEPTED)
// Camera: right-to-left glide (+46 -> -46), slight upward tilt (+12 -> -12), zoom (0 -> +0.07)
// ============================================================================
const TheoryCard = ({
  y,
  num,
  title,
  sub,
  icon,
  opacity = 1,
  active = false,
  badge = null,
}) => (
  <g transform={`translate(360,${y})`} opacity={opacity}>
    {/* Drop shadow */}
    <rect x={-292} y={-68} width={596} height={badge ? 168 : 146} rx={12} fill="#02050c" opacity={0.72} />
    {/* Gold highlight halo for active/accepted card */}
    {active && (
      <rect
        x={-304}
        y={-80}
        width={608}
        height={badge ? 180 : 158}
        rx={14}
        fill="none"
        stroke={GOLD}
        strokeWidth={4}
        opacity={0.92}
      />
    )}
    {/* Card body */}
    <rect
      x={-298}
      y={-74}
      width={596}
      height={badge ? 168 : 146}
      rx={10}
      fill={active ? '#f7efdf' : '#121d30'}
      stroke={active ? GOLD : '#354d70'}
      strokeWidth={3.5}
    />
    {/* Left accent strip */}
    <rect
      x={-298}
      y={-74}
      width={16}
      height={badge ? 168 : 146}
      rx={4}
      fill={active ? GOLD : RED}
    />
    {/* Icon well */}
    <circle
      cx={-228}
      cy={0}
      r={38}
      fill={active ? '#1a2436' : '#09111f'}
      stroke={active ? GOLD : '#3e587d'}
      strokeWidth={2.5}
    />
    <g transform="translate(-228,0)">{icon}</g>

    {/* Case index & Title */}
    <text
      x={-172}
      y={-32}
      fontFamily={MONO}
      fontWeight={700}
      fontSize={19}
      fill={active ? CRIMSON : '#8fa6c2'}
      letterSpacing={2}
    >
      THEORY 0{num}
    </text>
    <text
      x={-172}
      y={8}
      fontFamily={SANS}
      fontWeight={900}
      fontSize={title.length > 18 ? 27 : 32}
      fill={active ? '#121824' : CREAM}
    >
      {title}
    </text>
    <text
      x={-172}
      y={42}
      fontFamily={MONO}
      fontWeight={700}
      fontSize={18}
      fill={active ? '#333d4f' : '#9fb3c8'}
    >
      {sub}
    </text>

    {/* MOST WIDELY ACCEPTED badge */}
    {badge && (
      <g transform="translate(88,68)">
        <rect x={-192} y={-20} width={384} height={38} rx={6} fill={RED} />
        <text y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={GOLD} letterSpacing={2}>
          ★ {badge}
        </text>
      </g>
    )}
  </g>
);

const Scene6 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1900, 1924, 2438, 2450);
  const cam = makeCam(frame, 1900, 2446, 46, -46, 12, -12, 0, 0.07);

  const card1In = interpolate(frame, [1906, 1926], [0, 1], clamp);
  const card2In = interpolate(frame, [1972, 1994], [0, 1], clamp);
  const card3In = interpolate(frame, [2094, 2118], [0, 1], clamp);
  const acceptActive = frame >= 2115;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarDuskLayer cam={cam} frame={frame} cathedralX={360} cathedralY={735} cathedralScale={0.9} />
        <MidStrasbourgLayer cam={cam} variant={-2} horizonY={795} />

        {/* Back street with distant dancing Frau Troffea silhouette motif (0.85x) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <CobbleStreet topY={790} bottomY={1380} lanternGlows={[{x: 360, y: 970, rx: 160, ry: 40}]} />
          <Dancer x={255} y={965} s={0.8} frame={frame} phase={1.4} isWoman={false} silhouette={true} opacity={0.62} />
          <Dancer x={360} y={980} s={0.92} frame={frame} phase={0.3} isWoman={true} isTroffea={true} silhouette={true} opacity={0.85} />
          <Dancer x={465} y={965} s={0.8} frame={frame} phase={2.8} isWoman={true} silhouette={true} opacity={0.62} />
        </ParallaxLayer>

        {/* Main subject (1.0x): Three structured Theory Archive Cards */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <TheoryCard
            y={346}
            num={1}
            title="POSSESSION"
            sub="DEMONS & OVERHEATED BLOOD (1518)"
            opacity={card1In * (acceptActive ? 0.72 : 1)}
            active={!acceptActive && frame < 1974}
            icon={
              <g>
                <path d="M0,-22 C14,-6 18,8 0,22 C-18,8 -14,-6 0,-22 Z" fill={RED} />
                <path d="M0,-8 C7,0 9,10 0,18 C-9,10 -7,0 0,-8 Z" fill={GOLD} />
              </g>
            }
          />
          <TheoryCard
            y={522}
            num={2}
            title="ERGOT POISONING"
            sub="CONTAMINATED RYE BREAD FUNGUS"
            opacity={card2In * (acceptActive ? 0.72 : 1)}
            active={!acceptActive && frame >= 1974}
            icon={
              <g>
                <line x1={0} y1={22} x2={0} y2={-20} stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
                <ellipse cx={-8} cy={-12} rx={6} ry={3.2} transform="rotate(-30 -8 -12)" fill={GOLD} />
                <ellipse cx={8} cy={-6} rx={6} ry={3.2} transform="rotate(30 8 -6)" fill={GOLD} />
                <ellipse cx={-8} cy={0} rx={6} ry={3.2} transform="rotate(-30 -8 0)" fill="#522659" stroke={RED} strokeWidth={1.2} />
                <ellipse cx={8} cy={6} rx={6} ry={3.2} transform="rotate(30 8 6)" fill="#522659" stroke={RED} strokeWidth={1.2} />
              </g>
            }
          />
          <TheoryCard
            y={714}
            num={3}
            title="MASS PSYCHOGENIC DISORDER"
            sub="FAMINE • DISEASE • EXTREME STRESS"
            opacity={card3In}
            active={acceptActive}
            badge="MOST WIDELY ACCEPTED"
            icon={
              <g>
                <circle cx={0} cy={-6} r={11} fill="none" stroke={GOLD} strokeWidth={2.5} />
                <path d="M-16,16 Q0,4 16,16" fill="none" stroke={GOLD} strokeWidth={2.8} strokeLinecap="round" />
                <path d="M-22,-14 Q-28,-6 -22,2" fill="none" stroke={RED} strokeWidth={2.4} strokeLinecap="round" />
                <path d="M22,-14 Q28,-6 22,2" fill="none" stroke={RED} strokeWidth={2.4} strokeLinecap="round" />
              </g>
            }
          />
        </ParallaxLayer>

        <ForegroundFrameLayer cam={cam} frame={frame} fogOpacity={0.2} fogY={895} />

        <DateStamp line1="THEORIES" line2="THREE EXPLANATIONS" />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 — END CARD (81.5 - 88.5s / frames 2422..2655)
// Question: WHICH EXPLANATION WOULD YOU HAVE BELIEVED?
// CTA: SUBSCRIBE TO OPEN THE NEXT DRAWER + Thirteenth Drawer motif
// Camera: haunting pull-back dolly-out (+0.09 -> -0.02), gentle left-to-right drift (-40 -> +40)
// ============================================================================
const Scene7 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2422, 2446], [0, 1], clamp);
  const cam = makeCam(frame, 2422, 2655, -40, 40, -10, 10, 0.09, -0.02);

  const qIn = interpolate(frame, [2428, 2452], [0, 1], clamp);
  const drawerPull = interpolate(frame, [2485, 2560], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2505, 2532], [0, 1], clamp);
  const pullY = drawerPull * 38;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarDuskLayer cam={cam} frame={frame} cathedralX={360} cathedralY={735} cathedralScale={0.94} />
        <MidStrasbourgLayer cam={cam} variant={1} horizonY={795} />

        {/* Back street with distant solitary Frau Troffea red motif fading into dusk (0.85x) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <CobbleStreet topY={780} bottomY={1380} lanternGlows={[{x: 360, y: 940, rx: 145, ry: 34}]} />
          <Dancer
            x={360}
            y={935}
            s={0.78}
            frame={frame}
            phase={0.5}
            isWoman={true}
            isTroffea={true}
            danceAmp={0.45}
            opacity={0.74}
          />
        </ParallaxLayer>

        {/* Main subject (1.0x): The Thirteenth Drawer archival cabinet motif opening with golden light */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g transform="translate(360,600)">
            {/* Warm golden mystery light spilling out of the open drawer */}
            <ellipse cx={0} cy={-18 + pullY * 0.35} rx={210} ry={105} fill="url(#dpDrawerGlow)" opacity={0.35 + drawerPull * 0.65} />

            {/* Dark walnut archive cabinet frame */}
            <rect x={-215} y={-115} width={430} height={212} rx={10} fill="#141012" stroke="#473628" strokeWidth={5} />
            <rect x={-196} y={-96} width={392} height={174} rx={5} fill="#08070a" />

            {/* Glowing interior documents inside the drawer */}
            <g opacity={0.3 + drawerPull * 0.7}>
              <polygon points={`-172,-78 172,-78 ${186},${-12 + pullY} ${-186},${-12 + pullY}`} fill="#ffb84d" opacity={0.28} />
              <rect x={-125} y={-56} width={250} height={68} rx={4} fill={CREAM} opacity={0.85} />
              <line x1={-98} y1={-34} x2={98} y2={-34} stroke="#8a7a64" strokeWidth={3} />
              <line x1={-98} y1={-16} x2={65} y2={-16} stroke="#8a7a64" strokeWidth={3} />
            </g>

            {/* Sliding Drawer Front (XIII) */}
            <g transform={`translate(0,${pullY})`}>
              <rect x={-192} y={-34} width={384} height={118} rx={6} fill="#261b15" stroke="#6e523a" strokeWidth={4} />
              <rect x={-176} y={-20} width={352} height={90} rx={4} fill="none" stroke="#4d3827" strokeWidth={2.5} />
              {/* Brass label holder reading XIII */}
              <rect x={-62} y={-8} width={124} height={36} rx={4} fill="#17120e" stroke={GOLD} strokeWidth={2.8} />
              <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={GOLD} letterSpacing={4}>
                XIII
              </text>
              {/* Brass drawer pull handle */}
              <path d="M-44,44 Q0,66 44,44" fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
              <circle cx={-44} cy={44} r={5} fill={AMBER} />
              <circle cx={44} cy={44} r={5} fill={AMBER} />
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundFrameLayer cam={cam} frame={frame} fogOpacity={0.22} fogY={875} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 24 • STRASBOURG 1518" />

        {/* Question text */}
        <g opacity={qIn}>
          <BigText y={258} text="WHICH EXPLANATION" size={44} color={CREAM} />
          <BigText y={316} text="WOULD YOU HAVE" size={42} color={CREAM} />
          <BigText y={376} text="BELIEVED?" size={54} color={GOLD} />
        </g>

        {/* CTA banner */}
        <g opacity={ctaIn}>
          <rect x={54} y={808} width={612} height={112} rx={12} fill="#09101f" stroke={GOLD} strokeWidth={3.5} opacity={0.92} />
          <text x={360} y={856} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={1}>
            SUBSCRIBE TO OPEN
          </text>
          <text x={360} y={898} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={CREAM} letterSpacing={3}>
            THE NEXT DRAWER
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// Word-by-word captions at bottom (current/spoken words highlighted gold, like REFERENSI-25D)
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
          fontFamily: SANS,
          fontWeight: 900,
          fontSize: 46,
          lineHeight: 1.24,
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

export const ZelvaDancing = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-dancing.mp3')} />
      {frame < 418 && <Scene1 />}
      {frame >= 388 && frame < 786 && <Scene2 />}
      {frame >= 756 && frame < 1119 && <Scene3 />}
      {frame >= 1089 && frame < 1578 && <Scene4 />}
      {frame >= 1548 && frame < 1930 && <Scene5 />}
      {frame >= 1900 && frame < 2452 && <Scene6 />}
      {frame >= 2422 && <Scene7 />}
      <Captions />
    </AbsoluteFill>
  );
};
