import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_wow';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep19 THE SIGNAL — The Wow! Signal, Ohio 1977 (86.5s, 2595 frames @30fps)
// Night File 2.5D parallax edition: dark navy night, single warm light source, red = subject accent,
// cream typewriter text, gold caption highlight, faceless figures only, multi-depth parallax.
// Recurring motif: a single thin red radio-wave ring descending from the stars, pulsing once per beat then fading.
// Beats: 1 hook 0-440 | 2 Big Ear 1977 430-816 | 3 the printout 806-1587 |
// 4 two horns / vanished 1577-1986 | 5 theories 1976-2337 | 6 closing + title 2327-2595

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const MONO = 'Courier New, monospace';

// Explicit depth parallax factors (camera pan & dolly scale multiply by depth)
const DEPTH = {
  FAR: 0.15,        // Milky Way, stars, moon, distant clouds
  MID: 0.45,        // Ohio farmland treeline, distant barn/silo, horizon hills
  MAIN_BACK: 0.85,  // background reflector / interior office back wall
  MAIN: 1.0,        // primary Big Ear reflectors, desk, diagrams, dishes
  MAIN_FRONT: 1.15, // near-subject plane (signal rings, faceless astronomer, foreground dish)
  FG: 1.72,         // large dark blurred framing silhouettes (grass, fence posts, foreground edges)
  FG_FOG: 1.95,     // drifting foreground fog bands & dust/star motes crossing in front of subject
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
      <stop offset="0%" stopColor="#02040b" />
      <stop offset="48%" stopColor="#081225" />
      <stop offset="100%" stopColor="#132540" />
    </linearGradient>
    <linearGradient id="milkyBand" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#9ec2ec" stopOpacity="0" />
      <stop offset="32%" stopColor="#b8cde8" stopOpacity="0.22" />
      <stop offset="55%" stopColor="#ebd3b0" stopOpacity="0.28" />
      <stop offset="78%" stopColor="#97b7de" stopOpacity="0.16" />
      <stop offset="100%" stopColor="#5b7ea8" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="milkyCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#f5dec0" stopOpacity="0.32" />
      <stop offset="45%" stopColor="#9db8db" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#263f66" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="fieldMidGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0b172a" />
      <stop offset="48%" stopColor="#060e1b" />
      <stop offset="100%" stopColor="#03060d" />
    </linearGradient>
    <linearGradient id="fieldFgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#06101f" stopOpacity="0.95" />
      <stop offset="100%" stopColor="#02040a" stopOpacity="0.99" />
    </linearGradient>
    <linearGradient id="horizonHaze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#26436b" stopOpacity="0" />
      <stop offset="55%" stopColor="#2d4f7d" stopOpacity="0.25" />
      <stop offset="100%" stopColor="#0a1629" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="fogBandGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#8ca9c9" stopOpacity="0" />
      <stop offset="28%" stopColor="#a7c2de" stopOpacity="0.82" />
      <stop offset="72%" stopColor="#94b2d1" stopOpacity="0.74" />
      <stop offset="100%" stopColor="#8ca9c9" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="vig" cx="50%" cy="46%" r="76%">
      <stop offset="56%" stopColor="#000" stopOpacity="0" />
      <stop offset="100%" stopColor="#000" stopOpacity="0.66" />
    </radialGradient>
    <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8f1ff" stopOpacity="0.38" />
      <stop offset="40%" stopColor="#8fb2db" stopOpacity="0.12" />
      <stop offset="100%" stopColor="#5d82b0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="warmPool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd478" stopOpacity="0.52" />
      <stop offset="42%" stopColor="#ffaa3d" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lampCone" cx="50%" cy="30%" r="70%">
      <stop offset="0%" stopColor="#ffdf8e" stopOpacity="0.44" />
      <stop offset="48%" stopColor="#ffb347" stopOpacity="0.16" />
      <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="redGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ff3b4d" stopOpacity="0.45" />
      <stop offset="48%" stopColor="#e11d2e" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
    </radialGradient>
    <filter id="fgBlur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.8" />
    </filter>
    <filter id="fogSoft" x="-20%" y="-45%" width="140%" height="190%">
      <feGaussianBlur stdDeviation="9" />
    </filter>
    <filter id="milkyBlur" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="18" />
    </filter>
  </defs>
);

// LAYER 1 (FAR, 0.15x): Overscanned night sky, vast Milky Way, deterministic starfield,
// Sagittarius constellation marker, optional pale moon, drifting distant clouds.
const FarSkyLayer = ({
  cam,
  frame,
  milkyOpacity = 0.85,
  showMoon = true,
  moonX = 128,
  moonY = 148,
  showSagittarius = false,
  sagPulse = 0,
  cloudOpacity = 0.45,
}) => {
  const cloudDrift1 = ((frame * 0.24) % 1420) - 280;
  const cloudDrift2 = ((frame * 0.16 + 680) % 1420) - 280;
  const cloudDrift3 = ((frame * 0.31 + 360) % 1420) - 280;

  // Sagittarius "Teapot" simplified coordinates in upper-right sky
  const sagStars = [
    [458, 224], [492, 186], [534, 214], [520, 266],
    [468, 272], [430, 250], [568, 240], [554, 286],
  ];

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      {/* Overscanned sky canvas (-300..1020 x -240..1520) */}
      <rect x={-300} y={-240} width={1320} height={1760} fill="url(#nfsky)" />

      {/* Diagonal Milky Way galactic band */}
      {milkyOpacity > 0.01 && (
        <g opacity={milkyOpacity}>
          <g transform="translate(455,340) rotate(-32)" filter="url(#milkyBlur)">
            <ellipse cx={0} cy={0} rx={175} ry={660} fill="url(#milkyBand)" />
            <ellipse cx={16} cy={-40} rx={105} ry={440} fill="url(#milkyCore)" opacity={0.9} />
            <ellipse cx={-28} cy={110} rx={78} ry={340} fill="#7da4d4" opacity={0.12} />
            <ellipse cx={26} cy={-180} rx={65} ry={290} fill="#f2d6b3" opacity={0.14} />
          </g>
          {/* Fine Milky Way dust-star cluster */}
          {Array.from({length: 72}).map((_, i) => {
            const u = (rnd(i, 71) - 0.5) * 980;
            const v = (rnd(i, 72) - 0.5) * 195;
            const ang = -32 * Math.PI / 180;
            const mx = 455 + v * Math.cos(ang) - u * Math.sin(ang);
            const my = 340 + v * Math.sin(ang) + u * Math.cos(ang);
            const r = 0.55 + rnd(i, 73) * 1.15;
            const warm = i % 5 === 0 ? '#ffe7c2' : '#d5e6ff';
            return (
              <circle
                key={i}
                cx={mx}
                cy={my}
                r={r}
                fill={warm}
                opacity={0.16 + rnd(i, 74) * 0.45}
              />
            );
          })}
        </g>
      )}

      {/* Overscanned deterministic starfield */}
      <g>
        {Array.from({length: 120}).map((_, i) => {
          const sx = -240 + rnd(i, 11) * 1200;
          const sy = -160 + rnd(i, 12) * 960;
          const r = 0.65 + rnd(i, 13) * 1.45;
          const tw = 0.7 + 0.3 * Math.sin(frame * (0.04 + rnd(i, 14) * 0.05) + i * 2.1);
          const col = i % 9 === 0 ? '#ffe8c4' : '#cfe4ff';
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={r}
              fill={col}
              opacity={(0.24 + rnd(i, 15) * 0.62) * tw}
            />
          );
        })}
      </g>

      {/* Sagittarius constellation reticle & faint asterism */}
      {showSagittarius && (
        <g opacity={0.82}>
          <polyline
            points="430,250 458,224 492,186 534,214 520,266 468,272 458,224"
            fill="none"
            stroke="#8cb4e0"
            strokeWidth={1.3}
            strokeDasharray="4 4"
            opacity={0.55}
          />
          <polyline
            points="534,214 568,240 554,286 520,266"
            fill="none"
            stroke="#8cb4e0"
            strokeWidth={1.3}
            strokeDasharray="4 4"
            opacity={0.55}
          />
          {sagStars.map(([x, y], idx) => (
            <circle key={idx} cx={x} cy={y} r={idx === 2 ? 3.2 : 2.1} fill={CREAM} opacity={0.9} />
          ))}
          {/* Subtle red origin pulse near Chi Sagittarii */}
          <g transform="translate(508,238)">
            <circle r={24 + sagPulse * 14} fill="url(#redGlow)" opacity={0.45 + sagPulse * 0.45} />
            <circle r={15} fill="none" stroke={RED} strokeWidth={1.4} opacity={0.55 + sagPulse * 0.35} />
            <line x1={-22} y1={0} x2={-11} y2={0} stroke={RED} strokeWidth={1.4} opacity={0.75} />
            <line x1={11} y1={0} x2={22} y2={0} stroke={RED} strokeWidth={1.4} opacity={0.75} />
            <line x1={0} y1={-22} x2={0} y2={-11} stroke={RED} strokeWidth={1.4} opacity={0.75} />
            <line x1={0} y1={11} x2={0} y2={22} stroke={RED} strokeWidth={1.4} opacity={0.75} />
            <text x={28} y={5} fontFamily={MONO} fontSize={14} fontWeight={700} fill="#a8c3e0" letterSpacing={2}>
              SAGITTARIUS
            </text>
          </g>
        </g>
      )}

      {/* Pale distant moon & halo */}
      {showMoon && (
        <g transform={`translate(${moonX},${moonY})`}>
          <circle r={112} fill="url(#moonHalo)" />
          <circle r={22} fill="#dde8f7" opacity={0.78} />
          <circle cx={-6} cy={-4} r={5} fill="#b2c5de" opacity={0.32} />
          <circle cx={6} cy={5} r={4} fill="#b2c5de" opacity={0.26} />
        </g>
      )}

      {/* Distant slow-drifting night cloud bands */}
      <g opacity={cloudOpacity}>
        {[
          {x: cloudDrift1, y: 215, s: 1.05},
          {x: cloudDrift1 - 1420, y: 215, s: 1.05},
          {x: cloudDrift2, y: 345, s: 0.92},
          {x: cloudDrift2 - 1420, y: 345, s: 0.92},
          {x: cloudDrift3, y: 510, s: 1.18},
          {x: cloudDrift3 - 1420, y: 510, s: 1.18},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-210,16 Q-148,-24 -74,-10 Q-8,-40 72,-16 Q142,-30 212,8 Q236,24 202,32 L-212,32 Q-242,24 -210,16 Z"
              fill="#152640"
            />
            <path
              d="M-182,11 Q-128,-18 -68,-7 Q-6,-32 68,-12 Q130,-22 186,6"
              fill="none"
              stroke="#2d486e"
              strokeWidth={2}
              opacity={0.42}
            />
          </g>
        ))}
      </g>

      {/* Subtle distant horizon atmospheric mist */}
      <rect x={-300} y={660} width={1320} height={260} fill="url(#horizonHaze)" />
    </ParallaxLayer>
  );
};

// LAYER 2 (MID, 0.45x): Dark Ohio farmland horizon, rolling hills, distant barn & grain silo,
// treeline silhouettes, and faint horizon glow.
const MidFarmlandLayer = ({cam, horizonY = 860, variant = 0, showDistantDishes = false}) => {
  const shift = variant * 48;
  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      <g transform={`translate(${shift},0)`}>
        {/* Far gentle Ohio hills */}
        <path
          d={`M-340,${horizonY + 12} Q-140,${horizonY - 28} 80,${horizonY - 10} T520,${horizonY - 24} T980,${horizonY - 12} L1080,${horizonY + 12} Z`}
          fill="#0c192e"
          opacity={0.84}
        />

        {/* Distant Ohio barn & silo silhouette on far left */}
        <g transform={`translate(${-45 - variant * 18},${horizonY - 4})`} fill="#091324" stroke="#1e3454" strokeWidth={1.6}>
          <rect x={-42} y={-32} width={18} height={34} />
          <path d="M-42,-32 Q-33,-44 -24,-32 Z" />
          <path d="M-20,2 L-20,-24 L-4,-38 L14,-38 L30,-24 L30,2 Z" />
        </g>

        {/* Distant dark mid-horizon tree clusters */}
        {Array.from({length: 26}).map((_, i) => {
          const tx = -300 + i * 54 + (rnd(i, 21) - 0.5) * 18;
          const th = 22 + rnd(i, 22) * 34;
          const tw = 24 + rnd(i, 23) * 26;
          return (
            <path
              key={i}
              d={`M${tx - tw},${horizonY + 10} Q${tx - tw * 0.5},${horizonY - th} ${tx},${horizonY - th * 0.88} Q${tx + tw * 0.6},${horizonY - th * 1.05} ${tx + tw},${horizonY + 10} Z`}
              fill="#091426"
              opacity={0.92}
            />
          );
        })}

        {/* Distant utility poles along country road */}
        {[-120, 140, 680, 860].map((px, i) => (
          <g key={i} stroke="#1a2d4a" strokeWidth={2.2} opacity={0.72}>
            <line x1={px} y1={horizonY + 8} x2={px} y2={horizonY - 52} />
            <line x1={px - 14} y1={horizonY - 42} x2={px + 14} y2={horizonY - 42} />
          </g>
        ))}

        {/* Optional distant searching radio dishes for Beat 4 */}
        {showDistantDishes && (
          <g opacity={0.78}>
            {[110, 610, 775].map((dx, i) => (
              <g key={i} transform={`translate(${dx},${horizonY - 6}) scale(${0.65 + (i % 2) * 0.14})`}>
                <path d="M-12,16 L0,-24 L12,16 Z" fill="#0d1c33" stroke="#2d496e" strokeWidth={2} />
                <g transform="translate(0,-26) rotate(-32)">
                  <path d="M-42,-10 Q0,24 42,-10" fill="none" stroke="#456791" strokeWidth={4} />
                  <path d="M-38,-8 Q0,18 38,-8 L0,-18 Z" fill="#132540" opacity={0.75} />
                  <line x1={0} y1={4} x2={0} y2={-32} stroke="#5d82b0" strokeWidth={2} />
                  <circle cx={0} cy={-33} r={2.5} fill={RED} opacity={0.7} />
                </g>
              </g>
            ))}
          </g>
        )}
      </g>

      {/* Overscanned dark Ohio farmland ground plane */}
      <rect x={-340} y={horizonY} width={1400} height={1540 - horizonY} fill="url(#fieldMidGrad)" />
      <line x1={-340} y1={horizonY} x2={1060} y2={horizonY} stroke="#2a476e" strokeWidth={2} opacity={0.45} />

      {/* Subtle gravel access tracks leading to observatory */}
      <path
        d={`M-80,1260 Q220,${horizonY + 130} 495,${horizonY + 28} L525,${horizonY + 28} Q285,${horizonY + 142} 85,1260 Z`}
        fill="#132238"
        opacity={0.42}
      />
    </ParallaxLayer>
  );
};

// RECURRING MOTIF: A single thin red radio-wave ring descending from the stars,
// pulsing once per beat then fading into silence.
const SignalRingMotif = ({
  frame,
  startF,
  endF,
  startX = 485,
  startY = 230,
  endX = 330,
  endY = 720,
  startR = 148,
  endR = 46,
  rot = -18,
  maxOpacity = 0.88,
}) => {
  if (frame < startF || frame > endF) return null;
  const p = interpolate(frame, [startF, endF], [0, 1], clamp);
  const eased = smoothGlide(p);

  const cx = startX + (endX - startX) * eased;
  const cy = startY + (endY - startY) * eased;
  const rx = startR + (endR - startR) * eased;
  const ry = rx * 0.34;

  // Envelope: rises smoothly, pulses once around p=0.45, then fades into silence
  const fadeIn = interpolate(p, [0, 0.16], [0, 1], clamp);
  const fadeOut = interpolate(p, [0.58, 1], [1, 0], clamp);
  const pulse = 1 + 0.42 * Math.exp(-Math.pow((p - 0.46) / 0.12, 2));
  const op = fadeIn * fadeOut * maxOpacity;

  // Faint trailing guide ray from the stars
  const rayOp = fadeIn * fadeOut * 0.24 * maxOpacity;

  return (
    <g>
      <line
        x1={startX}
        y1={startY}
        x2={cx}
        y2={cy}
        stroke={RED}
        strokeWidth={1.6}
        strokeDasharray="6 8"
        opacity={rayOp}
      />
      {/* Main thin descending red radio-wave ring */}
      <g transform={`translate(${cx},${cy}) rotate(${rot})`}>
        <ellipse
          rx={rx * (0.98 + 0.04 * (pulse - 1))}
          ry={ry * (0.98 + 0.04 * (pulse - 1))}
          fill="none"
          stroke={RED}
          strokeWidth={5.5}
          opacity={op * 0.18 * pulse}
        />
        <ellipse
          rx={rx}
          ry={ry}
          fill="none"
          stroke="#ff3d4e"
          strokeWidth={1.9 * (0.92 + 0.25 * (pulse - 1))}
          opacity={op}
        />
        {/* Ultra-faint trailing echo ring slightly behind */}
        <ellipse
          cx={0}
          cy={-26}
          rx={rx * 1.16}
          ry={ry * 1.16}
          fill="none"
          stroke={RED}
          strokeWidth={1.1}
          opacity={op * 0.36}
        />
      </g>
    </g>
  );
};

// HERO SUBJECT: Ohio State University "Big Ear" Kraus-type Radio Telescope
// Giant flat tilting mesh reflector (left) + tall curved standing paraboloid (right)
// + aluminum ground plane + single warm amber-lit control building.
const BigEarTelescope = ({
  x = 360,
  y = 885,
  s = 1,
  frame = 0,
  tilt = 0,
  buildingLit = true,
  signalHit = 0,
  showBeamGlow = false,
}) => {
  const lampFlick = 0.92 + 0.08 * Math.sin(frame * 0.55) * Math.sin(frame * 0.23);

  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Ground shadow & aluminum ground plane connecting both reflectors */}
      <path
        d="M-360,18 L360,18 L430,86 L-430,86 Z"
        fill="#081222"
        opacity={0.92}
      />
      <path
        d="M-215,18 L240,18 L265,32 L-235,32 Z"
        fill="#142640"
        stroke="#36557d"
        strokeWidth={1.8}
        opacity={0.78}
      />

      {/* RIGHT: Giant fixed curved paraboloid reflector */}
      <g transform="translate(155,14)">
        {/* Rear structural support tower lattice */}
        <path
          d="M52,4 L98,4 L86,-228 L54,-196 Z"
          fill="#0a1526"
          stroke="#2c4669"
          strokeWidth={2.4}
        />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const yy = -12 - i * 36;
          return (
            <g key={i} stroke="#284061" strokeWidth={1.8} opacity={0.85}>
              <line x1={54} y1={yy} x2={96 - i * 2} y2={yy} />
              <line x1={54} y1={yy} x2={94 - i * 2} y2={yy - 36} />
            </g>
          );
        })}

        {/* Curved mesh dish body */}
        <path
          d="M-112,-14 C-102,-96 -96,-142 -92,-168 Q-10,-182 74,-236 C82,-148 76,-60 54,4 L-108,4 Z"
          fill="#0d1b30"
          fillOpacity={0.78}
          stroke="#496b96"
          strokeWidth={3}
        />
        {/* Paraboloid vertical ribs */}
        {[-82, -52, -22, 8, 36, 58].map((rx, idx) => (
          <path
            key={idx}
            d={`M${rx},2 Q${rx + 8},-92 ${rx + 6},${-172 - idx * 10}`}
            fill="none"
            stroke="#36547a"
            strokeWidth={1.6}
            opacity={0.72}
          />
        ))}
        {/* Paraboloid horizontal mesh wires */}
        {[-32, -68, -104, -140, -172].map((ry, idx) => (
          <path
            key={idx}
            d={`M${-106 + idx * 3},${ry} Q-12,${ry - 8} ${66 + idx * 2},${ry - 34}`}
            fill="none"
            stroke="#3d5f8a"
            strokeWidth={1.4}
            opacity={0.62}
          />
        ))}
        {/* Red signal reflection sheen on paraboloid when signal strikes */}
        {signalHit > 0.02 && (
          <path
            d="M-108,-14 C-98,-96 -92,-142 -88,-166 Q-10,-180 72,-232 C78,-148 72,-60 52,2 L-104,2 Z"
            fill={RED}
            opacity={0.14 * signalHit}
          />
        )}
      </g>

      {/* LEFT: Giant flat tilting reflector (iconic Kraus Big Ear flat panel) */}
      <g transform="translate(-142,14)">
        {/* Concrete pedestal & access stairs */}
        <rect x={-48} y={-28} width={96} height={36} fill="#0e1a2c" stroke="#355075" strokeWidth={2.5} />
        <rect x={-26} y={-52} width={52} height={26} fill="#142338" stroke="#42618a" strokeWidth={2.2} />
        <path d="M48,-22 L78,8 M54,-14 L70,-14 M62,-6 L76,-6" stroke="#39557a" strokeWidth={2} />

        {/* Tilting reflector assembly */}
        <g transform={`translate(0,-42) rotate(${tilt})`}>
          {/* Rear truss supports */}
          <path
            d="M-24,0 L-128,-172 M0,-8 L-76,-126 M24,0 L124,6 M-92,-124 L42,-42 M-54,-82 L88,-10"
            stroke="#365278"
            strokeWidth={2.6}
            opacity={0.85}
          />
          {/* Main flat tilted steel-mesh reflector panel */}
          <polygon
            points="-198,-268 148,-46 132,36 -142,-132"
            fill="#0b1729"
            fillOpacity={0.82}
            stroke="#5679a6"
            strokeWidth={3.2}
          />
          {/* Mesh grid lines across tilted panel */}
          {[0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((t, i) => {
            const x1 = -198 + (148 - (-198)) * t;
            const y1 = -268 + (-46 - (-268)) * t;
            const x2 = -142 + (132 - (-142)) * t;
            const y2 = -132 + (36 - (-132)) * t;
            return (
              <line
                key={`v${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#3d5e87"
                strokeWidth={1.5}
                opacity={0.7}
              />
            );
          })}
          {[0.25, 0.5, 0.75].map((t, i) => {
            const x1 = -198 + (-142 - (-198)) * t;
            const y1 = -268 + (-132 - (-268)) * t;
            const x2 = 148 + (132 - 148) * t;
            const y2 = -46 + (36 - (-46)) * t;
            return (
              <line
                key={`h${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#436794"
                strokeWidth={1.4}
                opacity={0.62}
              />
            );
          })}
          {/* Signal strike highlight on flat reflector */}
          {signalHit > 0.02 && (
            <polygon
              points="-198,-268 148,-46 132,36 -142,-132"
              fill={RED}
              opacity={0.18 * signalHit}
            />
          )}
        </g>
      </g>

      {/* Optional faint upward scanning cone glow */}
      {showBeamGlow && (
        <polygon
          points="-120,-80 180,-80 310,-620 -180,-620"
          fill="#628ec2"
          opacity={0.055}
        />
      )}

      {/* Small warm-lit control/receiver building (single warm light source!) */}
      <g transform="translate(178,24)">
        {buildingLit && (
          <>
            <ellipse cx={-6} cy={14} rx={138} ry={48} fill="url(#warmPool)" opacity={0.78 * lampFlick} />
            <circle cx={-6} cy={-16} r={82} fill="url(#warmPool)" opacity={0.62 * lampFlick} />
          </>
        )}
        {/* Roof & receiver mast */}
        <rect x={-44} y={-40} width={88} height={44} rx={2} fill="#162133" stroke="#3c5373" strokeWidth={2.4} />
        <rect x={-26} y={-50} width={52} height={11} rx={2} fill="#101928" stroke="#354b69" strokeWidth={2} />
        <line x1={-12} y1={-50} x2={-12} y2={-86} stroke="#5d799e" strokeWidth={2.2} />
        <circle cx={-12} cy={-88} r={3} fill={RED} opacity={0.85} />
        {/* Warm glowing doorway / window */}
        <rect
          x={-16}
          y={-30}
          width={22}
          height={32}
          fill={buildingLit ? '#ffd67a' : '#080e1a'}
          stroke="#5c4727"
          strokeWidth={1.8}
          opacity={buildingLit ? lampFlick : 1}
        />
        <rect
          x={14}
          y={-28}
          width={18}
          height={15}
          fill={buildingLit ? '#ffb94d' : '#080e1a'}
          stroke="#485f7d"
          strokeWidth={1.5}
          opacity={buildingLit ? 0.88 * lampFlick : 1}
        />
        {/* Parked 1970s sedan silhouette beside shed */}
        <g transform="translate(76,-2)" fill="#0a1322" stroke="#2c415e" strokeWidth={1.6}>
          <path d="M-28,6 L-24,-4 L-12,-14 L12,-14 L22,-4 L30,-2 L30,6 Z" />
          <circle cx={-16} cy={6} r={5} fill="#040811" />
          <circle cx={16} cy={6} r={5} fill="#040811" />
        </g>
      </g>
    </g>
  );
};

// LAYER 4 (FOREGROUND, 1.72x blurred + 1.95x drifting fog & dust/star motes):
// Dark framing Ohio grass & wooden fence silhouettes, drifting fog crossing IN FRONT of subject.
const ForegroundFieldLayer = ({
  cam,
  frame,
  fogOpacity = 0.22,
  fogY = 820,
  grassHeight = 1.0,
  interior = false,
  moteColor = '#cfe4ff',
  moteCount = 18,
}) => {
  const fogX1 = -360 + ((frame * 1.15) % 1600);
  const fogX2 = -360 + ((frame * 0.78 + 780) % 1600);
  const fogX3 = 1220 - ((frame * 0.96 + 440) % 1600);
  const sway = Math.sin(frame * 0.055) * 6;

  return (
    <>
      {/* Blurred foreground framing silhouettes (depth 1.72x) */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        {interior ? (
          <g filter="url(#fgBlur)" opacity={0.9}>
            {/* Left foreground stacked computer printout binders / shelf corner */}
            <path d="M-320,1520 L-320,860 L-95,880 L-42,960 L48,1080 L110,1520 Z" fill="#03060d" />
            <rect x={-260} y={880} width={190} height={42} rx={4} fill="#070e1c" />
            <rect x={-245} y={928} width={175} height={44} rx={4} fill="#050a14" />
            {/* Right foreground dark chair-edge & lamp-arm silhouette */}
            <path d="M1040,1520 L1040,840 L845,875 L762,968 L665,1090 L595,1520 Z" fill="#03060d" />
          </g>
        ) : (
          <g>
            {/* Blurred dark foreground field mounds & hedge corners */}
            <g filter="url(#fgBlur)" opacity={0.9}>
              <path
                d={`M-340,1540 L-340,${1055 - 120 * grassHeight} L-175,${1015 - 110 * grassHeight} L-45,${1050 - 85 * grassHeight} L85,${1118 - 55 * grassHeight} L210,1540 Z`}
                fill="#02050b"
              />
              <path
                d={`M1060,1540 L1060,${1040 - 130 * grassHeight} L890,${1002 - 115 * grassHeight} L750,${1046 - 90 * grassHeight} L620,${1115 - 50 * grassHeight} L490,1540 Z`}
                fill="#02050b"
              />
              {/* Dark foreground wooden fence posts & barbed wire */}
              <rect x={-48} y={950 - 70 * grassHeight} width={22} height={240} fill="#030710" />
              <rect x={742} y={940 - 75 * grassHeight} width={24} height={250} fill="#030710" />
              <path
                d={`M-340,${992 - 60 * grassHeight} Q-190,${1012 - 60 * grassHeight} -36,${994 - 60 * grassHeight}`}
                fill="none"
                stroke="#14233b"
                strokeWidth={3}
              />
              <path
                d={`M754,${984 - 64 * grassHeight} Q900,${1004 - 64 * grassHeight} 1060,${982 - 64 * grassHeight}`}
                fill="none"
                stroke="#14233b"
                strokeWidth={3}
              />
              {/* Swaying dark foreground grass blades */}
              {Array.from({length: 28}).map((_, i) => {
                const isRight = i >= 14;
                const gx = isRight ? 545 + (i - 14) * 34 : -260 + i * 32;
                const gh = (58 + rnd(i, 51) * 76) * grassHeight;
                const lean = (rnd(i, 52) - 0.5) * 32 + sway * (0.6 + rnd(i, 53) * 0.6);
                return (
                  <path
                    key={i}
                    d={`M${gx},1190 Q${gx + lean * 0.5},${1190 - gh * 0.6} ${gx + lean},${1190 - gh}`}
                    fill="none"
                    stroke="#040914"
                    strokeWidth={6 + rnd(i, 54) * 5}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
            {/* Subtle bottom ground anchor fill */}
            <rect x={-340} y={1145} width={1400} height={380} fill="url(#fieldFgGrad)" opacity={0.78} />
          </g>
        )}
      </ParallaxLayer>

      {/* Foreground drifting fog bands (depth 1.95x) crossing IN FRONT of main subject */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        {fogOpacity > 0.01 && (
          <g filter="url(#fogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={340} ry={42} fill="url(#fogBandGrad)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1600} cy={fogY} rx={340} ry={42} fill="url(#fogBandGrad)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 108} rx={400} ry={52} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.85} />
            <ellipse cx={fogX2 - 1600} cy={fogY + 108} rx={400} ry={52} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.85} />
            <ellipse cx={fogX3} cy={fogY - 88} rx={280} ry={34} fill="url(#fogBandGrad)" opacity={fogOpacity * 0.58} />
          </g>
        )}

        {/* Deterministic drifting dust / star motes across foreground */}
        {Array.from({length: moteCount}).map((_, i) => {
          const mx = -140 + ((rnd(i, 61) * 1000 + frame * (0.32 + rnd(i, 62) * 0.48)) % 1000);
          const my = 160 + rnd(i, 63) * 860 + Math.sin(frame * 0.045 + i * 1.7) * 16;
          const r = 1.4 + rnd(i, 64) * 2.1;
          const op = (0.14 + 0.18 * Math.sin(frame * 0.065 + i * 2.3)) * (interior ? 1.15 : 0.9);
          return <circle key={i} cx={mx} cy={my} r={r} fill={moteColor} opacity={op} />;
        })}
      </ParallaxLayer>
    </>
  );
};

// Editorial HUD components (matching reference architecture)
const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={92} fontSize={31} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={132} fontSize={23} fill="#9fb3c8" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={148} x2={365} y2={148} stroke={RED} strokeWidth={4} />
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

const RedStampBanner = ({x = 360, y = 320, text, width = 560, fontSize = 31, rot = -2.2, opacity = 1, scale = 1}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <rect x={-width / 2 + 4} y={-34 + 6} width={width} height={68} rx={6} fill="#02050c" opacity={0.62} />
    <rect x={-width / 2} y={-34} width={width} height={68} rx={6} fill="#0b1221" fillOpacity={0.88} stroke={RED} strokeWidth={4.5} />
    <rect x={-width / 2 + 7} y={-27} width={width - 14} height={54} rx={3} fill="none" stroke={RED} strokeWidth={1.6} opacity={0.65} />
    <text
      y={11}
      textAnchor="middle"
      fontFamily={MONO}
      fontWeight={900}
      fontSize={fontSize}
      fill={RED}
      letterSpacing={3}
    >
      {text}
    </text>
  </g>
);

const Evidence = ({x, y, w, h, title, lines, rot = -1.6, opacity = 1, stamp}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2 + 8} y={-h / 2 + 12} width={w} height={h} rx={8} fill="#02050c" opacity={0.68} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={CREAM} />
    <rect x={-w / 2} y={-h / 2} width={w} height={52} rx={4} fill="#182233" />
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
        x={-w / 2 + 28}
        y={-h / 2 + 102 + i * 44}
        fontFamily={MONO}
        fontWeight={700}
        fontSize={ln.size || 25}
        fill={ln.color || '#222d3d'}
      >
        {ln.text}
      </text>
    ))}
    {stamp && (
      <g transform={`rotate(-11) translate(0,${h / 2 - 54})`}>
        <rect x={-146} y={-32} width={292} height={58} fill="none" stroke={RED} strokeWidth={6} rx={6} />
        <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
          {stamp}
        </text>
      </g>
    )}
  </g>
);

const Grain = ({frame}) => (
  <g fill="#ffffff">
    {Array.from({length: 70}).map((_, i) => {
      const x = (i * 173 + frame * 37) % 720;
      const y = (i * 311 + frame * 53) % 1280;
      return <circle key={i} cx={x} cy={y} r={1.25} opacity={0.05 + ((i * 7) % 5) * 0.02} />;
    })}
    <rect width={720} height={1280} fill="url(#vig)" />
  </g>
);

// ============================================================================
// BEAT 1 (0-440) HOOK: vast Milky Way over dark Ohio farmland, giant Big Ear
// silhouettes, red signal ring descending from Sagittarius, ticking 72 SECONDS
// counter, flat silence line, stamp "SOMETHING ANSWERED".
// Camera: left-to-right pan (-58 -> +58), upward tilt (+18 -> -16), push-in (-0.02 -> +0.09)
// ============================================================================
const Scene1 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 0, 10, 430, 440);
  const cam = makeCam(frame, 0, 440, -58, 58, 18, -16, -0.02, 0.09);

  // Counter ticks from 0 to 72 during opening seconds, then freezes & dims when silence hits
  const secs = Math.round(interpolate(frame, [6, 118], [0, 72], clamp));
  const counterFade = interpolate(frame, [230, 265], [1, 0.35], clamp);
  const signalHit = fadeWin(frame, 95, 138, 215, 240);
  const flatlinePhase = interpolate(frame, [222, 244], [0, 1], clamp);
  const stampOp = fadeWin(frame, 152, 168, 305, 335);
  const stampScale = interpolate(frame, [152, 168], [1.26, 1], clamp);
  const silenceLabelOp = interpolate(frame, [232, 254], [0, 1], clamp);

  // Build deterministic live waveform path -> flattens into cold silence line after f222
  const wavePoints = Array.from({length: 56}).map((_, i) => {
    const px = 84 + i * 10;
    const norm = (i - 28) / 14;
    const env = Math.exp(-norm * norm);
    const activeAmp = (1 - flatlinePhase) * (6 + 52 * env * (0.45 + 0.55 * signalHit));
    const py = 468 - Math.sin(i * 0.95 - frame * 0.42) * activeAmp * (0.55 + 0.45 * rnd(i, 81));
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(' ');

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer
          cam={cam}
          frame={frame}
          milkyOpacity={0.95}
          showMoon={true}
          moonX={116}
          moonY={152}
          showSagittarius={true}
          sagPulse={signalHit}
          cloudOpacity={0.42}
        />
        <MidFarmlandLayer cam={cam} horizonY={872} variant={0} />

        {/* Main layer (1.0x): Giant Big Ear radio telescope silhouettes */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <BigEarTelescope
            x={355}
            y={892}
            s={0.96}
            frame={frame}
            tilt={-3}
            buildingLit={true}
            signalHit={signalHit}
          />
        </ParallaxLayer>

        {/* Near-main layer (1.15x): Thin red signal ring descending from Sagittarius into telescope */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <SignalRingMotif
            frame={frame}
            startF={26}
            endF={235}
            startX={505}
            startY={238}
            endX={320}
            endY={765}
            startR={156}
            endR={52}
            rot={-20}
            maxOpacity={0.92}
          />
        </ParallaxLayer>

        {/* Foreground blurred silhouettes + drifting fog & star motes */}
        <ForegroundFieldLayer
          cam={cam}
          frame={frame}
          fogOpacity={0.23}
          fogY={835}
          grassHeight={1.06}
        />

        {/* Editorial HUD */}
        <DateStamp line1="OHIO · 1977" line2="DEEP SPACE RECORDING" />

        {/* Big ticking 72 SECONDS counter */}
        <g opacity={counterFade}>
          <text
            x={360}
            y={266}
            textAnchor="middle"
            fontFamily={MONO}
            fontWeight={900}
            fontSize={82}
            fill={flatlinePhase > 0.5 ? '#94a8bf' : GOLD}
            stroke="#04060f"
            strokeWidth={7}
            style={{paintOrder: 'stroke'}}
          >
            {String(secs).padStart(2, '0')} SECONDS
          </text>
          <text
            x={360}
            y={304}
            textAnchor="middle"
            fontFamily={MONO}
            fontWeight={700}
            fontSize={22}
            fill={CREAM}
            letterSpacing={4}
            opacity={0.88}
          >
            {flatlinePhase > 0.5 ? 'SIGNAL LOST · BASELINE ONLY' : 'UNEXPLAINED NARROWBAND BURST'}
          </text>
        </g>

        {/* Oscilloscope waveform -> flat silence line */}
        <g opacity={interpolate(frame, [28, 52], [0, 1], clamp)}>
          <rect x={64} y={404} width={592} height={112} rx={8} fill="#070e1d" fillOpacity={0.72} stroke="#284166" strokeWidth={2} />
          <line x1={78} y1={468} x2={642} y2={468} stroke="#233a5c" strokeWidth={1.5} strokeDasharray="6 6" />
          <polyline
            points={wavePoints}
            fill="none"
            stroke={flatlinePhase > 0.65 ? '#7e99b8' : RED}
            strokeWidth={flatlinePhase > 0.65 ? 3 : 3.8}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <text x={82} y={427} fontFamily={MONO} fontSize={16} fontWeight={700} fill="#8da6c2" letterSpacing={2}>
            {flatlinePhase > 0.65 ? 'CH 1420 MHz · SILENCE' : 'CH 1420 MHz · RECEIVING'}
          </text>
          <circle cx={630} cy={422} r={5} fill={flatlinePhase > 0.65 ? '#4c627d' : RED} />
        </g>

        {/* Stamp: SOMETHING ANSWERED */}
        <RedStampBanner
          x={360}
          y={360}
          text="SOMETHING ANSWERED"
          width={520}
          fontSize={33}
          rot={-2.4}
          opacity={stampOp}
          scale={stampScale}
        />

        {/* Silence label after flatline */}
        <BigText y={562} text="THEN SILENCE. FOREVER." size={38} color={CREAM} opacity={silenceLabelOp} />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (430-816) BIG EAR 1977: observatory scanning, warm lit control building,
// star map toward Sagittarius, framed wow-sim.jpg inset with caption "BIG EAR · OHIO · 1977",
// frequency dial sweeping to "1420 MHz · HYDROGEN LINE", channel choice card.
// Date stamp "OHIO · 15 AUGUST 1977".
// Camera: right-to-left pan (+54 -> -54), downward tilt (-14 -> +14), pull-out (+0.08 -> -0.01)
// ============================================================================
const Scene2 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 430, 440, 806, 816);
  const cam = makeCam(frame, 430, 816, 54, -54, -14, 14, 0.08, -0.01);

  const tilt = Math.sin((frame - 430) * 0.018) * 3.5;

  // Framed photographic evidence inset (f446..560) with slow zoom & subtle pan
  const insetOp = fadeWin(frame, 446, 464, 542, 562);
  const insetZoom = 1.04 + interpolate(frame, [446, 562], [0, 0.09], clamp);
  const insetPanX = interpolate(frame, [446, 562], [-8, 8], clamp);

  // Frequency dial card sweeping needle to 1420 MHz (f550..702)
  const dialOp = fadeWin(frame, 548, 568, 686, 706);
  const dialSweep = smoothGlide(interpolate(frame, [556, 632], [0, 1], clamp));
  const needleX = -195 + dialSweep * 235; // lands right on 1420 MHz mark at x=+40
  const locked1420 = interpolate(frame, [622, 638], [0, 1], clamp);

  // Channel choice evidence card (f692..810)
  const chanOp = fadeWin(frame, 692, 712, 798, 814);
  const cardFloatY = Math.sin(frame * 0.045) * 3.5;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer
          cam={cam}
          frame={frame}
          milkyOpacity={0.78}
          showMoon={false}
          showSagittarius={true}
          sagPulse={fadeWin(frame, 465, 510, 565, 610)}
          cloudOpacity={0.38}
        />

        {/* Celestial RA/Dec star map grid arcing toward Sagittarius */}
        <ParallaxLayer cam={cam} depth={0.28}>
          <g stroke="#4f74a3" strokeWidth={1.1} fill="none" opacity={0.28}>
            <circle cx={508} cy={238} r={96} strokeDasharray="5 6" />
            <circle cx={508} cy={238} r={176} strokeDasharray="3 8" />
            <path d="M-120,380 Q320,250 860,310" />
            <path d="M-120,520 Q340,390 860,450" />
            <line x1={508} y1={-40} x2={508} y2={620} strokeDasharray="4 8" />
          </g>
        </ParallaxLayer>

        <MidFarmlandLayer cam={cam} horizonY={852} variant={1} />

        {/* Back-main layer (0.85x): Big Ear reflectors scanning sky */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          <BigEarTelescope
            x={335}
            y={878}
            s={0.94}
            frame={frame}
            tilt={tilt}
            buildingLit={true}
            showBeamGlow={true}
          />
        </ParallaxLayer>

        {/* Near-main layer (1.15x): Descending red signal ring motif */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <SignalRingMotif
            frame={frame}
            startF={462}
            endF={612}
            startX={508}
            startY={238}
            endX={318}
            endY={735}
            startR={138}
            endR={48}
            rot={-16}
            maxOpacity={0.82}
          />
        </ParallaxLayer>

        {/* Foreground blurred grass/fence + drifting fog & motes */}
        <ForegroundFieldLayer
          cam={cam}
          frame={frame}
          fogOpacity={0.21}
          fogY={810}
          grassHeight={0.96}
        />

        {/* Date Stamp */}
        <DateStamp line1="OHIO · 15 AUGUST 1977" line2="BIG EAR OBSERVATORY" />

        {/* Frequency Dial Card sweeping to 1420 MHz · HYDROGEN LINE */}
        <g transform={`translate(${360 - cam.x * 0.08},${452 + cardFloatY})`} opacity={dialOp}>
          <rect x={-292} y={-124} width={584} height={248} rx={10} fill="#02050c" opacity={0.72} transform="translate(8,10)" />
          <rect x={-292} y={-124} width={584} height={248} rx={8} fill="#0c1526" stroke="#44628a" strokeWidth={3.5} />
          <rect x={-292} y={-124} width={584} height={46} rx={6} fill="#182740" />
          <text x={0} y={-93} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={CREAM} letterSpacing={2.5}>
            RECEIVER TUNING · SPECTRUM BAND
          </text>

          {/* Warm amber backlit analog dial window */}
          <rect x={-258} y={-56} width={516} height={92} rx={6} fill="#1a1610" stroke="#7d643d" strokeWidth={2.5} />
          <rect x={-254} y={-52} width={508} height={84} rx={4} fill="#ffb84d" opacity={0.14} />

          {/* Frequency tick marks */}
          {Array.from({length: 25}).map((_, i) => {
            const tx = -230 + i * 19.2;
            const major = i % 4 === 0;
            return (
              <line
                key={i}
                x1={tx}
                y1={-40}
                x2={tx}
                y2={major ? -8 : -22}
                stroke={major ? CREAM : '#8ca0b8'}
                strokeWidth={major ? 2.5 : 1.5}
                opacity={0.82}
              />
            );
          })}
          {[
            {x: -230, label: '1380'},
            {x: -153, label: '1395'},
            {x: -76, label: '1405'},
            {x: 40, label: '1420', hi: true},
            {x: 155, label: '1435'},
            {x: 230, label: '1450'},
          ].map((m, i) => (
            <text
              key={i}
              x={m.x}
              y={18}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={700}
              fontSize={m.hi ? 21 : 16}
              fill={m.hi ? GOLD : '#9eb3c9'}
            >
              {m.label}
            </text>
          ))}

          {/* Red highlight zone at 1420 MHz */}
          <rect x={24} y={-50} width={32} height={80} fill={RED} opacity={0.18 + 0.2 * locked1420} />

          {/* Sweeping red tuning needle */}
          <line x1={needleX} y1={-54} x2={needleX} y2={34} stroke={RED} strokeWidth={4.5} />
          <polygon points={`${needleX},-54 ${needleX - 8},-66 ${needleX + 8},-66`} fill={RED} />

          {/* Hydrogen orbital badge + locked readout */}
          <g transform="translate(-218,82)">
            <circle r={20} fill="none" stroke={GOLD} strokeWidth={2} opacity={0.85} />
            <circle r={5} fill={RED} />
            <circle cx={20 * Math.cos(frame * 0.12)} cy={20 * Math.sin(frame * 0.12)} r={3.6} fill={GOLD} />
          </g>
          <text x={24} y={89} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={27} fill={locked1420 > 0.5 ? GOLD : CREAM} letterSpacing={1.5}>
            1420 MHz · HYDROGEN LINE
          </text>
        </g>

        {/* Channel Choice Evidence Card */}
        <Evidence
          x={360 - cam.x * 0.08}
          y={456 + cardFloatY}
          w={576}
          h={306}
          title="SETI CHANNEL SELECTION"
          rot={1.4}
          opacity={chanOp}
          lines={[
            {text: 'FREQ: 1420.405 MHz (H-LINE)', size: 25, color: '#1b2738'},
            {text: 'NATURAL RADIO SIGNATURE', size: 25},
            {text: 'OF NEUTRAL HYDROGEN GAS', size: 25},
            {text: '-> A UNIVERSAL CALLING CHANNEL', size: 24, color: RED},
          ]}
        />

        <Grain frame={frame} />
      </svg>

      {/* Framed Photographic Evidence Inset (wow-sim.jpg) with slow zoom & caption strip */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 215, opacity: insetOp}}>
        <div
          style={{
            width: 576,
            borderRadius: 12,
            border: '5px solid #f3ead8',
            boxShadow: '0 18px 44px rgba(0,0,0,0.82)',
            backgroundColor: '#0e1726',
            overflow: 'hidden',
          }}
        >
          <div style={{width: '100%', height: 392, overflow: 'hidden'}}>
            <Img
              src={staticFile('wow-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 60%',
                transform: `translateX(${insetPanX}px) scale(${insetZoom})`,
              }}
            />
          </div>
          <div
            style={{
              padding: '10px 18px',
              backgroundColor: '#111b2c',
              borderTop: '2px solid #e11d2e',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: 3,
              color: CREAM,
            }}
          >
            <span>BIG EAR · OHIO · 1977</span>
            <span style={{color: GOLD, fontSize: 18}}>SAGITTARIUS</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (806-1587) THE PRINTOUT: interior desk under warm lamp, faceless
// astronomer silhouette from behind reviewing endless computer printout columns,
// 6 characters lighting up one by one "6 E Q U J 5", intensity bars rising to
// "30x BACKGROUND NOISE" then falling in a beam curve, red pen circle drawn
// around them + handwritten "Wow!" appearing. Stamp "NOT A MESSAGE — A MEASUREMENT".
// Camera: slow diagonal push-in (-36 -> +42, y: -18 -> +16, z: -0.02 -> +0.10)
// ============================================================================
const Scene3 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 806, 816, 1577, 1587);
  const cam = makeCam(frame, 806, 1587, -36, 42, -18, 16, -0.02, 0.10);

  const lampFlick = 0.94 + 0.06 * Math.sin(frame * 0.62) * Math.cos(frame * 0.29);
  const printoutOp = interpolate(frame, [845, 875], [0, 1], clamp);

  // Six characters light up in exact narration sync:
  // "Six" 32.00s(960), "E" 32.66s(980), "Q" 33.50s(1005), "U" 34.12s(1024), "J" 34.62s(1039), "5" 35.20s(1056)
  const chars = [
    {ch: '6', val: 6, f: 956},
    {ch: 'E', val: 14, f: 976},
    {ch: 'Q', val: 26, f: 1001},
    {ch: 'U', val: 30, f: 1020},
    {ch: 'J', val: 19, f: 1036},
    {ch: '5', val: 5, f: 1053},
  ];

  // Stamp "NOT A MESSAGE — A MEASUREMENT" synced to f1089..1166 ("They were not a message. They measured intensity")
  const msgStampOp = fadeWin(frame, 1086, 1102, 1205, 1230);
  const msgStampScale = interpolate(frame, [1086, 1102], [1.22, 1], clamp);

  // Intensity bars & Gaussian beam drift curve (f1175..1410)
  const chartOp = fadeWin(frame, 1172, 1194, 1412, 1435);
  const barProg = interpolate(frame, [1185, 1265], [0, 1], clamp);
  const curveProg = interpolate(frame, [1265, 1365], [0, 1], clamp);
  const peakBadgeOp = interpolate(frame, [1222, 1244], [0, 1], clamp);

  // Red pen oval drawn around 6EQUJ5 (f1418..1486)
  const circleProg = smoothGlide(interpolate(frame, [1418, 1486], [0, 1], clamp));
  // Handwritten "Wow!" drawn beside it (f1502..1542)
  const wowProg = smoothGlide(interpolate(frame, [1502, 1546], [0, 1], clamp));

  // Subtle fanfold scrolling motion before locking onto the discovery line
  const scrollOff = interpolate(frame, [816, 940], [110, 0], clamp);

  // Surrounding deterministic noise rows on the computer printout
  const noiseColsLeft = ['1 2 1 1 3', '2 1 1 2 1', '1 1 3 1 2', '1 2 1 1 1', '2 1 2 1 1', '1 1 1 2 2'];
  const noiseColsRight = ['1 1 2 1 2', '2 1 1 1 1', '1 3 1 2 1', '1 1 2 1 1', '2 2 1 1 2', '1 1 1 3 1'];

  // Beam curve passing smoothly across the 6 intensity peaks (-160,52 -> -96,8 -> -32,-56 -> 32,-78 -> 96,-19 -> 160,57)
  const curvePath = 'M-192,80 C-152,66 -124,34 -96,8 C-66,-22 -52,-56 -32,-62 C-10,-72 10,-82 32,-80 C56,-78 76,-48 96,-18 C122,22 146,54 192,80';

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />

        {/* FAR (0.15x) & MID (0.45x): Night sky & distant Ohio treeline visible through office window */}
        <FarSkyLayer cam={cam} frame={frame} milkyOpacity={0.62} showMoon={false} cloudOpacity={0.3} />
        <MidFarmlandLayer cam={cam} horizonY={790} variant={2} />

        {/* INTERIOR BACK WALL (MAIN_BACK, 0.85x) with recessed night window */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
          {/* Overscanned dark observatory office back wall */}
          <path
            d="M-320,-220 L1040,-220 L1040,1480 L-320,1480 Z M438,162 L438,440 L664,440 L664,162 Z"
            fill="#0b1322"
            fillRule="evenodd"
          />
          {/* Subtle wood paneling verticals */}
          {[-200, -100, 0, 100, 200, 300, 400, 700, 800, 900].map((wx, i) => (
            <line key={i} x1={wx} y1={-120} x2={wx} y2={920} stroke="#132036" strokeWidth={2.5} opacity={0.65} />
          ))}

          {/* Recessed office window frame showing starry night + faint Big Ear silhouette outside */}
          <g transform="translate(438,162)">
            {/* Distant reflector outline seen through window */}
            <polygon points="28,278 72,196 154,238 148,278" fill="#0d1a2e" stroke="#2c4669" strokeWidth={1.8} opacity={0.85} />
            <rect x={0} y={0} width={226} height={278} fill="none" stroke="#354b69" strokeWidth={7} />
            <line x1={113} y1={0} x2={113} y2={278} stroke="#2a3d59" strokeWidth={4} />
            <line x1={0} y1={139} x2={226} y2={139} stroke="#2a3d59" strokeWidth={4} />
          </g>

          {/* Wall reel-to-reel magnetic tape cabinet on upper-left */}
          <g transform="translate(86,210)" opacity={0.78}>
            <rect x={-52} y={-38} width={174} height={212} rx={6} fill="#111c30" stroke="#2c415e" strokeWidth={3} />
            <circle cx={4} cy={36} r={34} fill="#09101d" stroke="#4f698a" strokeWidth={3} />
            <circle cx={4} cy={36} r={10} fill="#2a3e59" />
            <circle cx={72} cy={36} r={34} fill="#09101d" stroke="#4f698a" strokeWidth={3} />
            <circle cx={72} cy={36} r={10} fill="#2a3e59" />
            <rect x={-32} y={96} width={132} height={46} rx={3} fill="#09111f" stroke="#304663" strokeWidth={2} />
            <circle cx={-12} cy={119} r={4} fill={RED} opacity={0.85} />
            <circle cx={8} cy={119} r={4} fill={GOLD} opacity={0.7} />
          </g>
        </ParallaxLayer>

        {/* MAIN LAYER (1.0x): Wooden desk, single warm desk lamp, cascading endless fanfold printout */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Desk surface */}
          <path d="M-280,790 L1000,790 L1080,1260 L-360,1260 Z" fill="#171310" stroke="#3d3023" strokeWidth={4} />
          <path d="M-260,792 L980,792 L980,828 L-260,828 Z" fill="#231c15" />

          {/* Single warm desk lamp on left casting warm amber pool */}
          <g transform="translate(122,740)">
            <ellipse cx={220} cy={135} rx={390} ry={215} fill="url(#lampCone)" opacity={lampFlick} />
            <ellipse cx={160} cy={65} rx={210} ry={130} fill="url(#warmPool)" opacity={0.72 * lampFlick} />
            {/* Lamp base & bent brass neck */}
            <ellipse cx={0} cy={58} rx={38} ry={12} fill="#2b2116" stroke="#6e5638" strokeWidth={2.5} />
            <path d="M-4,54 L-12,-48 Q-12,-92 34,-86" fill="none" stroke="#8f7248" strokeWidth={7} strokeLinecap="round" />
            {/* Hooded shade */}
            <path d="M6,-96 L64,-84 L74,-52 L-6,-66 Z" fill="#1b3026" stroke="#6b8575" strokeWidth={2.5} />
            <ellipse cx={34} cy={-60} rx={34} ry={9} fill="#ffe49e" opacity={0.9 * lampFlick} />
          </g>

          {/* Endless fanfold computer printout cascading across desk */}
          <g transform="translate(362,845)">
            <polygon points="-210,-36 226,-36 268,142 -248,142" fill={CREAM} opacity={0.92} stroke="#8f8672" strokeWidth={2} />
            {/* Faint alternating green-bar stripes */}
            {[-12, 22, 56, 90, 124].map((py, idx) => (
              <line key={idx} x1={-215 - idx * 6} y1={py} x2={228 + idx * 6} y2={py} stroke="#c8d6c2" strokeWidth={13} opacity={0.55} />
            ))}
            {/* Tiny printed data columns on physical desk paper */}
            {Array.from({length: 12}).map((_, i) => (
              <line
                key={i}
                x1={-175 + i * 32}
                y1={-26}
                x2={-188 + i * 34}
                y2={132}
                stroke="#3d4654"
                strokeWidth={2}
                strokeDasharray="4 6"
                opacity={0.45}
              />
            ))}
            {/* Red pen mark visible on desk printout */}
            {circleProg > 0.2 && (
              <ellipse cx={16} cy={38} rx={26} ry={12} fill="none" stroke={RED} strokeWidth={3} opacity={circleProg * 0.85} />
            )}
          </g>
        </ParallaxLayer>

        {/* NEAR-MAIN LAYER (1.15x): Faceless astronomer silhouette (Jerry Ehman) strictly FROM BEHIND + recurring signal ring */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          {/* Recurring red signal ring descending outside/through the room */}
          <SignalRingMotif
            frame={frame}
            startF={952}
            endF={1118}
            startX={552}
            startY={210}
            endX={365}
            endY={540}
            startR={115}
            endR={48}
            rot={-14}
            maxOpacity={0.72}
          />

          {/* Faceless astronomer seen strictly from behind (back of head, broad shoulders, sleeve holding red pen) */}
          <g transform="translate(348,1085)">
            {/* Chair back silhouette */}
            <rect x={-96} y={-28} width={192} height={165} rx={18} fill="#060a14" stroke="#1e2d45" strokeWidth={3} />
            {/* Back of shoulders & torso (warm amber rim-light on top-left from desk lamp) */}
            <path
              d="M-128,130 L-112,-46 Q-88,-102 0,-106 Q88,-102 112,-46 L128,130 Z"
              fill="#080d17"
              stroke="#c9934b"
              strokeOpacity={0.42}
              strokeWidth={3.5}
            />
            {/* Shirt collar / neck */}
            <path d="M-26,-102 L-22,-136 L22,-136 L26,-102 Z" fill="#070c16" />
            {/* Back of head silhouette (completely faceless, subtle hair contour & warm lamp rim) */}
            <ellipse cx={0} cy={-172} rx={48} ry={54} fill="#080d17" stroke="#d9a157" strokeOpacity={0.38} strokeWidth={3} />
            <path d="M-46,-176 Q-44,-226 0,-228 Q44,-226 46,-176 Q36,-196 0,-196 Q-36,-196 -46,-176 Z" fill="#0d1524" />
            {/* Right arm leaning forward with red pen */}
            <path
              d="M84,-76 Q132,-128 112,-176"
              fill="none"
              stroke="#0a101d"
              strokeWidth={32}
              strokeLinecap="round"
            />
            <line
              x1={104}
              y1={-172}
              x2={72 + Math.sin(frame * 0.08) * 3}
              y2={-204}
              stroke={RED}
              strokeWidth={5.5}
              strokeLinecap="round"
            />
          </g>
        </ParallaxLayer>

        {/* Blurred foreground silhouettes + interior haze & warm lamp dust motes */}
        <ForegroundFieldLayer
          cam={cam}
          frame={frame}
          fogOpacity={0.13}
          fogY={790}
          interior={true}
          moteColor="#ffe29c"
          moteCount={20}
        />

        {/* Editorial HUD: Date stamp */}
        <DateStamp line1="AUGUST 1977" line2="JERRY EHMAN · BIG EAR PRINTOUT" />

        {/* ZOOMED COMPUTER PRINTOUT EVIDENCE OVERLAY */}
        <g transform={`translate(${360 - cam.x * 0.06},458)`} opacity={printoutOp}>
          {/* Drop shadow & cream tractor-feed fanfold sheet */}
          <rect x={-306} y={-230} width={612} height={460} rx={8} fill="#02050c" opacity={0.72} transform="translate(8,12)" />
          <rect x={-306} y={-230} width={612} height={460} rx={6} fill={CREAM} stroke="#a69c86" strokeWidth={2.5} />

          {/* Green-bar computer paper horizontal bands */}
          {[-172, -104, -36, 32, 100, 168].map((gy, idx) => (
            <rect key={idx} x={-272} y={gy} width={544} height={34} fill="#cedbc8" opacity={0.62} />
          ))}

          {/* Tractor-feed sprocket holes on both edges */}
          {Array.from({length: 11}).map((_, i) => {
            const hy = -202 + i * 40;
            return (
              <g key={i} fill="#253042" opacity={0.78}>
                <circle cx={-288} cy={hy} r={6.5} />
                <circle cx={288} cy={hy} r={6.5} />
              </g>
            );
          })}
          <line x1={-270} y1={-230} x2={-270} y2={230} stroke="#a39b89" strokeWidth={1.5} strokeDasharray="6 6" />
          <line x1={270} y1={-230} x2={270} y2={230} stroke="#a39b89" strokeWidth={1.5} strokeDasharray="6 6" />

          {/* Header strip of printout */}
          <text x={-252} y={-196} fontFamily={MONO} fontSize={17} fontWeight={700} fill="#364152" letterSpacing={1.5}>
            OSU RADIO OBS · 15 AUG 77 · 22:16 EDT · CH 02
          </text>

          {/* Clipped scrolling column rows */}
          <g transform={`translate(0,${scrollOff * 0.25})`}>
            {chars.map((item, idx) => {
              const rowY = -132 + idx * 54;
              const lit = interpolate(frame, [item.f, item.f + 12], [0, 1], clamp);
              const pop = 1 + 0.22 * Math.sin(lit * Math.PI);
              return (
                <g key={idx}>
                  {/* Background noise columns */}
                  <text x={-250} y={rowY} fontFamily={MONO} fontSize={23} fontWeight={700} fill="#727b87" opacity={0.58}>
                    {noiseColsLeft[idx]}
                  </text>
                  <text x={44} y={rowY} fontFamily={MONO} fontSize={23} fontWeight={700} fill="#727b87" opacity={0.58}>
                    {noiseColsRight[idx]}
                  </text>

                  {/* Highlighted central channel character: 6 E Q U J 5 */}
                  <g transform={`translate(-34,${rowY - 8}) scale(${pop})`}>
                    {lit > 0.05 && (
                      <rect x={-22} y={-24} width={44} height={40} rx={5} fill={RED} opacity={0.14 * lit} />
                    )}
                    <text
                      y={8}
                      textAnchor="middle"
                      fontFamily={MONO}
                      fontWeight={900}
                      fontSize={38}
                      fill={lit > 0.1 ? RED : '#3a4454'}
                      opacity={0.45 + 0.55 * lit}
                    >
                      {item.ch}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>

          {/* Red pen oval dynamically drawn around 6 E Q U J 5 */}
          {circleProg > 0.01 && (
            <path
              d="M-34,-176 C14,-178 24,-108 20,24 C16,154 6,192 -38,190 C-82,188 -90,126 -86,-6 C-82,-132 -78,-174 -34,-176 Z"
              fill="none"
              stroke={RED}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={920}
              strokeDashoffset={920 * (1 - circleProg)}
            />
          )}

          {/* Handwritten-style "Wow!" in red ink in the left margin (cleanly left of oval) */}
          {wowProg > 0.01 && (
            <g transform="translate(-252,22) rotate(-11) scale(0.84)">
              <rect x={-12} y={-44} width={198} height={82} rx={8} fill={CREAM} opacity={0.78 * interpolate(wowProg, [0, 0.25], [0, 1], clamp)} />
              {/* W */}
              <path
                d="M0,-32 L14,24 L32,-14 L48,24 L68,-34"
                fill="none"
                stroke={RED}
                strokeWidth={7.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={220}
                strokeDashoffset={220 * (1 - interpolate(wowProg, [0, 0.36], [0, 1], clamp))}
              />
              {/* o */}
              <path
                d="M84,-6 C70,-4 68,24 84,24 C100,24 102,-6 84,-6 Z"
                fill="none"
                stroke={RED}
                strokeWidth={7}
                strokeLinecap="round"
                strokeDasharray={110}
                strokeDashoffset={110 * (1 - interpolate(wowProg, [0.3, 0.55], [0, 1], clamp))}
              />
              {/* w */}
              <path
                d="M110,-6 L118,22 L130,2 L142,22 L154,-8"
                fill="none"
                stroke={RED}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={140}
                strokeDashoffset={140 * (1 - interpolate(wowProg, [0.5, 0.82], [0, 1], clamp))}
              />
              {/* ! */}
              <path
                d="M170,-36 L166,8"
                fill="none"
                stroke={RED}
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray={50}
                strokeDashoffset={50 * (1 - interpolate(wowProg, [0.78, 0.94], [0, 1], clamp))}
              />
              <circle cx={165} cy={22} r={4.8} fill={RED} opacity={interpolate(wowProg, [0.9, 1], [0, 1], clamp)} />
            </g>
          )}
        </g>

        {/* INTENSITY BARS + BEAM DRIFT CURVE OVERLAY (f1172..1435) */}
        <g transform="translate(360,470)" opacity={chartOp}>
          <rect x={-290} y={-158} width={580} height={316} rx={10} fill="#081122" fillOpacity={0.94} stroke="#3c5a82" strokeWidth={3} />
          <text x={0} y={-122} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill={CREAM} letterSpacing={2.5}>
            SIGNAL INTENSITY · BEAM DRIFT PROFILE
          </text>
          <line x1={-246} y1={84} x2={246} y2={84} stroke="#4e6d94" strokeWidth={2.5} />

          {/* Six rising intensity bars */}
          {chars.map((item, idx) => {
            const bx = -160 + idx * 64;
            const localP = smoothGlide(interpolate(barProg, [idx * 0.1, idx * 0.1 + 0.45], [0, 1], clamp));
            const bh = (item.val / 30) * 162 * localP;
            const isPeak = item.ch === 'U';
            return (
              <g key={idx}>
                <rect
                  x={bx - 20}
                  y={84 - bh}
                  width={40}
                  height={bh}
                  rx={4}
                  fill={isPeak ? RED : '#d44854'}
                  opacity={isPeak ? 0.96 : 0.78}
                />
                <text x={bx} y={114} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={isPeak ? GOLD : CREAM}>
                  {item.ch}
                </text>
                <text x={bx} y={74 - bh} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill="#a8c2de" opacity={localP}>
                  {item.val}x
                </text>
              </g>
            );
          })}

          {/* Gaussian beam-drift curve sweeping across the peaks */}
          <path
            d={curvePath}
            fill="none"
            stroke={GOLD}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeDasharray={580}
            strokeDashoffset={580 * (1 - curveProg)}
          />

          {/* 30x BACKGROUND NOISE callout */}
          <g opacity={peakBadgeOp} transform="translate(0,142)">
            <text textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={23} fill={GOLD} letterSpacing={2}>
              30x BACKGROUND NOISE · FIXED SKY DRIFT
            </text>
          </g>
        </g>

        {/* Stamp: NOT A MESSAGE — A MEASUREMENT */}
        <RedStampBanner
          x={360}
          y={742}
          text="NOT A MESSAGE — A MEASUREMENT"
          width={632}
          fontSize={26}
          rot={-1.6}
          opacity={msgStampOp}
          scale={msgStampScale}
        />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (1577-1986) TWO HORNS / VANISHED: diagram of two feed horns sweeping
// the same sky minutes apart (signal spike in first horn, flat line in second);
// calendar decades flipping, telescope dishes searching the same patch, flat lines only.
// Stamp "IT NEVER CAME BACK".
// Camera: Part A right-to-left sweep (+48 -> -44, z: 0 -> +0.06) |
//         Part B crane up + pull-out (-44 -> +20, y: +18 -> -24, z: +0.08 -> -0.01)
// ============================================================================
const Scene4 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1577, 1587, 1976, 1986);
  const partB = interpolate(frame, [1822, 1846], [0, 1], clamp);

  const camA = makeCam(frame, 1577, 1846, 48, -44, 10, -10, 0, 0.06);
  const camB = makeCam(frame, 1822, 1986, -44, 20, 18, -24, 0.08, -0.01);
  const cam = {
    x: camA.x * (1 - partB) + camB.x * partB,
    y: camA.y * (1 - partB) + camB.y * partB,
    zoom: camA.zoom * (1 - partB) + camB.zoom * partB,
  };

  // Part A: sky target drifts from Horn 1 (x=-120) to Horn 2 (x=+120) over f1615..1795
  const skyDrift = interpolate(frame, [1615, 1795], [-170, 170], clamp);
  const horn1Spike = Math.exp(-Math.pow((skyDrift - (-95)) / 36, 2));
  const horn1Draw = interpolate(frame, [1625, 1720], [0, 1], clamp);
  const horn2Draw = interpolate(frame, [1725, 1810], [0, 1], clamp);

  // Part B: flipping decades calendar (1977 -> 2024)
  const years = ['1977', '1983', '1989', '1995', '2001', '2008', '2016', '2024'];
  const yrFloat = interpolate(frame, [1838, 1942], [0, years.length - 1], clamp);
  const yrIdx = Math.min(years.length - 1, Math.floor(yrFloat));
  const flipFrac = yrFloat - Math.floor(yrFloat);
  const stampOp = interpolate(frame, [1906, 1924], [0, 1], clamp);
  const stampScale = interpolate(frame, [1906, 1924], [1.28, 1], clamp);

  // Dish scan sweep angle in Part B
  const dishSweep = -36 + Math.sin((frame - 1820) * 0.055) * 10;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer
          cam={cam}
          frame={frame}
          milkyOpacity={0.74}
          showMoon={true}
          moonX={595}
          moonY={140}
          showSagittarius={true}
          sagPulse={horn1Spike * (1 - partB)}
          cloudOpacity={0.38}
        />
        <MidFarmlandLayer cam={cam} horizonY={868} variant={2} showDistantDishes={partB > 0.1} />

        {/* Part A Main (1.0x): Big Ear reflectors + twin feed horn beams */}
        <g opacity={1 - partB}>
          <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
            <BigEarTelescope x={360} y={892} s={0.92} frame={frame} buildingLit={true} signalHit={horn1Spike} />
            {/* Twin faint feed-horn sweep cones rising into sky */}
            <polygon points="270,835 160,340 275,340" fill={RED} opacity={0.07 + 0.12 * horn1Spike} />
            <polygon points="445,835 430,340 545,340" fill="#6f97c7" opacity={0.06} />
          </ParallaxLayer>

          {/* Near-main (1.15x): Thin red signal ring hitting ONLY Horn 1 then vanishing */}
          <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
            <SignalRingMotif
              frame={frame}
              startF={1605}
              endF={1762}
              startX={485}
              startY={248}
              endX={248}
              endY={760}
              startR={132}
              endR={42}
              rot={-22}
              maxOpacity={0.86}
            />
          </ParallaxLayer>
        </g>

        {/* Part B Main (1.0x): Steerable radio telescope dishes searching the same sky patch */}
        <g opacity={partB}>
          <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
            {[
              {x: 155, y: 896, s: 0.92, d: 0},
              {x: 375, y: 904, s: 1.12, d: 2},
              {x: 585, y: 892, s: 0.86, d: -2},
            ].map((dish, idx) => (
              <g key={idx} transform={`translate(${dish.x},${dish.y}) scale(${dish.s})`}>
                {/* Concrete pedestal & tower */}
                <path d="M-26,38 L-14,-48 L14,-48 L26,38 Z" fill="#0d192c" stroke="#355175" strokeWidth={2.6} />
                <rect x={-32} y={24} width={64} height={18} fill="#091221" stroke="#2d4566" strokeWidth={2} />
                {/* Rotating parabolic dish */}
                <g transform={`translate(0,-54) rotate(${dishSweep + dish.d})`}>
                  <path d="M-92,-24 Q0,48 92,-24" fill="none" stroke="#5c82b0" strokeWidth={6} strokeLinecap="round" />
                  <path d="M-88,-22 Q0,40 88,-22 L0,-14 Z" fill="#102038" stroke="#36557d" strokeWidth={2} />
                  {/* Feed horn tripod */}
                  <line x1={-46} y1={-6} x2={0} y2={-68} stroke="#4e7099" strokeWidth={2.4} />
                  <line x1={46} y1={-6} x2={0} y2={-68} stroke="#4e7099" strokeWidth={2.4} />
                  <line x1={0} y1={10} x2={0} y2={-68} stroke="#5d83b0" strokeWidth={2.4} />
                  <rect x={-7} y={-76} width={14} height={14} rx={2} fill="#1f3452" stroke="#7ea5d4" strokeWidth={2} />
                  <circle cx={0} cy={-78} r={3} fill={RED} opacity={0.75} />
                  {/* Faint search beam */}
                  <polygon points="-24,-78 24,-78 96,-480 -96,-480" fill="#739bc9" opacity={0.05} />
                </g>
              </g>
            ))}
          </ParallaxLayer>
        </g>

        {/* Foreground blurred field & drifting fog */}
        <ForegroundFieldLayer cam={cam} frame={frame} fogOpacity={0.22} fogY={825} grassHeight={1.0} />

        {/* Date Stamp */}
        <DateStamp
          line1={partB > 0.5 ? '1977 – PRESENT' : 'THE PROBLEM'}
          line2={partB > 0.5 ? 'DECADES OF SEARCHING' : 'TWO FEED HORNS · 3 MIN APART'}
        />

        {/* PART A HUD: Two Feed Horns Sweeping Diagram */}
        <g transform="translate(360,446)" opacity={1 - partB}>
          <rect x={-300} y={-212} width={600} height={424} rx={10} fill="#070f1f" fillOpacity={0.9} stroke="#3c5880" strokeWidth={3} />
          <rect x={-300} y={-212} width={600} height={46} rx={8} fill="#15243b" />
          <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} fill={CREAM} letterSpacing={2}>
            DUAL FEED HORN SKY SWEEP · 3 MIN GAP
          </text>

          {/* Sky drift track with moving star source */}
          <rect x={-264} y={-144} width={528} height={66} rx={6} fill="#040914" stroke="#284061" strokeWidth={2} />
          <line x1={-240} y1={-111} x2={240} y2={-111} stroke="#2c486e" strokeWidth={1.5} strokeDasharray="6 6" />
          {/* Horn 1 & Horn 2 beam target boxes */}
          <rect x={-136} y={-140} width={82} height={58} fill={RED} opacity={0.14 + 0.2 * horn1Spike} stroke={RED} strokeWidth={2} />
          <text x={-95} y={-90} textAnchor="middle" fontFamily={MONO} fontSize={14} fontWeight={700} fill={GOLD}>HORN 1</text>
          <rect x={54} y={-140} width={82} height={58} fill="#3f618a" opacity={0.14} stroke="#5d83b0" strokeWidth={2} />
          <text x={95} y={-90} textAnchor="middle" fontFamily={MONO} fontSize={14} fontWeight={700} fill="#9eb7d4">HORN 2</text>

          {/* Moving celestial source dot */}
          <g transform={`translate(${skyDrift},-118)`}>
            <circle r={12} fill={GOLD} opacity={0.25} />
            <circle r={5} fill={GOLD} />
          </g>

          {/* Trace 1: HORN 1 — sharp signal spike */}
          <g transform="translate(0,-12)">
            <text x={-258} y={-34} fontFamily={MONO} fontSize={19} fontWeight={700} fill={GOLD}>
              HORN 1 (22:16 EDT) — SIGNAL SPIKE
            </text>
            <rect x={-264} y={-22} width={528} height={82} rx={5} fill="#040a16" stroke="#2c4466" strokeWidth={1.8} />
            <path
              d="M-248,46 L-136,46 L-112,38 L-96,-12 L-80,38 L-56,46 L248,46"
              fill="none"
              stroke={RED}
              strokeWidth={4}
              strokeLinejoin="round"
              strokeDasharray={620}
              strokeDashoffset={620 * (1 - horn1Draw)}
            />
            <text x={156} y={24} fontFamily={MONO} fontSize={18} fontWeight={900} fill={RED} opacity={horn1Draw}>
              6EQUJ5 (30x)
            </text>
          </g>

          {/* Trace 2: HORN 2 — flat line */}
          <g transform="translate(0,112)">
            <text x={-258} y={-34} fontFamily={MONO} fontSize={19} fontWeight={700} fill="#9cb5d1">
              HORN 2 (22:19 EDT) — FLAT SILENCE
            </text>
            <rect x={-264} y={-22} width={528} height={82} rx={5} fill="#040a16" stroke="#2c4466" strokeWidth={1.8} />
            <line
              x1={-248}
              y1={28}
              x2={-248 + 496 * horn2Draw}
              y2={28}
              stroke="#7e9ec2"
              strokeWidth={3.5}
            />
            <text x={144} y={14} fontFamily={MONO} fontSize={18} fontWeight={700} fill="#8ca4bf" opacity={horn2Draw}>
              0 · NOTHING
            </text>
          </g>
        </g>

        {/* PART B HUD: Flipping Decades Calendar + Flatlines + Stamp "IT NEVER CAME BACK" */}
        <g opacity={partB}>
          {/* Archival flipping calendar page */}
          <g transform="translate(360,334)">
            <rect x={-172} y={-94} width={344} height={198} rx={10} fill="#02050c" opacity={0.7} transform="translate(8,10)" />
            <rect x={-172} y={-94} width={344} height={198} rx={8} fill={CREAM} />
            <rect x={-172} y={-94} width={344} height={46} rx={6} fill={RED} />
            {/* Binder rings */}
            {[-105, 0, 105].map((rx, i) => (
              <rect key={i} x={rx - 7} y={-106} width={14} height={24} rx={4} fill="#8a9db5" stroke="#182233" strokeWidth={2} />
            ))}
            <text x={0} y={-64} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} fill={CREAM} letterSpacing={3}>
              OBSERVATION LOG
            </text>
            <text
              x={0}
              y={46}
              textAnchor="middle"
              fontFamily={MONO}
              fontWeight={900}
              fontSize={96}
              fill="#141e2e"
              letterSpacing={4}
            >
              {years[yrIdx]}
            </text>
            {/* Subtle horizontal page-flip crease */}
            <line x1={-172} y1={14} x2={172} y2={14} stroke="#bdb39c" strokeWidth={2} opacity={0.5 + 0.4 * flipFrac} />
            <text x={0} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill="#5e6875" letterSpacing={2}>
              SAME SKY PATCH · 1420 MHz
            </text>
          </g>

          {/* Stacked flatlines readout */}
          <g transform="translate(360,548)">
            <rect x={-268} y={-76} width={536} height={152} rx={8} fill="#070f1f" fillOpacity={0.86} stroke="#334f73" strokeWidth={2.5} />
            {[
              {y: -44, lbl: '1977–1987'},
              {y: -12, lbl: '1988–1999'},
              {y: 20, lbl: '2000–2015'},
              {y: 52, lbl: '2016–2024'},
            ].map((row, idx) => (
              <g key={idx}>
                <text x={-246} y={row.y + 5} fontFamily={MONO} fontSize={17} fontWeight={700} fill="#8ea7c4">{row.lbl}</text>
                <line x1={-120} y1={row.y} x2={244} y2={row.y} stroke="#6c89ad" strokeWidth={2.5} />
              </g>
            ))}
          </g>

          {/* Stamp: IT NEVER CAME BACK */}
          <RedStampBanner
            x={360}
            y={696}
            text="IT NEVER CAME BACK"
            width={500}
            fontSize={34}
            rot={-2.4}
            opacity={stampOp}
            scale={stampScale}
          />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (1976-2337) THEORIES: three evidence cards appearing and each stamped
// "UNPROVEN" in red: (1) comet with hydrogen tail, (2) Earth interference /
// reflected transmitter, (3) hydrogen cloud flaring like a cosmic laser (magnetar flash).
// Stamp "NONE OF IT IS PROVEN".
// Camera: left-to-right drift (-46 -> +46), gentle downward tilt (-12 -> +14), push (-0.01 -> +0.08)
// ============================================================================
const TheoryCard = ({x, y, rot, opacity, title, line1, line2, stampOp, stampScale, children}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-304} y={-88} width={608} height={176} rx={8} fill="#02050c" opacity={0.72} transform="translate(8,10)" />
    <rect x={-304} y={-88} width={608} height={176} rx={7} fill={CREAM} stroke="#8f8672" strokeWidth={2} />
    {/* Dark header strip */}
    <rect x={-304} y={-88} width={608} height={40} rx={5} fill="#182336" />
    <text x={-284} y={-61} fontFamily={MONO} fontWeight={700} fontSize={21} fill={CREAM} letterSpacing={2}>
      {title}
    </text>

    {/* Left dark sky illustration viewport */}
    <rect x={-286} y={-36} width={166} height={110} rx={5} fill="#071020" stroke="#314a6b" strokeWidth={2} />
    <g transform="translate(-203,19)">{children}</g>

    {/* Right typewriter explanation */}
    <text x={-100} y={4} fontFamily={MONO} fontWeight={700} fontSize={22} fill="#1a2433">{line1}</text>
    <text x={-100} y={36} fontFamily={MONO} fontWeight={700} fontSize={21} fill="#3d4959">{line2}</text>

    {/* Bold red UNPROVEN stamp */}
    {stampOp > 0.01 && (
      <g transform={`translate(142,24) rotate(-12) scale(${stampScale})`} opacity={stampOp}>
        <rect x={-106} y={-24} width={212} height={48} rx={5} fill={CREAM} fillOpacity={0.82} stroke={RED} strokeWidth={5} />
        <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={RED} letterSpacing={4}>
          UNPROVEN
        </text>
      </g>
    )}
  </g>
);

const Scene5 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1976, 1986, 2327, 2337);
  const cam = makeCam(frame, 1976, 2337, -46, 46, -12, 14, -0.01, 0.08);

  // Cards enter synced to narration:
  // Comets (~f1980), Earth interference (~f2002), Cosmic laser (~f2058)
  const c1In = interpolate(frame, [1980, 2000], [0, 1], clamp);
  const c2In = interpolate(frame, [2012, 2032], [0, 1], clamp);
  const c3In = interpolate(frame, [2060, 2082], [0, 1], clamp);

  // Red "UNPROVEN" stamps slam down in crisp sequence right on "None of it is proven" (~f2190..2235)
  const s1Op = interpolate(frame, [2182, 2194], [0, 1], clamp);
  const s1Sc = interpolate(frame, [2182, 2194], [1.45, 1], clamp);
  const s2Op = interpolate(frame, [2194, 2206], [0, 1], clamp);
  const s2Sc = interpolate(frame, [2194, 2206], [1.45, 1], clamp);
  const s3Op = interpolate(frame, [2206, 2218], [0, 1], clamp);
  const s3Sc = interpolate(frame, [2206, 2218], [1.45, 1], clamp);

  const bannerOp = interpolate(frame, [2216, 2234], [0, 1], clamp);
  const bannerSc = interpolate(frame, [2216, 2234], [1.26, 1], clamp);

  const flarePulse = 0.78 + 0.22 * Math.sin(frame * 0.24);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer cam={cam} frame={frame} milkyOpacity={0.76} showMoon={false} cloudOpacity={0.36} />
        <MidFarmlandLayer cam={cam} horizonY={896} variant={3} />

        {/* Main layer (1.0x): Big Ear listening quietly below */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <BigEarTelescope x={360} y={928} s={0.84} frame={frame} buildingLit={true} />
        </ParallaxLayer>

        {/* Near-main (1.15x): Thin red signal ring motif descending in sky */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <SignalRingMotif
            frame={frame}
            startF={2004}
            endF={2175}
            startX={520}
            startY={185}
            endX={340}
            endY={760}
            startR={136}
            endR={46}
            rot={-16}
            maxOpacity={0.74}
          />
        </ParallaxLayer>

        {/* Foreground blurred silhouettes + drifting fog & motes */}
        <ForegroundFieldLayer cam={cam} frame={frame} fogOpacity={0.21} fogY={855} grassHeight={0.94} />

        {/* Date Stamp */}
        <DateStamp line1="THEORIES · 1977–2024" line2="PROPOSED EXPLANATIONS" />

        {/* Card 1: Comet with hydrogen tail */}
        <TheoryCard
          x={360 - (1 - c1In) * 40}
          y={282}
          rot={-1.1}
          opacity={c1In}
          title="HYPOTHESIS 01 · COMET"
          line1="HYDROGEN GAS CLOUD"
          line2="AROUND PASSING COMET"
          stampOp={s1Op}
          stampScale={s1Sc}
        >
          {/* Comet + sweeping pale blue-white hydrogen tail */}
          <path d="M-46,24 Q-8,4 62,-32 L68,-6 Q0,18 -42,32 Z" fill="#8cbcf0" opacity={0.34} />
          <path d="M-44,24 Q-4,8 52,-20 L54,-10 Q-2,14 -42,28 Z" fill="#d9ecff" opacity={0.58} />
          <circle cx={-44} cy={26} r={18} fill="#7fb5f0" opacity={0.24} />
          <circle cx={-44} cy={26} r={7.5} fill={CREAM} />
          <circle cx={38} cy={-26} r={1.6} fill={CREAM} opacity={0.8} />
          <circle cx={-56} cy={-24} r={1.4} fill={CREAM} opacity={0.65} />
        </TheoryCard>

        {/* Card 2: Earth interference / reflected transmitter */}
        <TheoryCard
          x={360 + (1 - c2In) * 40}
          y={484}
          rot={0.9}
          opacity={c2In}
          title="HYPOTHESIS 02 · EARTH"
          line1="TERRESTRIAL SIGNAL OR"
          line2="REFLECTED TRANSMITTER"
          stampOp={s2Op}
          stampScale={s2Sc}
        >
          {/* Curved Earth limb + reflected radio wave from orbiting transmitter */}
          <path d="M-76,44 Q0,16 76,44 L76,52 L-76,52 Z" fill="#183254" stroke="#5c87bd" strokeWidth={2} />
          {/* Orbiting satellite / transmitter */}
          <g transform="translate(0,-30)">
            <rect x={-7} y={-6} width={14} height={12} fill="#9eb8d6" />
            <rect x={-26} y={-4} width={16} height={8} fill="#365c8a" stroke="#7aa3d1" strokeWidth={1.2} />
            <rect x={10} y={-4} width={16} height={8} fill="#365c8a" stroke="#7aa3d1" strokeWidth={1.2} />
          </g>
          {/* Jagged bounce beam */}
          <polyline
            points="-46,34 0,-18 46,34"
            fill="none"
            stroke={RED}
            strokeWidth={2.4}
            strokeDasharray="5 4"
            opacity={0.9}
          />
          <circle cx={-46} cy={32} r={4} fill={GOLD} />
          <circle cx={46} cy={32} r={4} fill={GOLD} />
        </TheoryCard>

        {/* Card 3: Hydrogen cloud flaring like a cosmic laser (magnetar flash) */}
        <TheoryCard
          x={360 - (1 - c3In) * 40}
          y={686}
          rot={-0.8}
          opacity={c3In}
          title="HYPOTHESIS 03 · COSMIC LASER"
          line1="COLD HYDROGEN CLOUD"
          line2="MAGNETAR MASER FLARE"
          stampOp={s3Op}
          stampScale={s3Sc}
        >
          {/* Magnetar star on left firing flare into cold hydrogen cloud */}
          <ellipse cx={16} cy={0} rx={36} ry={22} fill="#6c9bd1" opacity={0.32} />
          <ellipse cx={18} cy={2} rx={22} ry={13} fill="#b8d8fc" opacity={0.36} />
          {/* Magnetar flash burst */}
          <circle cx={-50} cy={0} r={18 * flarePulse} fill={GOLD} opacity={0.28} />
          <circle cx={-50} cy={0} r={7} fill="#ffffff" />
          {/* Trigger ray & narrow amplified red maser beam */}
          <line x1={-44} y1={0} x2={-12} y2={0} stroke={GOLD} strokeWidth={2.5} opacity={0.85} />
          <line x1={14} y1={0} x2={76} y2={0} stroke={RED} strokeWidth={5.5} opacity={0.32 * flarePulse} />
          <line x1={14} y1={0} x2={76} y2={0} stroke="#ff5c6a" strokeWidth={2.2} opacity={0.95} />
        </TheoryCard>

        {/* Stamp: NONE OF IT IS PROVEN */}
        <RedStampBanner
          x={360}
          y={868}
          text="NONE OF IT IS PROVEN"
          width={530}
          fontSize={33}
          rot={-1.8}
          opacity={bannerOp}
          scale={bannerSc}
        />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (2327-2595) CLOSING: lone telescope under huge Milky Way, one last
// faint red ring fading to nothing, three question cards "NATURAL FLASH?" /
// "INTERFERENCE?" / "A SINGLE PING?", end title card THE SIGNAL held to final
// frame with "THAT SILENCE IS THE MYSTERY".
// Camera: haunting slow pull-back dolly-out (+0.09 -> -0.02), right-to-left drift (+44 -> -44), upward reveal (+14 -> -16)
// ============================================================================
const Scene6 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2327, 2337], [0, 1], clamp);
  const cam = makeCam(frame, 2327, 2595, 44, -44, 14, -16, 0.09, -0.02);

  // Three question cards appear early in Beat 6, then fade out cleanly before title card
  const qOut = interpolate(frame, [2436, 2460], [1, 0], clamp);
  const q1Op = interpolate(frame, [2332, 2348], [0, 1], clamp) * qOut;
  const q2Op = interpolate(frame, [2350, 2366], [0, 1], clamp) * qOut;
  const q3Op = interpolate(frame, [2368, 2386], [0, 1], clamp) * qOut;

  // End title card: THE SIGNAL + THAT SILENCE IS THE MYSTERY held solidly to frame 2595
  const titleIn = interpolate(frame, [2460, 2484], [0, 1], clamp);
  const titleScale = interpolate(frame, [2460, 2488], [1.28, 1], clamp);
  const subIn = interpolate(frame, [2484, 2506], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SceneDefs />
        <FarSkyLayer
          cam={cam}
          frame={frame}
          milkyOpacity={1.0}
          showMoon={false}
          showSagittarius={true}
          sagPulse={fadeWin(frame, 2345, 2390, 2435, 2475) * 0.6}
          cloudOpacity={0.32}
        />
        <MidFarmlandLayer cam={cam} horizonY={874} variant={1} />

        {/* Main layer (1.0x): Lone Big Ear telescope standing quietly under huge Milky Way */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <BigEarTelescope x={360} y={896} s={0.94} frame={frame} tilt={-2} buildingLit={true} />
        </ParallaxLayer>

        {/* Near-main (1.15x): One last faint red radio-wave ring fading to nothing */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <SignalRingMotif
            frame={frame}
            startF={2342}
            endF={2486}
            startX={505}
            startY={232}
            endX={348}
            endY={730}
            startR={144}
            endR={56}
            rot={-19}
            maxOpacity={0.56}
          />
        </ParallaxLayer>

        {/* Foreground blurred silhouettes + slow drifting closing fog & star motes */}
        <ForegroundFieldLayer cam={cam} frame={frame} fogOpacity={0.22} fogY={830} grassHeight={1.05} />

        {/* Three Question Cards: NATURAL FLASH? / INTERFERENCE? / A SINGLE PING? */}
        <g transform="translate(232,262) rotate(-2.2)" opacity={q1Op}>
          <rect x={-188} y={-40} width={376} height={80} rx={7} fill="#02050c" opacity={0.7} transform="translate(6,8)" />
          <rect x={-188} y={-40} width={376} height={80} rx={6} fill={CREAM} stroke="#8f8672" strokeWidth={2} />
          <rect x={-188} y={-40} width={14} height={80} fill="#1b2a42" />
          <text x={8} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill="#141e2e" letterSpacing={2}>
            NATURAL FLASH?
          </text>
        </g>

        <g transform="translate(486,386) rotate(1.9)" opacity={q2Op}>
          <rect x={-184} y={-40} width={368} height={80} rx={7} fill="#02050c" opacity={0.7} transform="translate(6,8)" />
          <rect x={-184} y={-40} width={368} height={80} rx={6} fill={CREAM} stroke="#8f8672" strokeWidth={2} />
          <rect x={-184} y={-40} width={14} height={80} fill="#1b2a42" />
          <text x={8} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill="#141e2e" letterSpacing={2}>
            INTERFERENCE?
          </text>
        </g>

        <g transform="translate(360,514) rotate(-1.2)" opacity={q3Op}>
          <rect x={-216} y={-44} width={432} height={88} rx={7} fill="#02050c" opacity={0.74} transform="translate(6,8)" />
          <rect x={-216} y={-44} width={432} height={88} rx={6} fill="#0e1628" stroke={RED} strokeWidth={4} />
          <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={GOLD} letterSpacing={3}>
            A SINGLE PING?
          </text>
        </g>

        <Grain frame={frame} />
      </svg>

      {/* End Title Card: THE SIGNAL typewriter stamp style + THAT SILENCE IS THE MYSTERY */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 196}}>
        <div
          style={{
            opacity: titleIn,
            transform: `scale(${titleScale})`,
            padding: '18px 34px 16px 34px',
            border: `4px solid ${RED}`,
            borderRadius: 8,
            backgroundColor: 'rgba(6, 11, 22, 0.72)',
            boxShadow: '0 14px 40px rgba(0,0,0,0.82)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 20,
              letterSpacing: 5,
              color: CREAM,
              marginBottom: 8,
              opacity: 0.85,
            }}
          >
            NIGHT FILE · OHIO · 1977
          </div>
          <div
            style={{
              fontFamily: MONO,
              fontWeight: 900,
              fontSize: 78,
              letterSpacing: 5,
              color: GOLD,
              whiteSpace: 'nowrap',
              lineHeight: 1.02,
              textShadow: '0 0 34px rgba(255,210,31,0.48), 0 6px 0 rgba(0,0,0,0.9)',
            }}
          >
            THE SIGNAL
          </div>
        </div>

        <div
          style={{
            opacity: subIn,
            marginTop: 22,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 28,
            letterSpacing: 3.5,
            color: CREAM,
            textAlign: 'center',
            textShadow: '0 3px 0 rgba(0,0,0,0.95)',
          }}
        >
          THAT SILENCE IS THE MYSTERY
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Word-by-word captions (matching reference approach exactly)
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

export const ZelvaWow = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-wow.mp3')} />
      {frame < 445 && <Scene1 />}
      {frame >= 430 && frame < 821 && <Scene2 />}
      {frame >= 806 && frame < 1592 && <Scene3 />}
      {frame >= 1577 && frame < 1991 && <Scene4 />}
      {frame >= 1976 && frame < 2342 && <Scene5 />}
      {frame >= 2327 && <Scene6 />}
      <Captions />
    </AbsoluteFill>
  );
};
