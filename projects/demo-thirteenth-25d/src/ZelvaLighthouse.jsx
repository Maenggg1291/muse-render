import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_lighthouse';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep15 THE LIGHTHOUSE — Flannan Isles (83.3s, 2500 frames @30fps)
// Night File 2.5D parallax edition: dark navy night, single light source, red = subject,
// faceless figures, evidence inserts, typewriter date stamps, explicit multi-depth parallax.
// Beats: 1 hook 0-244 | 2 station/names 234-828 | 3 log/slate 818-1303 |
// 4 midnight steamer + sim inset 1293-1498 | 5 Hesperus/station 1488-1939 |
// 6 Muirhead wave 1929-2196 | 7 closing + title 2186-2500

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const MONO = 'Courier New, monospace';

// Explicit depth parallax factors (camera pan & dolly scale multiply by depth)
const DEPTH = {
  FAR: 0.15,      // moon, stars, distant clouds
  MID: 0.45,      // distant Hebrides rocks/islands, mid ocean swells
  MAIN_BACK: 0.85,// background architectural/island plane
  MAIN: 1.0,      // primary lighthouse, cliffs, ships, keepers
  MAIN_FRONT: 1.15,// near-subject plane (foreground keepers, Moore, passing steamer)
  FG: 1.72,       // large dark framing rock silhouettes, foreground wave crests, spray
  FG_FOG: 1.95,   // drifting foreground fog bands crossing in front of subject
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
    <linearGradient id="seaMidGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0b182e" />
      <stop offset="45%" stopColor="#07101f" />
      <stop offset="100%" stopColor="#030710" />
    </linearGradient>
    <linearGradient id="seaFgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#071324" stopOpacity="0.92" />
      <stop offset="100%" stopColor="#02050c" stopOpacity="0.98" />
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
    <radialGradient id="vig" cx="50%" cy="46%" r="76%">
      <stop offset="58%" stopColor="#000" stopOpacity="0" />
      <stop offset="100%" stopColor="#000" stopOpacity="0.62" />
    </radialGradient>
    <radialGradient id="beamGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff7cc" stopOpacity="0.95" />
      <stop offset="35%" stopColor="#ffd21f" stopOpacity="0.45" />
      <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8f1ff" stopOpacity="0.42" />
      <stop offset="38%" stopColor="#8fb2db" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#5d82b0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lanternPool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcb66" stopOpacity="0.34" />
      <stop offset="48%" stopColor="#ff9e3d" stopOpacity="0.12" />
      <stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </radialGradient>
    <filter id="fgBlur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.8" />
    </filter>
    <filter id="fogSoft" x="-20%" y="-45%" width="140%" height="190%">
      <feGaussianBlur stdDeviation="9" />
    </filter>
  </defs>
);

// LAYER 1 (FAR, 0.15x): Overscanned sky, twinkling stars, luminous moon, drifting distant clouds
const FarSkyLayer = ({cam, frame, moonX = 595, moonY = 128, storm = 0}) => {
  const cloudDrift1 = ((frame * (0.28 + storm * 0.25)) % 1360) - 260;
  const cloudDrift2 = ((frame * (0.18 + storm * 0.18) + 640) % 1360) - 260;
  const cloudDrift3 = ((frame * (0.36 + storm * 0.3) + 320) % 1360) - 260;
  const cloudFill = storm > 0.5 ? '#122038' : '#182b47';
  const cloudRim = storm > 0.5 ? '#263d5e' : '#314d75';

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      {/* Overscanned sky canvas (-260..980 x -220..1500) */}
      <rect x={-260} y={-220} width={1240} height={1720} fill="url(#nfsky)" />

      {/* Overscanned deterministic starfield (smaller & paler for far depth) */}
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

      {/* Pale moon & atmospheric halo */}
      <g transform={`translate(${moonX},${moonY})`}>
        <circle r={130} fill="url(#moonHalo)" opacity={storm > 0.6 ? 0.65 : 1} />
        <circle r={30} fill="#dfe8f5" opacity={storm > 0.6 ? 0.58 : 0.82} />
        <circle cx={-8} cy={-6} r={7} fill="#b8c9e0" opacity={0.32} />
        <circle cx={9} cy={7} r={5} fill="#b8c9e0" opacity={0.28} />
        <circle cx={-3} cy={12} r={4} fill="#b8c9e0" opacity={0.22} />
      </g>

      {/* Distant slow-drifting cloud bands */}
      <g opacity={storm > 0.5 ? 0.74 : 0.52}>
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

      {/* Subtle distant horizon atmospheric mist */}
      <rect x={-260} y={640} width={1240} height={240} fill="url(#horizonHaze)" />
    </ParallaxLayer>
  );
};

// LAYER 2 (MID, 0.45x): Distant Outer Hebrides islands/sea stacks + mid-distance ocean & moonlight shimmer
const MidHorizonLayer = ({cam, frame, seaY = 850, storm = 0, moonX = 595, variant = 0}) => {
  const w = Math.sin(frame * 0.075) * (6 + storm * 12);
  const shift = variant * 55;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Pale hazy far-mid island ridge (atmospheric perspective: paler & smaller) */}
      <g transform={`translate(${shift},0)`}>
        <path
          d={`M-300,${seaY + 8} L-215,${seaY - 38} L-135,${seaY - 64} L-55,${seaY - 42} L25,${seaY - 76} L115,${seaY - 30} L205,${seaY - 14} L275,${seaY + 8} Z`}
          fill="#0d1b32"
          opacity={0.78}
        />
        <path
          d={`M435,${seaY + 8} L515,${seaY - 26} L590,${seaY - 78} L660,${seaY - 52} L745,${seaY - 88} L840,${seaY - 40} L960,${seaY - 54} L1040,${seaY + 8} Z`}
          fill="#0d1b32"
          opacity={0.78}
        />
        {/* Closer mid-distance jagged sea stacks */}
        <path
          d={`M-240,${seaY + 14} L-175,${seaY - 48} L-145,${seaY - 92} L-112,${seaY - 42} L-62,${seaY + 14} Z`}
          fill="#102038"
          stroke="#253e61"
          strokeWidth={1.8}
          opacity={0.86}
        />
        <path
          d={`M645,${seaY + 14} L695,${seaY - 46} L732,${seaY - 102} L768,${seaY - 38} L820,${seaY + 14} Z`}
          fill="#102038"
          stroke="#253e61"
          strokeWidth={1.8}
          opacity={0.86}
        />
        <path
          d={`M160,${seaY + 12} L200,${seaY - 34} L228,${seaY - 56} L260,${seaY - 22} L295,${seaY + 12} Z`}
          fill="#0f1d34"
          opacity={0.74}
        />
      </g>

      {/* Overscanned mid-distance sea expanse */}
      <rect x={-300} y={seaY} width={1320} height={1520 - seaY} fill="url(#seaMidGrad)" />
      <line x1={-300} y1={seaY} x2={1020} y2={seaY} stroke="#2e4d73" strokeWidth={2.5} opacity={0.5} />

      {/* Moonlight reflection glints on mid water */}
      <g opacity={storm > 0.6 ? 0.25 : 0.45}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ry = seaY + 18 + i * 24;
          const rw = 22 + i * 11 + Math.sin(frame * 0.11 + i * 1.4) * 9;
          const rx = moonX - 25 + Math.sin(frame * 0.08 + i * 2.3) * 14;
          return (
            <ellipse
              key={i}
              cx={rx}
              cy={ry}
              rx={rw}
              ry={2.6}
              fill="#b9d4f2"
              opacity={0.55 - i * 0.07}
            />
          );
        })}
      </g>

      {/* Mid-layer rolling ocean swells (overscanned -300..1040) */}
      {[0, 1, 2, 3].map((i) => {
        const wy = seaY + 28 + i * 56 + (i % 2 ? -w : w);
        const scroll = ((frame * (0.65 + i * 0.22)) % 260);
        return (
          <path
            key={i}
            stroke={storm > 0.4 ? '#345880' : '#264366'}
            strokeWidth={4.5}
            fill="none"
            strokeLinecap="round"
            opacity={0.62 - i * 0.1}
            d={`M${-360 + scroll},${wy} Q${-230 + scroll},${wy - 18 - storm * 10} ${-100 + scroll},${wy} T${160 + scroll},${wy} T${420 + scroll},${wy} T${680 + scroll},${wy} T${940 + scroll},${wy} T${1200 + scroll},${wy}`}
          />
        );
      })}

      {/* Mid-distance fine rain streaks during storm scenes */}
      {storm > 0.45 && (
        <g stroke="#7c98b8" strokeWidth={2.2} strokeLinecap="round" opacity={0.34}>
          {Array.from({length: 26}).map((_, i) => {
            const x = -220 + i * 44;
            const y = 80 + ((i * 89 + frame * 8.5) % 860);
            return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 38} />;
          })}
        </g>
      )}
    </ParallaxLayer>
  );
};

// LAYER 4 (FOREGROUND, 1.72x & 1.95x): Large dark framing corner boulders, rolling foreground wave crests,
// sea spray, storm rain, and translucent drifting fog bands crossing IN FRONT of the main subject.
const ForegroundLayer = ({
  cam,
  frame,
  waveY = 935,
  storm = 0.25,
  fogOpacity = 0.22,
  fogY = 740,
  rockHeight = 1,
  showWaves = true,
  rainOpacity = 0,
}) => {
  const waveBob = Math.sin(frame * 0.11) * (9 + storm * 16);
  const waveScroll1 = (frame * (1.5 + storm * 1.4)) % 320;
  const waveScroll2 = (frame * (2.1 + storm * 1.8)) % 360;

  // Continuous horizontal drift for foreground fog ribbons (loops seamlessly across overscan)
  const fogX1 = -340 + ((frame * (1.25 + storm * 1.1)) % 1560);
  const fogX2 = -340 + ((frame * (0.85 + storm * 0.75) + 760) % 1560);
  const fogX3 = 1180 - ((frame * (1.05 + storm * 0.8) + 420) % 1560);

  return (
    <>
      {/* Foreground rock silhouettes + rolling wave crests + sea spray (depth 1.72x) */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        {showWaves && (
          <g>
            {/* Dark surging foreground wave body near bottom */}
            <path
              d={`M-360,1520 L-360,${waveY + 42 + waveBob} Q${-180 - waveScroll1 * 0.2},${waveY - 6 + waveBob} ${-20},${waveY + 34 - waveBob * 0.5} T340,${waveY + 26 + waveBob * 0.6} T700,${waveY + 38 - waveBob * 0.4} T1080,${waveY + 22 + waveBob} L1080,1520 Z`}
              fill="url(#seaFgGrad)"
            />

            {/* Foreground foaming wave crest 1 */}
            <path
              d={`M${-420 + waveScroll1},${waveY + 18 + waveBob} Q${-260 + waveScroll1},${waveY - 22 - storm * 16 + waveBob} ${-100 + waveScroll1},${waveY + 18 + waveBob} T${220 + waveScroll1},${waveY + 18 + waveBob} T${540 + waveScroll1},${waveY + 18 + waveBob} T${860 + waveScroll1},${waveY + 18 + waveBob} T${1180 + waveScroll1},${waveY + 18 + waveBob}`}
              fill="none"
              stroke={storm > 0.5 ? '#7ca8cf' : '#4a7099'}
              strokeWidth={7.5}
              strokeLinecap="round"
              opacity={0.62}
            />

            {/* Foreground foaming wave crest 2 (closer & bigger) */}
            <path
              d={`M${-460 - waveScroll2 * 0.6 + 360},${waveY + 72 - waveBob * 0.8} Q${-280 - waveScroll2 * 0.6 + 360},${waveY + 30 - storm * 18 - waveBob * 0.8} ${-100 - waveScroll2 * 0.6 + 360},${waveY + 72 - waveBob * 0.8} T${260 - waveScroll2 * 0.6 + 360},${waveY + 72 - waveBob * 0.8} T${620 - waveScroll2 * 0.6 + 360},${waveY + 72 - waveBob * 0.8} T${980 - waveScroll2 * 0.6 + 360},${waveY + 72 - waveBob * 0.8}`}
              fill="none"
              stroke={storm > 0.5 ? '#c6ddf2' : '#5e86b0'}
              strokeWidth={9}
              strokeLinecap="round"
              opacity={0.44}
            />

            {/* Airborne sea spray droplets */}
            <g opacity={0.45 + storm * 0.35}>
              {Array.from({length: 16}).map((_, i) => {
                const baseX = -160 + rnd(i, 31) * 1040;
                const cycle = (frame * (0.045 + rnd(i, 32) * 0.03) + i * 0.7) % 1;
                const sx = baseX - cycle * (32 + storm * 48);
                const sy = waveY + 25 - Math.sin(cycle * Math.PI) * (34 + storm * 68);
                const r = 2.4 + rnd(i, 33) * (3 + storm * 2.5);
                return (
                  <circle
                    key={i}
                    cx={sx}
                    cy={sy}
                    r={r}
                    fill="#d7e8fa"
                    opacity={Math.sin(cycle * Math.PI) * 0.75}
                  />
                );
              })}
            </g>
          </g>
        )}

        {/* Large dark foreground framing rock silhouettes at bottom-left & bottom-right corners */}
        {/* Soft blurred outer silhouette layer gives subtle optical lens depth-of-field */}
        <g filter="url(#fgBlur)" opacity={0.86}>
          <path
            d={`M-320,1520 L-320,${1040 - 155 * rockHeight} L-170,${980 - 145 * rockHeight} L-55,${1015 - 120 * rockHeight} L48,${1075 - 88 * rockHeight} L152,${1148 - 45 * rockHeight} L218,1520 Z`}
            fill="#02050b"
          />
          <path
            d={`M1040,1520 L1040,${1025 - 165 * rockHeight} L885,${968 - 150 * rockHeight} L762,${1008 - 125 * rockHeight} L658,${1072 - 86 * rockHeight} L556,${1145 - 42 * rockHeight} L495,1520 Z`}
            fill="#02050b"
          />
        </g>

        {/* Crisp inner dark crag facets with faint cold moonlight edge */}
        <path
          d={`M-310,1520 L-310,${1055 - 140 * rockHeight} L-160,${998 - 135 * rockHeight} L-52,${1030 - 110 * rockHeight} L42,${1088 - 78 * rockHeight} L138,${1158 - 35 * rockHeight} L198,1520 Z`}
          fill="#040812"
          stroke="#13233b"
          strokeWidth={3}
        />
        <path
          d={`M1030,1520 L1030,${1040 - 150 * rockHeight} L878,${985 - 140 * rockHeight} L758,${1022 - 115 * rockHeight} L664,${1085 - 76 * rockHeight} L570,${1155 - 32 * rockHeight} L515,1520 Z`}
          fill="#040812"
          stroke="#13233b"
          strokeWidth={3}
        />

        {/* Heavy foreground storm rain streaks (larger & faster than mid rain) */}
        {rainOpacity > 0.01 && (
          <g stroke="#b8cde3" strokeWidth={4.5} strokeLinecap="round" opacity={rainOpacity}>
            {Array.from({length: 22}).map((_, i) => {
              const x = -220 + i * 54;
              const y = -80 + ((i * 113 + frame * 16.5) % 1080);
              return <line key={i} x1={x} y1={y} x2={x - 28} y2={y + 72} />;
            })}
          </g>
        )}
      </ParallaxLayer>

      {/* Foreground drifting fog bands (depth 1.95x) crossing IN FRONT of main subject (occlusion!) */}
      {/* Translucent & positioned mainly across cliff/mid-lower zone so faces & captions stay clear */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#fogSoft)">
            <ellipse
              cx={fogX1}
              cy={fogY}
              rx={330}
              ry={44}
              fill="url(#fogBandGrad)"
              opacity={fogOpacity}
            />
            <ellipse
              cx={fogX1 - 1560}
              cy={fogY}
              rx={330}
              ry={44}
              fill="url(#fogBandGrad)"
              opacity={fogOpacity}
            />
            <ellipse
              cx={fogX2}
              cy={fogY + 115}
              rx={390}
              ry={54}
              fill="url(#fogBandGrad)"
              opacity={fogOpacity * 0.85}
            />
            <ellipse
              cx={fogX2 - 1560}
              cy={fogY + 115}
              rx={390}
              ry={54}
              fill="url(#fogBandGrad)"
              opacity={fogOpacity * 0.85}
            />
            <ellipse
              cx={fogX3}
              cy={fogY - 95}
              rx={270}
              ry={34}
              fill="url(#fogBandGrad)"
              opacity={fogOpacity * 0.62}
            />
          </g>
        </ParallaxLayer>
      )}
    </>
  );
};

const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={34} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={140} fontSize={26} fill="#9fb3c8" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={158} x2={340} y2={158} stroke={RED} strokeWidth={4} />
  </g>
);

const BigText = ({y, text, size = 40, color = '#f5f7fa', opacity = 1}) => (
  <text x={360} y={y} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={size}
    fill={color} stroke="#04060f" strokeWidth={6} opacity={opacity}
    style={{paintOrder: 'stroke'}}>{text}</text>
);

const Lantern = ({x, y, frame, s = 1}) => {
  const flick = 0.85 + 0.15 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={230} fill="url(#lanternPool)" opacity={flick} />
      <circle r={135} fill="#ffb84d" opacity={0.14 * flick} />
      <circle r={62} fill="#ffb84d" opacity={0.24 * flick} />
      <rect x={-13} y={-26} width={26} height={40} rx={5} fill="#1a1206" stroke="#ffb84d" strokeWidth={3} />
      <circle cy={-6} r={9} fill="#ffd98a" opacity={flick} />
      <line x1={0} y1={-26} x2={0} y2={-44} stroke="#ffb84d" strokeWidth={4} />
    </g>
  );
};

// Faceless figure: red = subject, near-black with red rim = witness/keeper
const Figure = ({x, y, s = 1, subject = false, arm = 0, bob = 0, opacity = 1, rot = 0}) => {
  const fill = subject ? RED : '#0a0e16';
  const stroke = subject ? '#ff5a68' : 'rgba(225,29,46,0.58)';
  return (
    <g transform={`translate(${x},${y + bob}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      {subject && <circle cy={-95} r={88} fill={RED} opacity={0.2} />}
      <ellipse cx={0} cy={4} rx={36} ry={9} fill="#02050b" opacity={0.55} />
      <circle cy={-168} r={30} fill={fill} stroke={stroke} strokeWidth={3} />
      <path d="M-34,0 L-26,-118 Q0,-138 26,-118 L34,0 Z" fill={fill} stroke={stroke} strokeWidth={3} />
      <line x1={-24} y1={-108} x2={-58} y2={-108 + arm} stroke={fill} strokeWidth={17} strokeLinecap="round" />
      <line x1={24} y1={-108} x2={58} y2={-108 - arm} stroke={fill} strokeWidth={17} strokeLinecap="round" />
    </g>
  );
};

const Grain = ({frame}) => (
  <g fill="#ffffff">
    {Array.from({length: 70}).map((_, i) => {
      const x = ((i * 173 + frame * 37) % 720);
      const y = ((i * 311 + frame * 53) % 1280);
      return <circle key={i} cx={x} cy={y} r={1.3} opacity={0.05 + ((i * 7) % 5) * 0.02} />;
    })}
    <rect width={720} height={1280} fill="url(#vig)" />
  </g>
);

const Evidence = ({x, y, w, h, title, lines, rot = -2, opacity = 1, stamp}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2 + 8} y={-h / 2 + 12} width={w} height={h} rx={8} fill="#02050c" opacity={0.65} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={CREAM} />
    <rect x={-w / 2} y={-h / 2} width={w} height={54} fill="#1c2433" />
    <text x={0} y={-h / 2 + 37} textAnchor="middle" fontFamily={MONO} fontWeight={700}
      fontSize={26} fill={CREAM} letterSpacing={2}>{title}</text>
    {lines.map((ln, i) => (
      <text key={i} x={-w / 2 + 28} y={-h / 2 + 108 + i * 48} fontFamily={MONO} fontWeight={700}
        fontSize={ln.size || 27} fill={ln.color || '#26303f'}>{ln.text}</text>
    ))}
    {stamp && (
      <g transform={`rotate(-11) translate(0,${h / 2 - 58})`}>
        <rect x={-150} y={-34} width={300} height={62} fill="none" stroke={RED} strokeWidth={6} rx={6} />
        <text y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38}
          fill={RED} letterSpacing={4}>{stamp}</text>
      </g>
    )}
  </g>
);

// Chalkboard slate card for Dec 15 9AM weather notes
const SlateCard = ({x, y, w, h, title, lines, rot = 1.6, opacity = 1}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2 - 2} y={-h / 2 + 4} width={w + 20} height={h + 20} rx={12} fill="#02050c" opacity={0.68} />
    <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={10}
      fill="#3a2a1c" stroke="#5c432d" strokeWidth={4} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill="#141b24" />
    <line x1={-w / 2 + 24} y1={-h / 2 + 58} x2={w / 2 - 24} y2={-h / 2 + 58}
      stroke="#9fb3c8" strokeWidth={2} strokeDasharray="8 6" opacity={0.6} />
    <text x={0} y={-h / 2 + 40} textAnchor="middle" fontFamily={MONO} fontWeight={700}
      fontSize={26} fill={GOLD} letterSpacing={2}>{title}</text>
    {lines.map((ln, i) => (
      <text key={i} x={-w / 2 + 28} y={-h / 2 + 106 + i * 48} fontFamily={MONO} fontWeight={700}
        fontSize={ln.size || 26} fill={ln.color || '#e2e9f2'} opacity={0.92}>{ln.text}</text>
    ))}
  </g>
);

// Lighthouse tower on a rocky cliff island:
// tapered white tower with dark bands, gallery railing, lamp room, cupola, rotating beam when lit
const Lighthouse = ({x = 360, y = 890, s = 1, lit = false, frame = 0, beamOpacity = 1}) => {
  const phase = frame * 0.065;
  const dir = Math.cos(phase);
  const front = Math.max(0, Math.sin(phase));
  const flick = 0.92 + 0.08 * Math.sin(frame * 0.8);
  const bOp = lit ? beamOpacity * flick : 0;
  const towerFill = lit && beamOpacity > 0.2 ? '#dde5f0' : '#96a5b8';

  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Rotating light beam behind/around lamp room */}
      {bOp > 0.01 && (
        <g transform="translate(0,-468)" opacity={bOp}>
          <polygon
            points={`0,0 ${dir * 720},${-130 + Math.sin(phase) * 30} ${dir * 720},${118 + Math.sin(phase) * 30}`}
            fill="#ffd966" opacity={0.28 + 0.12 * Math.abs(dir)} />
          <polygon
            points={`0,0 ${dir * 600},${-56 + Math.sin(phase) * 20} ${dir * 600},${52 + Math.sin(phase) * 20}`}
            fill="#fff5bf" opacity={0.26} />
          <polygon
            points={`0,0 ${-dir * 540},${-96 - Math.sin(phase) * 20} ${-dir * 540},${90 - Math.sin(phase) * 20}`}
            fill="#ffd21f" opacity={0.14} />
          <circle r={175 * (0.7 + 0.45 * front)} fill="url(#beamGlow)" opacity={0.55 + 0.4 * front} />
          <circle r={66 * (0.8 + 0.35 * front)} fill="#ffe680" opacity={0.32 + 0.28 * front} />
        </g>
      )}

      {/* Rocky cliff island (extended base for clean immersion in ocean) */}
      <path d="M-325,65 L-285,18 L-248,-24 L-196,-68 L-142,-104 L-92,-134 L94,-134 L152,-98 L212,-58 L268,-14 L328,65 Z"
        fill="#0d1524" stroke="#2c415e" strokeWidth={4} />
      <path d="M-196,-68 L-120,-104 L-92,-134 L-22,-134 L-55,-65 L-138,-20 Z"
        fill="#16233a" opacity={0.78} />
      <path d="M40,-134 L94,-134 L152,-98 L195,-42 L92,-38 L52,-88 Z"
        fill="#080d17" opacity={0.88} />
      <path d="M-112,-132 L112,-132" stroke="#455d7a" strokeWidth={4} />

      {/* Small keeper's station cottage beside tower */}
      <g transform="translate(76,-132)">
        <rect x={-32} y={-44} width={64} height={44} fill="#182336" stroke="#3c5270" strokeWidth={3} />
        <polygon points="-38,-44 0,-66 38,-44" fill="#101827" stroke="#3c5270" strokeWidth={3} />
        <rect x={-16} y={-32} width={13} height={15} fill={bOp > 0.2 ? '#ffb84d' : '#070b14'}
          stroke="#4d6482" strokeWidth={1.5} />
        <rect x={6} y={-32} width={13} height={15} fill={bOp > 0.2 ? '#ffb84d' : '#070b14'}
          stroke="#4d6482" strokeWidth={1.5} />
      </g>

      {/* Tapered white lighthouse tower */}
      <path d="M-44,-132 L-26,-430 L26,-430 L44,-132 Z" fill={towerFill} stroke="#4d627d" strokeWidth={3} />

      {/* Dark horizontal bands matched to tower taper */}
      <path d="M-39,-208 L-36.3,-256 L36.3,-256 L39,-208 Z" fill="#182233" />
      <path d="M-32.3,-322 L-29.7,-368 L29.7,-368 L32.3,-322 Z" fill="#182233" />
      <rect x={-48} y={-146} width={96} height={16} rx={2} fill="#1c2738" />

      {/* 3D cylindrical shadow on right side of tower */}
      <path d="M8,-430 L26,-430 L44,-132 L14,-132 Z" fill="#070e1c" opacity={0.38} />

      {/* Tower doorway & slit windows */}
      <path d="M-11,-132 L-11,-162 A11,11 0 0 1 11,-162 L11,-132 Z" fill="#0a101c" stroke="#3a4e68" strokeWidth={2} />
      <rect x={-4} y={-292} width={8} height={18} rx={2} fill={bOp > 0.2 ? '#ffcf66' : '#0a101c'} />
      <rect x={-4} y={-398} width={8} height={16} rx={2} fill={bOp > 0.2 ? '#ffcf66' : '#0a101c'} />

      {/* Gallery deck & railing */}
      <path d="M-38,-430 L38,-430 L32,-418 L-32,-418 Z" fill="#1d2a3d" stroke="#536b8a" strokeWidth={2} />
      <rect x={-42} y={-440} width={84} height={10} rx={2} fill="#24344d" stroke="#5e7899" strokeWidth={2} />
      <line x1={-40} y1={-456} x2={40} y2={-456} stroke="#7d96b5" strokeWidth={3} />
      {[-38, -25, -12, 0, 12, 25, 38].map((rx, i) => (
        <line key={i} x1={rx} y1={-440} x2={rx} y2={-456} stroke="#637b99" strokeWidth={2.4} />
      ))}

      {/* Lamp room */}
      <rect x={-24} y={-452} width={48} height={12} fill="#182233" />
      <rect x={-22} y={-490} width={44} height={38}
        fill={bOp > 0.05 ? '#ffe175' : '#0b1322'}
        stroke="#4f6685" strokeWidth={2.5} />
      {bOp > 0.05 && (
        <circle cx={0} cy={-471} r={14} fill="#ffffff" opacity={0.9 * bOp} />
      )}
      {[-11, 0, 11].map((mx, i) => (
        <line key={i} x1={mx} y1={-490} x2={mx} y2={-452} stroke="#1a2436" strokeWidth={2.4} />
      ))}
      <line x1={-22} y1={-471} x2={22} y2={-471} stroke="#1a2436" strokeWidth={2.4} />

      {/* Cupola dome & finial */}
      <path d="M-26,-490 Q0,-518 26,-490 Z" fill="#182233" stroke="#5c7494" strokeWidth={2.5} />
      <circle cx={0} cy={-511} r={4.5} fill="#8aa3c2" />
      <line x1={0} y1={-515} x2={0} y2={-532} stroke="#8aa3c2" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};

// Steamship silhouette (passing steamer / relief tender Hesperus) with water wake
const Steamer = ({x, y, s = 1, flip = false, frame = 0, opacity = 1}) => {
  const bob = Math.sin(frame * 0.08) * 3.5;
  const tilt = Math.sin(frame * 0.06) * 2.1;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s}) rotate(${tilt})`} opacity={opacity}>
      {/* Smoke trail */}
      {[0, 1, 2, 3, 4].map((i) => {
        const dx = -16 - i * 28 - ((frame * 0.95) % 18);
        const dy = -112 - i * 11;
        return <circle key={i} cx={dx} cy={dy} r={11 + i * 5} fill="#4d6078" opacity={0.38 - i * 0.065} />;
      })}
      {/* Smokestack */}
      <rect x={-16} y={-106} width={22} height={64} fill="#182336" stroke="#4f6885" strokeWidth={2.5} />
      <rect x={-16} y={-96} width={22} height={14} fill={RED} opacity={0.82} />
      {/* Masts */}
      <line x1={58} y1={-32} x2={58} y2={-114} stroke="#4b627d" strokeWidth={4} />
      <line x1={-66} y1={-28} x2={-66} y2={-92} stroke="#4b627d" strokeWidth={3.5} />
      <circle cx={58} cy={-112} r={4} fill="#ffd98a" opacity={0.92} />
      {/* Deckhouse */}
      <rect x={-52} y={-48} width={96} height={26} rx={3} fill="#121d2e" stroke="#455c78" strokeWidth={2.5} />
      {[-34, -14, 6, 26].map((px, i) => (
        <circle key={i} cx={px} cy={-35} r={3.4} fill="#ffcf66" opacity={0.88} />
      ))}
      {/* Hull */}
      <path d="M-128,-22 L124,-22 L144,-28 L112,24 L-106,24 Z" fill="#0d1626" stroke="#516c8c" strokeWidth={3.5} />
      <line x1={-118} y1={0} x2={122} y2={0} stroke={RED} strokeWidth={3} opacity={0.72} />
      {/* Foam bow wake */}
      <path d="M-158,24 Q-40,15 134,24" fill="none" stroke="#8fb3d9" strokeWidth={4} strokeLinecap="round" opacity={0.55} />
    </g>
  );
};

// Stopped wall clock for Scene 5
const StoppedClock = ({x, y, r = 56, highlight = 0}) => (
  <g transform={`translate(${x},${y})`}>
    {highlight > 0.05 && (
      <circle r={r + 16} fill="none" stroke={RED} strokeWidth={5} opacity={highlight} />
    )}
    {/* Motionless pendulum */}
    <line x1={0} y1={r - 4} x2={0} y2={r + 54} stroke="#8f7a56" strokeWidth={4} />
    <circle cx={0} cy={r + 58} r={12} fill="#b59862" stroke="#5e4b2c" strokeWidth={3} />
    {/* Clock casing & face */}
    <circle r={r} fill="#2c2116" stroke="#7d6442" strokeWidth={5} />
    <circle r={r - 8} fill={CREAM} />
    {Array.from({length: 12}).map((_, i) => {
      const a = (i * 30 * Math.PI) / 180;
      const x1 = Math.sin(a) * (r - 17);
      const y1 = -Math.cos(a) * (r - 17);
      const x2 = Math.sin(a) * (r - 11);
      const y2 = -Math.cos(a) * (r - 11);
      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1c2433" strokeWidth={i % 3 === 0 ? 3.5 : 2} />;
    })}
    {/* Frozen hands (stopped) */}
    <line x1={0} y1={0} x2={-18} y2={-22} stroke="#141a24" strokeWidth={5} strokeLinecap="round" />
    <line x1={0} y1={0} x2={26} y2={-12} stroke="#141a24" strokeWidth={3.5} strokeLinecap="round" />
    <circle r={5} fill={RED} />
  </g>
);

// 1 HOOK (0-244): dark lighthouse on cliff, storm sea, 3 faceless figures fade out
// Camera: left-to-right pan (-54 -> +54), subtle upward tilt (+16 -> -14), steady dolly push (-0.02 -> +0.09)
const Scene1 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 0, 10, 234, 244);
  const cam = makeCam(frame, 0, 244, -54, 54, 16, -14, -0.02, 0.09);
  const figOp = interpolate(frame, [70, 165], [0.88, 0], clamp);
  const darkText = interpolate(frame, [130, 165], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={132} storm={0.9} />
        <MidHorizonLayer cam={cam} frame={frame} seaY={868} storm={0.95} moonX={585} variant={0} />

        {/* Main layer (1.0x): dark lighthouse on cliff */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Lighthouse x={360} y={890} s={0.94} lit={false} frame={frame} />
        </ParallaxLayer>

        {/* Near-main layer (1.14x): 3 faceless keepers fading away on cliff ledge */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT} opacity={figOp}>
          <Figure x={238} y={874} s={0.56} bob={Math.sin(frame * 0.08) * 3} />
          <Figure x={360} y={864} s={0.61} subject bob={Math.sin(frame * 0.08 + 1.5) * 3} />
          <Figure x={482} y={874} s={0.56} bob={Math.sin(frame * 0.08 + 3) * 3} />
        </ParallaxLayer>

        {/* Foreground layer (1.72x rocks/waves/rain + 1.95x drifting storm fog in front) */}
        <ForegroundLayer
          cam={cam}
          frame={frame}
          waveY={932}
          storm={1}
          fogOpacity={0.23}
          fogY={785}
          rockHeight={1.08}
          rainOpacity={0.52}
        />

        {/* Screen-space editorial HUD (always readable & inside frame) */}
        <DateStamp line1="DEC 1900" line2="SCOTTISH ISLAND" />
        <BigText y={272} text="THREE KEEPERS VANISHED" size={40} />
        <BigText y={332} text="THE TOWER WENT DARK" size={42} color={RED} opacity={0.35 + 0.65 * darkText} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 2 STATION & NAMES (234-828): lit lighthouse, DateStamp, BARELY A YEAR OLD,
// 3 figures DUCAT / MARSHALL / McARTHUR (one red subject), COVERING FOR WILLIAM ROSS — SICK LEAVE
// Camera: wide sweeping right-to-left pan (+46 -> -46), subtle downward shift (-12 -> +14), gentle push (-0.01 -> +0.07)
const Scene2 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 234, 244, 818, 828);
  const cam = makeCam(frame, 234, 828, 46, -46, -12, 14, -0.01, 0.07);

  const yearOld = fadeWin(frame, 385, 408, 495, 515);
  const namesHeader = fadeWin(frame, 505, 525, 678, 695);
  const covering = interpolate(frame, [688, 712], [0, 1], clamp);

  const ducatIn = interpolate(frame, [510, 535], [0, 1], clamp);
  const marshallIn = interpolate(frame, [565, 590], [0, 1], clamp);
  const mcarthurIn = interpolate(frame, [618, 645], [0, 1], clamp);
  const bob = Math.sin(frame * 0.07) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={590} moonY={122} storm={0.2} />
        <MidHorizonLayer cam={cam} frame={frame} seaY={808} storm={0.25} moonX={590} variant={1} />

        {/* Back-main layer (0.85x): lit lighthouse on Eilean Mor slightly behind the keepers */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <Lighthouse x={360} y={812} s={0.78} lit={true} frame={frame} />
        </ParallaxLayer>

        {/* Main foreground ledge (1.08x): rocky coastal platform + three keepers */}
        <ParallaxLayer cam={cam} depth={1.08}>
          {/* Overscanned dark island ledge for the keepers */}
          <path
            d="M-240,948 Q120,916 360,928 Q620,914 960,950 L960,1360 L-240,1360 Z"
            fill="#070d18"
            stroke="#1f3452"
            strokeWidth={3.5}
            opacity={0.94}
          />
          <g opacity={ducatIn}>
            <Figure x={178} y={934} s={0.82} arm={18} bob={bob} />
            <text x={178} y={976} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={24} fill={CREAM} letterSpacing={2}>DUCAT</text>
          </g>
          <g opacity={marshallIn}>
            <Figure x={360} y={934} s={0.82} arm={-14} bob={Math.sin(frame * 0.07 + 1.8) * 3} />
            <text x={360} y={976} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={24} fill={CREAM} letterSpacing={2}>MARSHALL</text>
          </g>
          <g opacity={mcarthurIn}>
            <Figure x={542} y={934} s={0.86} subject arm={-22} bob={Math.sin(frame * 0.07 + 3.4) * 3} />
            <text x={542} y={976} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={24} fill={GOLD} letterSpacing={2}>McARTHUR</text>
          </g>
        </ParallaxLayer>

        {/* Foreground layer (1.72x framing rocks & low wave crests + 1.95x low mist ribbon) */}
        <ForegroundLayer
          cam={cam}
          frame={frame}
          waveY={996}
          storm={0.22}
          fogOpacity={0.18}
          fogY={845}
          rockHeight={0.95}
        />

        <DateStamp line1="DEC 1900" line2="EILEAN MOR, FLANNAN ISLES" />
        <g opacity={yearOld}>
          <BigText y={278} text="BARELY A YEAR OLD" size={44} color={GOLD} />
        </g>
        <g opacity={namesHeader}>
          <BigText y={278} text="THREE KEEPERS ON DUTY" size={38} />
        </g>
        <g opacity={covering}>
          <BigText y={268} text="COVERING FOR WILLIAM ROSS" size={34} />
          <BigText y={322} text="— SICK LEAVE" size={40} color={RED} />
        </g>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 3 LOG & SLATE (818-1303): Evidence KEEPERS LOG DEC 13, slate DEC 15 9AM weather notes,
// lamp trimmed / lens cleaned / ready to light, beam ON then STOPS
// Camera: deliberate left-to-right glide (-56 -> +56), slow upward tilt (+12 -> -18), push (0 -> +0.085)
const Scene3 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 818, 828, 1293, 1303);
  const cam = makeCam(frame, 818, 1303, -56, 56, 12, -18, 0, 0.085);

  const logOp = fadeWin(frame, 826, 848, 948, 972);
  const slateOp = fadeWin(frame, 956, 982, 1138, 1162);
  const readyOp = interpolate(frame, [1152, 1178], [0, 1], clamp);
  const beamOp = interpolate(frame, [1145, 1170], [0, 1], clamp) *
    interpolate(frame, [1252, 1272], [1, 0], clamp);
  const stoppedOp = interpolate(frame, [1256, 1276], [0, 1], clamp);
  const cardFloatY = Math.sin(frame * 0.045) * 4;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={575} moonY={138} storm={0.28} />
        <MidHorizonLayer cam={cam} frame={frame} seaY={872} storm={0.3} moonX={575} variant={-1} />

        {/* Main layer (1.0x): lighthouse with beam igniting then dying */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Lighthouse x={360} y={888} s={0.9} lit={beamOp > 0.01} frame={frame} beamOpacity={beamOp} />
        </ParallaxLayer>

        {/* Foreground layer (1.72x rocks & waves + 1.95x drifting sea fog) */}
        <ForegroundLayer
          cam={cam}
          frame={frame}
          waveY={936}
          storm={0.3}
          fogOpacity={0.21}
          fogY={780}
          rockHeight={1.0}
        />

        {/* Evidence inserts floating gently in screen space (always crisp & centered) */}
        <Evidence x={360 - cam.x * 0.08} y={505 + cardFloatY} w={560} h={345} title="KEEPERS LOG — EILEAN MOR"
          rot={-1.8} opacity={logOp} lines={[
            {text: 'DEC 12 ... HEAVY GALES', size: 26},
            {text: 'DEC 13 ... LAST ENTRY', size: 28, color: RED},
            {text: 'DEC 14 ...', size: 26},
            {text: '(NO FURTHER ENTRIES)', size: 24, color: '#7a7466'},
          ]} />

        <SlateCard x={360 - cam.x * 0.08} y={505 + cardFloatY} w={570} h={345} title="SLATE — DEC 15, 9:00 AM"
          rot={1.5} opacity={slateOp} lines={[
            {text: 'SATURDAY, DEC 15 — 9AM', size: 26, color: CREAM},
            {text: 'WEATHER NOTES CHALKED', size: 26, color: '#9fb3c8'},
            {text: 'MORNING WORK COMPLETED', size: 26, color: CREAM},
            {text: 'READY TO COPY TO LOG', size: 24, color: '#9fb3c8'},
          ]} />

        <DateStamp line1="DEC 13 – 15, 1900" line2="THE LAST RECORDS" />
        <BigText y={268} text="LAMP TRIMMED • LENS CLEANED" size={32} opacity={readyOp} />
        <BigText y={322} text="READY TO LIGHT" size={42} color={GOLD} opacity={readyOp * (1 - stoppedOp)} />
        <BigText y={322} text="NO LIGHT CAME ON" size={42} color={RED} opacity={stoppedOp} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 4 MIDNIGHT STEAMER (1293-1498): steamer passes, lighthouse DARK,
// text MIDNIGHT, DEC 15 / NO LIGHT AT ALL + simulation image inset 1330-1470 with slow zoom
// Camera: tracking pan left-to-right (-50 -> +54) following steamer + gentle zoom (0 -> +0.07)
const Scene4 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1293, 1303, 1488, 1498);
  const cam = makeCam(frame, 1293, 1498, -50, 54, 8, -6, 0, 0.07);

  const shipX = interpolate(frame, [1293, 1498], [-115, 835], clamp);
  const simOp = fadeWin(frame, 1330, 1350, 1450, 1470);
  const zoom = 1.04 + interpolate(frame, [1330, 1470], [0, 0.09], clamp);
  const simPanX = interpolate(frame, [1330, 1470], [-7, 7], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={126} storm={0.35} />
        <MidHorizonLayer cam={cam} frame={frame} seaY={868} storm={0.35} moonX={585} variant={2} />

        {/* Back-main layer (0.9x): dark lighthouse on distant right cliff */}
        <ParallaxLayer cam={cam} depth={0.9}>
          <Lighthouse x={520} y={864} s={0.76} lit={false} frame={frame} />
        </ParallaxLayer>

        {/* Near-main layer (1.15x): passing midnight steamer crossing closer than the island */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <Steamer x={shipX} y={894} s={0.8} frame={frame} />
        </ParallaxLayer>

        {/* Foreground layer (1.72x framing rocks & waves + 1.95x drifting midnight fog) */}
        <ForegroundLayer
          cam={cam}
          frame={frame}
          waveY={936}
          storm={0.35}
          fogOpacity={0.22}
          fogY={825}
          rockHeight={1.0}
        />

        <DateStamp line1="DEC 15, 1900" line2="MIDNIGHT" />
        <BigText y={268} text="MIDNIGHT, DEC 15" size={42} />
        <BigText y={328} text="NO LIGHT AT ALL" size={46} color={RED} />
        <Grain frame={frame} />
      </svg>
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 390, opacity: simOp}}>
        <div style={{
          width: 624, height: 352, overflow: 'hidden', borderRadius: 14,
          border: '5px solid #f3ead8', boxShadow: '0 14px 38px rgba(0,0,0,0.78)',
        }}>
          <Img src={staticFile('lighthouse-sim.jpg')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `translateX(${simPanX}px) scale(${zoom})`,
            }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 5 HESPERUS DEC 26 (1488-1939): relief ship arrives, Joseph Moore with lantern enters empty station:
// empty beds, dead fire, stopped clock, TWO SETS OF OUTDOOR CLOTHING MISSING
// Camera: Part A approach pan (-44 -> +38, zoom 0 -> +0.07) | Part B slow investigative pan (-34 -> +36, zoom 0 -> +0.065)
const Scene5 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1488, 1498, 1929, 1939);
  const interior = interpolate(frame, [1600, 1626], [0, 1], clamp);

  const camA = makeCam(frame, 1488, 1626, -44, 38, 8, -4, 0, 0.07);
  const camB = makeCam(frame, 1600, 1939, -34, 36, 8, -6, 0, 0.065);
  const activeCam = {
    x: camA.x * (1 - interior) + camB.x * interior,
    y: camA.y * (1 - interior) + camB.y * interior,
    zoom: camA.zoom * (1 - interior) + camB.zoom * interior,
  };

  const shipX = interpolate(frame, [1488, 1620], [105, 300], clamp);
  const emptyHeader = fadeWin(frame, 1612, 1632, 1696, 1714);
  const cluesHeader = fadeWin(frame, 1705, 1724, 1826, 1844);
  const clothesOp = interpolate(frame, [1836, 1858], [0, 1], clamp);
  const bedHl = fadeWin(frame, 1700, 1716, 1742, 1760);
  const fireHl = fadeWin(frame, 1738, 1756, 1788, 1806);
  const clockHl = fadeWin(frame, 1788, 1806, 1840, 1860);
  const mooreX = interpolate(frame, [1605, 1690], [142, 222], clamp);
  const bob = Math.sin(frame * 0.08) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        {/* Layer 1 (FAR, 0.15x) & Layer 2 (MID, 0.45x): active in BOTH exterior & visible outside/around station */}
        <FarSkyLayer cam={activeCam} frame={frame} moonX={595} moonY={125} storm={0.22} />
        <MidHorizonLayer cam={activeCam} frame={frame} seaY={866} storm={0.25} moonX={595} variant={-2} />

        {/* Part A: Hesperus arrives at dark island (layered 2.5D exterior) */}
        <g opacity={1 - interior}>
          <ParallaxLayer cam={camA} depth={0.9}>
            <Lighthouse x={525} y={856} s={0.78} lit={false} frame={frame} />
          </ParallaxLayer>
          <ParallaxLayer cam={camA} depth={DEPTH.MAIN_FRONT}>
            <Steamer x={shipX} y={894} s={0.92} frame={frame} />
          </ParallaxLayer>
          <ForegroundLayer
            cam={camA}
            frame={frame}
            waveY={936}
            storm={0.22}
            fogOpacity={0.2}
            fogY={815}
            rockHeight={0.98}
          />
          <BigText y={268} text="RELIEF SHIP HESPERUS" size={40} />
          <BigText y={322} text="ARRIVED DECEMBER 26" size={36} color={GOLD} />
        </g>

        {/* Part B: Joseph Moore with lantern inside empty station (multi-plane 2.5D interior!) */}
        <g opacity={interior}>
          {/* Interior Plane 1 (back wall & stopped clock, 0.82x) with window cutout showing sea/moon parallax */}
          <ParallaxLayer cam={camB} depth={0.82}>
            {/* Stone back wall with recessed window opening on upper-left */}
            <rect x={44} y={326} width={632} height={584} rx={10} fill="#0d1522" stroke="#364c69" strokeWidth={5} />
            {/* Subtle stone courses */}
            {[405, 485, 565, 645, 725].map((wy, idx) => (
              <line key={idx} x1={48} y1={wy} x2={672} y2={wy} stroke="#172438" strokeWidth={2} opacity={0.65} />
            ))}
            {/* Station window revealing moonlit night sky & distant sea silhouette */}
            <g transform="translate(152,398)">
              <rect x={-48} y={-44} width={96} height={88} rx={4} fill="#081326" stroke="#4c6482" strokeWidth={4} />
              <circle cx={18 - camB.x * 0.25} cy={-18} r={9} fill="#dce6f5" opacity={0.72} />
              <path d={`M-46,24 L-12,12 L18,20 L46,10 L46,42 L-46,42 Z`} fill="#0f213b" />
              <line x1={0} y1={-44} x2={0} y2={44} stroke="#3c526e" strokeWidth={3} />
              <line x1={-48} y1={0} x2={48} y2={0} stroke="#3c526e" strokeWidth={3} />
            </g>
            {/* Stopped wall clock (center-top back wall) */}
            <StoppedClock x={360} y={428} r={54} highlight={clockHl} />
          </ParallaxLayer>

          {/* Interior Plane 2 (main room furniture & clues, 1.0x) */}
          <ParallaxLayer cam={camB} depth={DEPTH.MAIN}>
            {/* Perspective wooden floor */}
            <path d="M44,782 L676,782 L716,918 L4,918 Z" fill="#131e30" stroke="#2c405c" strokeWidth={3} />
            {[-210, -105, 0, 105, 210].map((fx, i) => (
              <line key={i} x1={360 + fx * 0.85} y1={784} x2={360 + fx * 1.15} y2={914} stroke="#1d2c45" strokeWidth={2.5} />
            ))}

            {/* Empty beds (left-back) */}
            <g transform="translate(76,576)">
              {bedHl > 0.05 && (
                <rect x={-10} y={-16} width={202} height={134} rx={10} fill="none" stroke={GOLD} strokeWidth={4} opacity={bedHl} />
              )}
              <rect x={0} y={14} width={182} height={86} rx={4} fill="#1f2d42" stroke="#47607d" strokeWidth={3} />
              <rect x={8} y={24} width={166} height={36} rx={4} fill="#2c3e59" />
              <rect x={12} y={8} width={56} height={24} rx={8} fill={CREAM} opacity={0.82} />
              <rect x={0} y={0} width={14} height={112} fill="#3c4f69" />
              <rect x={168} y={28} width={14} height={84} fill="#3c4f69" />
              <text x={91} y={86} textAnchor="middle" fontFamily={MONO} fontWeight={700}
                fontSize={18} fill="#9fb3c8">EMPTY BEDS</text>
            </g>

            {/* Dead fire / cold hearth (center-bottom) */}
            <g transform="translate(360,720)">
              {fireHl > 0.05 && (
                <rect x={-96} y={-92} width={192} height={154} rx={10} fill="none" stroke={GOLD} strokeWidth={4} opacity={fireHl} />
              )}
              <rect x={-82} y={-78} width={164} height={134} fill="#1a2434" stroke="#455b78" strokeWidth={4} />
              <rect x={-94} y={-88} width={188} height={16} rx={3} fill="#2a3a52" />
              <path d="M-54,56 L-54,-22 A54,48 0 0 1 54,-22 L54,56 Z" fill="#070b14" />
              <ellipse cx={0} cy={46} rx={44} ry={12} fill="#3a4554" />
              <line x1={-32} y1={46} x2={28} y2={26} stroke="#242b36" strokeWidth={11} strokeLinecap="round" />
              <line x1={-24} y1={28} x2={34} y2={48} stroke="#1c222b" strokeWidth={11} strokeLinecap="round" />
              <text x={0} y={-50} textAnchor="middle" fontFamily={MONO} fontWeight={700}
                fontSize={17} fill="#9fb3c8">DEAD FIRE</text>
            </g>

            {/* Coat rack (right wall): 1 coat left, 2 hooks empty */}
            <g transform="translate(546,512)">
              <rect x={-82} y={-10} width={164} height={16} rx={3} fill="#3b2b1d" stroke="#664b32" strokeWidth={2.5} />
              <circle cx={-50} cy={12} r={5} fill="#8a7456" />
              <path d="M-66,22 L-34,22 L-24,132 L-76,132 Z" fill="#2c3a4d" stroke="#536a87" strokeWidth={2.5} />
              <circle cx={6} cy={12} r={5} fill="#8a7456" />
              <circle cx={56} cy={12} r={5} fill="#8a7456" />
              <path d="M-6,26 L18,26 L22,126 L-10,126 Z" fill="none" stroke="#5c6e85" strokeWidth={2.5} strokeDasharray="8 6" opacity={0.65} />
              <path d="M44,26 L68,26 L72,126 L40,126 Z" fill="none" stroke="#5c6e85" strokeWidth={2.5} strokeDasharray="8 6" opacity={0.65} />
              <ellipse cx={31} cy={76} rx={58} ry={68} fill="none" stroke={RED} strokeWidth={6} opacity={clothesOp} />
            </g>
          </ParallaxLayer>

          {/* Interior Plane 3 (Joseph Moore & flickering lantern closer to camera, 1.16x) */}
          <ParallaxLayer cam={camB} depth={1.16}>
            <Figure x={mooreX} y={880} s={0.94} arm={-34} bob={bob} />
            <Lantern x={mooreX + 66} y={764 + bob} frame={frame} s={1.15} />
            <text x={mooreX} y={904} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={20} fill={GOLD} letterSpacing={1}>J. MOORE</text>
          </ParallaxLayer>

          {/* Interior Plane 4 (Foreground depth framing rocks/doorway shadows 1.72x + creeping mist/dust 1.95x) */}
          <ForegroundLayer
            cam={camB}
            frame={frame}
            waveY={995}
            storm={0.18}
            fogOpacity={0.14}
            fogY={840}
            rockHeight={0.85}
            showWaves={true}
          />
          <ParallaxLayer cam={camB} depth={DEPTH.FG_FOG}>
            {/* Floating lantern dust motes in foreground */}
            {Array.from({length: 14}).map((_, i) => {
              const mx = 70 + ((rnd(i, 41) * 580 + frame * (0.35 + rnd(i, 42) * 0.45)) % 580);
              const my = 380 + rnd(i, 43) * 460 + Math.sin(frame * 0.05 + i) * 14;
              return (
                <circle
                  key={i}
                  cx={mx}
                  cy={my}
                  r={1.8 + rnd(i, 44) * 2.2}
                  fill="#ffe19e"
                  opacity={0.18 + 0.16 * Math.sin(frame * 0.07 + i * 2)}
                />
              );
            })}
          </ParallaxLayer>

          {/* Status text above room (y=235..292, clear of DateStamp & room) */}
          <g opacity={emptyHeader}>
            <BigText y={238} text="JOSEPH MOORE FOUND" size={34} />
            <BigText y={288} text="THE STATION EMPTY" size={42} color={RED} />
          </g>
          <g opacity={cluesHeader}>
            <BigText y={238} text="EMPTY BEDS • DEAD FIRE" size={34} />
            <BigText y={288} text="THE CLOCKS HAD STOPPED" size={38} color={GOLD} />
          </g>
          <g opacity={clothesOp}>
            <BigText y={238} text="TWO SETS OF OUTDOOR" size={36} />
            <BigText y={288} text="CLOTHING MISSING" size={42} color={RED} />
          </g>
        </g>

        <DateStamp line1="DEC 26, 1900" line2="RELIEF TENDER HESPERUS" />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 6 MUIRHEAD CONCLUSION (1929-2196): west landing cliff, huge wave crashing over landing/crane,
// three figures swept silhouette, text SWEPT AWAY BY A HUGE WAVE?
// Camera: surging right-to-left pan (+56 -> -54), slight downward plunge (-10 -> +12), dramatic push (-0.01 -> +0.10)
const Scene6 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1929, 1939, 2186, 2196);
  const baseCam = makeCam(frame, 1929, 2196, 56, -54, -10, 12, -0.01, 0.1);
  // Subtle smooth ocean-impact swell tremor at peak crash (deterministic, no jitter)
  const impactEnv = fadeWin(frame, 2030, 2060, 2105, 2145);
  const cam = {
    x: baseCam.x + Math.sin(frame * 0.55) * 3.5 * impactEnv,
    y: baseCam.y + Math.cos(frame * 0.48) * 3.0 * impactEnv,
    zoom: baseCam.zoom,
  };

  const surge = interpolate(frame, [1960, 2120], [0, 1], clamp);
  const waveX = interpolate(frame, [1945, 2140], [335, -55], clamp);
  const waveH = interpolate(frame, [1945, 2100], [0.55, 1.18], clamp);
  const sweep = interpolate(frame, [2015, 2150], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={590} moonY={134} storm={1} />
        <MidHorizonLayer cam={cam} frame={frame} seaY={870} storm={1} moonX={590} variant={3} />

        {/* Main layer (1.0x): West Landing cliff, derrick crane, supply crate, 3 swept figures */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Steep West Landing rocky cliff on left (overscanned past left edge) */}
          <path d="M-240,455 L120,490 L195,620 L345,745 L370,795 L340,980 L-240,980 Z"
            fill="#0d1524" stroke="#314766" strokeWidth={4} />
          <path d="M-240,535 L100,565 L175,675 L285,755 L230,960 L-240,960 Z"
            fill="#152238" opacity={0.78} />

          {/* West Landing crane / derrick & supply gear crate */}
          <g transform="translate(225,745)">
            <rect x={-16} y={-140} width={16} height={140} fill="#25344a" stroke="#536b8a" strokeWidth={3} />
            <line x1={-6} y1={-132} x2={120} y2={-198} stroke="#4e6685" strokeWidth={11} strokeLinecap="round" />
            <line x1={-8} y1={-138} x2={-58} y2={0} stroke="#364a66" strokeWidth={8} />
            <line x1={116} y1={-194} x2={116} y2={-58} stroke="#9fb3c8" strokeWidth={3} strokeDasharray="6 4" />
            <rect x={36} y={-44} width={66} height={44} fill="#3a2a1b" stroke="#75593b" strokeWidth={3} />
            <line x1={36} y1={-44} x2={102} y2={0} stroke="#5c442d" strokeWidth={3} />
            <line x1={102} y1={-44} x2={36} y2={0} stroke="#5c442d" strokeWidth={3} />
          </g>

          {/* Three figures swept by the wave */}
          <Figure
            x={255 + sweep * 135}
            y={742 - sweep * 85 + Math.sin(frame * 0.16) * 8}
            s={0.62}
            rot={sweep * 38}
            arm={36}
            opacity={1 - sweep * 0.25}
          />
          <Figure
            x={318 + sweep * 155}
            y={754 - sweep * 115 + Math.sin(frame * 0.16 + 1.4) * 8}
            s={0.66}
            subject
            rot={sweep * -32}
            arm={-40}
            opacity={1 - sweep * 0.2}
          />
          <Figure
            x={376 + sweep * 145}
            y={768 - sweep * 68 + Math.sin(frame * 0.16 + 2.8) * 8}
            s={0.6}
            rot={sweep * 46}
            arm={30}
            opacity={1 - sweep * 0.3}
          />
        </ParallaxLayer>

        {/* Near-main crashing wave layer (1.22x): towers forward over the landing & figures */}
        <ParallaxLayer cam={cam} depth={1.22}>
          <g transform={`translate(${waveX},912) scale(1,${waveH})`}>
            <path
              d="M960,80 L960,-280 C700,-395 455,-415 330,-300 C255,-230 275,-135 375,-165 C315,-225 365,-295 465,-260 C340,-185 240,-105 160,-55 L110,80 Z"
              fill="#143252" stroke="#6aa0cc" strokeWidth={6} opacity={0.92} />
            <path
              d="M940,60 L940,-185 C670,-285 450,-280 320,-175 C235,-108 180,-45 120,60 Z"
              fill="#0b1f36" opacity={0.86} />
            <path
              d="M325,-302 C265,-245 270,-165 352,-164 C308,-208 325,-268 415,-274 C495,-280 610,-322 760,-280"
              fill="none" stroke="#dce9f7" strokeWidth={10} strokeLinecap="round" opacity={0.9} />
            {Array.from({length: 16}).map((_, i) => {
              const sx = 230 + (i * 39) % 260 - surge * 70;
              const sy = -350 + (i * 53) % 175 - Math.sin(frame * 0.2 + i) * 14;
              return <circle key={i} cx={sx} cy={sy} r={3 + (i % 4) * 2.2} fill="#e6f0fa" opacity={0.78} />;
            })}
          </g>
        </ParallaxLayer>

        {/* Foreground layer (1.72x heavy rocks, crashing waves, storm rain + 1.95x tearing storm mist) */}
        <ForegroundLayer
          cam={cam}
          frame={frame}
          waveY={932}
          storm={1}
          fogOpacity={0.26}
          fogY={805}
          rockHeight={1.12}
          rainOpacity={0.62}
        />

        <DateStamp line1="THE INQUIRY" line2="WEST LANDING, EILEAN MOR" />
        <text x={360} y={232} textAnchor="middle" fontFamily={MONO} fontWeight={700}
          fontSize={26} fill={CREAM} letterSpacing={2}>MUIRHEAD&apos;S CONCLUSION</text>
        <BigText y={292} text="SWEPT AWAY BY" size={44} />
        <BigText y={354} text="A HUGE WAVE?" size={52} color={GOLD} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 7 CLOSING (2186-2500): dark lighthouse, NO BODIES WERE EVER FOUND,
// then big yellow title THE LIGHTHOUSE (fontSize 72, nowrap) + FLANNAN ISLES — 1900
// Camera: haunting slow pull-back dolly-out (+0.09 -> -0.02) + gentle lateral drift (-48 -> +48)
const Scene7 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2186, 2196], [0, 1], clamp);
  const cam = makeCam(frame, 2186, 2500, -48, 48, 12, -12, 0.09, -0.02);

  const bodiesOut = interpolate(frame, [2350, 2372], [1, 0], clamp);
  const titleIn = interpolate(frame, [2372, 2394], [0, 1], clamp);
  const titleScale = interpolate(frame, [2372, 2398], [1.35, 1], clamp);
  const subIn = interpolate(frame, [2394, 2412], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} moonX={592} moonY={122} storm={0.2} />
        <MidHorizonLayer cam={cam} frame={frame} seaY={872} storm={0.25} moonX={592} variant={1} />

        {/* Main layer (1.0x): dark silent lighthouse */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Lighthouse x={360} y={890} s={0.92} lit={false} frame={frame} />
        </ParallaxLayer>

        {/* Foreground layer (1.72x framing rocks & waves + 1.95x drifting closing mist) */}
        <ForegroundLayer
          cam={cam}
          frame={frame}
          waveY={936}
          storm={0.26}
          fogOpacity={0.22}
          fogY={795}
          rockHeight={1.05}
        />

        <g opacity={bodiesOut}>
          <BigText y={306} text="NO BODIES WERE" size={44} />
          <BigText y={372} text="EVER FOUND." size={54} color={RED} />
        </g>
        <Grain frame={frame} />
      </svg>
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 215}}>
        <div style={{
          opacity: titleIn,
          transform: `scale(${titleScale})`,
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontWeight: 900,
          fontSize: 72,
          letterSpacing: 1,
          color: GOLD,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          textShadow: '0 0 34px rgba(255,210,31,0.5), 0 6px 0 rgba(0,0,0,0.85)',
        }}>THE LIGHTHOUSE</div>
        <div style={{
          opacity: subIn,
          marginTop: 16,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 32,
          letterSpacing: 3,
          color: '#f5f7fa',
          textShadow: '0 3px 0 rgba(0,0,0,0.9)',
        }}>FLANNAN ISLES — 1900</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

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
      <div style={{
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
      }}>
        {WORDS.slice(a, b).map(([w, s], i) => (
          <span key={i} style={{
            color: t >= s - 0.03 ? GOLD : '#f4f6f9',
            textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 -2px 0 #000',
            marginRight: 12,
          }}>{w}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const ZelvaLighthouse = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-lighthouse.mp3')} />
      {frame < 249 && <Scene1 />}
      {frame >= 234 && frame < 833 && <Scene2 />}
      {frame >= 818 && frame < 1308 && <Scene3 />}
      {frame >= 1293 && frame < 1503 && <Scene4 />}
      {frame >= 1488 && frame < 1944 && <Scene5 />}
      {frame >= 1929 && frame < 2201 && <Scene6 />}
      {frame >= 2186 && <Scene7 />}
      <Captions />
    </AbsoluteFill>
  );
};
