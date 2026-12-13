import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {DATA} from './data';

const STAGE_W = 1280;
const STAGE_H = 720;
const BLEED_X = 200;
const BLEED_Y = 140;
const SVG_W = STAGE_W + BLEED_X * 2;
const SVG_H = STAGE_H + BLEED_Y * 2;
const VIEWBOX = `${-BLEED_X} ${-BLEED_Y} ${SVG_W} ${SVG_H}`;
const FADE_FRAMES = 10;

const PARALLAX = {
  far: 0.15,
  mid: 0.45,
  main: 1.0,
  fg: 1.7,
  fog: 1.9,
};

// Deterministic PRNG (mulberry32)
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateStars(seed, count, maxY = 360) {
  const rng = createRng(seed);
  return Array.from({length: count}, () => ({
    x: -160 + rng() * (STAGE_W + 320),
    y: -90 + rng() * (maxY + 90),
    r: 0.7 + rng() * 1.6,
    baseOpacity: 0.28 + rng() * 0.62,
    phase: rng() * Math.PI * 2,
    speed: 0.02 + rng() * 0.03,
  }));
}

function generateDust(seed, count) {
  const rng = createRng(seed);
  return Array.from({length: count}, () => ({
    x: -140 + rng() * (STAGE_W + 280),
    y: -40 + rng() * (STAGE_H + 80),
    r: 1.0 + rng() * 2.3,
    vx: 0.25 + rng() * 0.5,
    vy: -0.16 + rng() * 0.32,
    alpha: 0.15 + rng() * 0.36,
    phase: rng() * Math.PI * 2,
    amber: rng() > 0.78,
  }));
}

// Continuous smooth camera motion per scene.cam, varied direction by sceneIndex
function getCameraState(cam, sceneIndex, progress) {
  const p = 0.78 * progress + 0.22 * (0.5 - 0.5 * Math.cos(Math.PI * progress));
  const dir = sceneIndex % 2 === 0 ? 1 : -1;
  const alt = sceneIndex % 3 === 0 ? 1 : -1;

  if (cam === 'push') {
    return {
      dx: interpolate(p, [0, 1], [-18 * dir, 18 * dir]),
      dy: interpolate(p, [0, 1], [-8 * alt, 10 * alt]),
      zoom: interpolate(p, [0, 1], [0.0, 0.14]),
    };
  }
  if (cam === 'track') {
    return {
      dx: interpolate(p, [0, 1], [54 * dir, -54 * dir]),
      dy: interpolate(p, [0, 1], [5 * alt, -5 * alt]),
      zoom: interpolate(p, [0, 1], [0.02, 0.06]),
    };
  }
  if (cam === 'crane') {
    return {
      dx: interpolate(p, [0, 1], [-26 * dir, 26 * dir]),
      dy: interpolate(p, [0, 1], [24, -22]),
      zoom: interpolate(p, [0, 1], [0.0, 0.11]),
    };
  }
  // 'orbit': smooth curved pan + zoom
  return {
    dx: interpolate(p, [0, 1], [-36 * dir, 36 * dir]),
    dy: Math.sin(p * Math.PI) * 16 * alt - 4,
    zoom: interpolate(p, [0, 1], [0.01, 0.11]),
  };
}

function getLayerTransform(camState, factor) {
  const tx = camState.dx * factor;
  const ty = camState.dy * factor;
  const scaleFactor = 0.25 + 0.75 * Math.min(factor, 1.6);
  const scale = 1 + camState.zoom * scaleFactor;
  return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
}

const ParallaxLayer = ({camState, factor, blur = 0, opacity = 1, zIndex = 1, children}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex,
      opacity,
      transform: getLayerTransform(camState, factor),
      transformOrigin: '640px 285px',
      filter: blur > 0 ? `blur(${blur}px)` : undefined,
      pointerEvents: 'none',
      willChange: 'transform',
    }}
  >
    <svg
      width={SVG_W}
      height={SVG_H}
      viewBox={VIEWBOX}
      style={{
        position: 'absolute',
        left: -BLEED_X,
        top: -BLEED_Y,
        overflow: 'visible',
      }}
    >
      {children}
    </svg>
  </div>
);

// Front atmospheric fog/mist + deterministic floating dust (~1.9x parallax, in front of subject)
const AtmosphereLayer = ({camState, localFrame, seed, intensity = 1, tint = 'silver'}) => {
  const motes = React.useMemo(() => generateDust(seed, 32), [seed]);
  const driftA = ((localFrame * 1.35) % 900) - 450;
  const driftB = -(((localFrame * 0.9) % 820) - 410);
  const mistIdA = `mist-a-${seed}`;
  const mistIdB = `mist-b-${seed}`;
  const mistRgb = tint === 'amber' ? '238, 222, 194' : '226, 232, 240';

  return (
    <ParallaxLayer camState={camState} factor={PARALLAX.fog} zIndex={5}>
      <defs>
        <radialGradient id={mistIdA} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(${mistRgb}, ${(0.21 * intensity).toFixed(3)})`} />
          <stop offset="56%" stopColor={`rgba(${mistRgb}, ${(0.08 * intensity).toFixed(3)})`} />
          <stop offset="100%" stopColor={`rgba(${mistRgb}, 0)`} />
        </radialGradient>
        <radialGradient id={mistIdB} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(240, 244, 250, ${(0.16 * intensity).toFixed(3)})`} />
          <stop offset="60%" stopColor={`rgba(240, 244, 250, ${(0.05 * intensity).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(240, 244, 250, 0)" />
        </radialGradient>
      </defs>

      <g transform={`translate(${driftA.toFixed(1)}, 0)`}>
        <ellipse cx="400" cy="410" rx="580" ry="150" fill={`url(#${mistIdA})`} />
        <ellipse cx="1180" cy="340" rx="520" ry="135" fill={`url(#${mistIdA})`} />
      </g>
      <g transform={`translate(${driftB.toFixed(1)}, 0)`}>
        <ellipse cx="760" cy="230" rx="540" ry="125" fill={`url(#${mistIdB})`} />
        <ellipse cx="110" cy="495" rx="460" ry="135" fill={`url(#${mistIdB})`} />
      </g>

      {motes.map((m, idx) => {
        const px = ((m.x + localFrame * m.vx + 1600) % 1600) - 160;
        const py = m.y + Math.sin(localFrame * 0.025 + m.phase) * 14 + localFrame * m.vy * 0.22;
        const soft = 0.65 + 0.35 * Math.sin(localFrame * 0.045 + m.phase);
        const fill = m.amber
          ? `rgba(240, 194, 118, ${(m.alpha * soft * intensity).toFixed(3)})`
          : `rgba(236, 240, 246, ${(m.alpha * soft * intensity).toFixed(3)})`;
        return <circle key={idx} cx={px} cy={py} r={m.r} fill={fill} />;
      })}
    </ParallaxLayer>
  );
};

// Shared FAR layer (0.15x) for outdoor night scenes
const NightSkyFar = ({
  camState,
  localFrame,
  seed,
  moonX = 285,
  moonY = 148,
  moonR = 38,
  hillPath = 'M -200 415 Q 160 355 480 398 T 1040 375 T 1480 405 L 1480 860 L -200 860 Z',
}) => {
  const stars = React.useMemo(() => generateStars(seed, 48, 340), [seed]);
  const skyId = `nsky-${seed}`;
  const moonId = `nmoon-${seed}`;

  return (
    <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#050608" />
          <stop offset="50%" stopColor="#131720" />
          <stop offset="84%" stopColor="#272d39" />
          <stop offset="100%" stopColor="#161921" />
        </linearGradient>
        <radialGradient id={moonId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(244,238,224,0.86)" />
          <stop offset="28%" stopColor="rgba(216,222,232,0.32)" />
          <stop offset="70%" stopColor="rgba(160,170,185,0.06)" />
          <stop offset="100%" stopColor="rgba(160,170,185,0)" />
        </radialGradient>
      </defs>
      <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#${skyId})`} />
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill="#ece6d8"
          opacity={s.baseOpacity * (0.76 + 0.24 * Math.sin(localFrame * s.speed + s.phase))}
        />
      ))}
      <circle cx={moonX} cy={moonY} r={moonR * 4.4} fill={`url(#${moonId})`} />
      <circle cx={moonX} cy={moonY} r={moonR} fill="#eee8d8" />
      <circle cx={moonX - moonR * 0.25} cy={moonY - moonR * 0.2} r={moonR * 0.24} fill="rgba(130,136,146,0.22)" />
      <circle cx={moonX + moonR * 0.28} cy={moonY + moonR * 0.22} r={moonR * 0.28} fill="rgba(130,136,146,0.16)" />
      <path d={hillPath} fill="#14171f" />
    </ParallaxLayer>
  );
};

// Shared FAR layer (0.15x) for dark indoor/archive scenes
const ArchiveRoomFar = ({camState, seed, blindsMode = 'slanted', cx = '48%', cy = '36%'}) => {
  const bgId = `arch-bg-${seed}`;
  return (
    <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
      <defs>
        <radialGradient id={bgId} cx={cx} cy={cy} r="74%">
          <stop offset="0%" stopColor="#262a33" />
          <stop offset="56%" stopColor="#12151b" />
          <stop offset="100%" stopColor="#050608" />
        </radialGradient>
      </defs>
      <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#${bgId})`} />
      {blindsMode === 'slanted' &&
        [-60, 40, 140, 240, 340, 440, 540].map((y, idx) => (
          <polygon
            key={idx}
            points={`-200,${y} 1480,${y - 170} 1480,${y - 125} -200,${y + 45}`}
            fill="rgba(235,230,218,0.036)"
          />
        ))}
      {blindsMode === 'right' &&
        [36, 88, 140, 192, 244, 296, 348].map((y) => (
          <rect key={y} x="720" y={y} width="540" height="22" fill="rgba(220,226,238,0.048)" />
        ))}
      {blindsMode === 'grid' &&
        Array.from({length: 14}, (_, i) => -120 + i * 110).map((x) => (
          <line key={x} x1={x} y1={-140} x2={x} y2={860} stroke="rgba(225,232,244,0.03)" strokeWidth="2" />
        ))}
    </ParallaxLayer>
  );
};

// Shared FOREGROUND layer (1.7x, blurred) with scene-appropriate silhouette framing
const ForegroundFrame = ({camState, variant}) => (
  <ParallaxLayer camState={camState} factor={PARALLAX.fg} blur={6} zIndex={4}>
    {variant === 'bushes' && (
      <>
        <path d="M -200 320 C -85 335 45 365 148 445 C 215 495 245 570 285 860 L -200 860 Z" fill="#06080b" />
        <circle cx="90" cy="455" r="78" fill="#080a0e" />
        <path d="M 1480 295 C 1350 320 1220 365 1125 455 C 1065 510 1035 585 995 860 L 1480 860 Z" fill="#06080b" />
        <circle cx="1185" cy="450" r="82" fill="#080a0e" />
        <path d="M -200 -80 Q 15 15 170 72 L 155 96 Q 0 42 -200 -24 Z" fill="#06070a" />
      </>
    )}
    {variant === 'branches' && (
      <>
        <path d="M -200 -90 Q 40 -10 245 95 L 235 112 Q 55 32 -200 -40 Z" fill="#050608" />
        <ellipse cx="135" cy="52" rx="95" ry="44" fill="#06070a" />
        <path d="M 1480 -80 Q 1230 10 1015 108 L 1028 124 Q 1235 45 1480 -30 Z" fill="#050608" />
        <ellipse cx="1145" cy="58" rx="108" ry="48" fill="#06070a" />
        <ellipse cx="35" cy="610" rx="170" ry="88" fill="#06070a" />
        <ellipse cx="1265" cy="625" rx="195" ry="95" fill="#06070a" />
      </>
    )}
    {variant === 'deskLamp' && (
      <>
        <path d="M -200 -140 L 210 -140 L 145 95 C 45 125 -85 105 -200 45 Z" fill="#07080b" />
        <path d="M 1045 505 L 1480 430 L 1480 860 L 965 860 Z" fill="#090b0f" />
        <rect x="-120" y="545" width="320" height="34" rx="14" transform="rotate(-18 40 562)" fill="#0a0c10" />
      </>
    )}
    {variant === 'deskRight' && (
      <>
        <path d="M -200 395 L 145 455 L 95 860 L -200 860 Z" fill="#07080b" />
        <path d="M 1055 -140 L 1480 -140 L 1480 90 C 1320 115 1170 85 1055 -140 Z" fill="#07080b" />
        <ellipse cx="1290" cy="645" rx="180" ry="88" fill="#07080b" />
      </>
    )}
    {variant === 'doorframe' && (
      <>
        <rect x="-200" y="-140" width="320" height="1000" fill="#06070a" />
        <rect x="112" y="-140" width="14" height="1000" fill="#181b22" />
        <path d="M 1180 -140 L 1480 -140 L 1480 860 L 1145 860 C 1185 520 1195 220 1180 -140 Z" fill="#06070a" />
      </>
    )}
    {variant === 'labHood' && (
      <>
        <path d="M -200 -140 L 1480 -140 L 1480 -20 L 1180 65 L 1060 -20 L 220 -20 L 100 65 L -200 -20 Z" fill="#06080c" />
        <rect x="-200" y="420" width="290" height="440" rx="12" fill="#06080b" />
        <path d="M 1175 430 L 1480 390 L 1480 860 L 1120 860 Z" fill="#06080b" />
      </>
    )}
    {variant === 'gallery' && (
      <>
        <rect x="-200" y="-140" width="295" height="1000" fill="#06070a" />
        <rect x="1185" y="-140" width="295" height="1000" fill="#06070a" />
        <rect x="-200" y="570" width="1680" height="290" fill="#050608" opacity="0.72" />
      </>
    )}
  </ParallaxLayer>
);

// ============================================================================
// 1. DOORSTEP — Large front door + amber porch lamp + generic male silhouette knocking from behind
// ============================================================================
const DoorstepScene = ({camState, localFrame, seed}) => {
  const glow = 0.96 + 0.04 * Math.sin(localFrame * 0.06);
  const knock = Math.sin(localFrame * 0.14) * 3.5;

  return (
    <>
      <NightSkyFar camState={camState} localFrame={localFrame} seed={seed} moonX={165} moonY={120} moonR={32} />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <rect x="210" y="-120" width="860" height="680" fill="#1c2028" stroke="#424957" strokeWidth="3" />
        {Array.from({length: 22}, (_, i) => -90 + i * 28).map((y) => (
          <line key={y} x1="210" y1={y} x2="1070" y2={y} stroke="rgba(220,226,236,0.07)" strokeWidth="2" />
        ))}
        <polygon points="150,24 1130,24 1085,78 195,78" fill="#0d0f14" stroke="#606878" strokeWidth="2.5" />
        <rect x="235" y="78" width="28" height="450" fill="#2c313c" stroke="#626a7a" strokeWidth="2" />
        <rect x="1017" y="78" width="28" height="450" fill="#2c313c" stroke="#626a7a" strokeWidth="2" />
        <rect x="308" y="142" width="128" height="172" fill="#141820" stroke="#5c6474" strokeWidth="6" />
        <line x1="372" y1="142" x2="372" y2="314" stroke="#434a58" strokeWidth="4" />
        <line x1="308" y1="228" x2="436" y2="228" stroke="#434a58" strokeWidth="4" />
        <polygon points="314,148 366,148 314,220" fill="rgba(218,226,240,0.09)" />
        <rect x="150" y="472" width="980" height="280" fill="#14171d" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <radialGradient id={`ds-glow-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(255,222,145,${(0.92 * glow).toFixed(3)})`} />
            <stop offset="24%" stopColor={`rgba(235,162,62,${(0.5 * glow).toFixed(3)})`} />
            <stop offset="60%" stopColor={`rgba(212,130,38,${(0.16 * glow).toFixed(3)})`} />
            <stop offset="100%" stopColor="rgba(212,130,38,0)" />
          </radialGradient>
          <linearGradient id={`ds-door-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#262a33" />
            <stop offset="65%" stopColor="#353b47" />
            <stop offset="100%" stopColor="#4c473e" />
          </linearGradient>
        </defs>

        {/* Large front door */}
        <g transform="translate(556, 94)">
          <rect x="-14" y="-14" width="272" height="392" fill="#3a404d" stroke="#7c8494" strokeWidth="3" />
          <rect x="0" y="0" width="244" height="378" fill={`url(#ds-door-${seed})`} stroke="#8e94a0" strokeWidth="2.5" />
          <rect x="34" y="28" width="176" height="94" fill="#232832" stroke="#7b8290" strokeWidth="3" />
          <line x1="92" y1="28" x2="92" y2="122" stroke="#5c6372" strokeWidth="2.5" />
          <line x1="152" y1="28" x2="152" y2="122" stroke="#5c6372" strokeWidth="2.5" />
          <rect x="34" y="148" width="76" height="86" fill="#272c36" stroke="#646c7a" strokeWidth="2.5" />
          <rect x="134" y="148" width="76" height="86" fill="#272c36" stroke="#646c7a" strokeWidth="2.5" />
          <rect x="34" y="256" width="76" height="92" fill="#252933" stroke="#646c7a" strokeWidth="2.5" />
          <rect x="134" y="256" width="76" height="92" fill="#252933" stroke="#646c7a" strokeWidth="2.5" />
          <circle cx="28" cy="212" r="9" fill="#e2ab54" stroke="#fce2a8" strokeWidth="2" />
        </g>

        {/* Glowing amber porch lantern */}
        <g transform="translate(866, 170)">
          <circle cx="0" cy="18" r="245" fill={`url(#ds-glow-${seed})`} />
          <rect x="-12" y="-22" width="24" height="34" rx="3" fill="#20242c" stroke="#757d8c" strokeWidth="2" />
          <polygon points="-24,6 0,-18 24,6" fill="#181b22" stroke="#9ea5b2" strokeWidth="2" />
          <polygon points="-18,6 18,6 13,44 -13,44" fill="#f5c060" stroke="#fff0c6" strokeWidth="2" />
          <circle cx="0" cy="24" r="9" fill="#fff7dc" opacity={glow.toFixed(2)} />
          <polygon points="-14,44 14,44 0,58" fill="#1b1f27" />
        </g>

        {/* Porch steps */}
        <rect x="425" y="468" width="465" height="22" fill="#3a404c" stroke="#7d8492" strokeWidth="2" />
        <rect x="385" y="490" width="545" height="26" fill="#2c313b" stroke="#646c7a" strokeWidth="2" />
        <ellipse cx="735" cy="478" rx="190" ry="24" fill="rgba(235,168,72,0.22)" />

        {/* Generic male silhouette from behind knocking on the door */}
        <g transform="translate(554, 370)">
          <ellipse cx="32" cy="120" rx="76" ry="18" fill="rgba(0,0,0,0.65)" />
          <path d="M -32 60 L -36 128 L -10 128 L -6 60 Z" fill="#0d0f14" />
          <path d="M 10 60 L 16 128 L 42 128 L 36 60 Z" fill="#0d0f14" />
          <path
            d="M -72 -52 C -66 -88 -36 -104 0 -106 C 36 -104 68 -86 76 -48 L 64 72 L -60 72 Z"
            fill="#101218"
            stroke="rgba(220,224,232,0.2)"
            strokeWidth="2"
          />
          {/* Raised knocking right arm */}
          <path
            d={`M 54 -66 C 84 -78 106 -102 ${(118 + knock).toFixed(1)} -122 L ${(132 + knock).toFixed(1)} -108 C 110 -80 86 -52 56 -40 Z`}
            fill="#101218"
          />
          <circle cx={(126 + knock).toFixed(1)} cy="-118" r="11" fill="#12151c" stroke="rgba(246,196,108,0.75)" strokeWidth="2" />
          {/* Left arm */}
          <path d="M -70 -46 C -84 -10 -80 26 -64 56 L -44 50 C -54 22 -56 -6 -50 -36 Z" fill="#0d0f14" />
          {/* Short-haired male head silhouette from behind (faceless) */}
          <path
            d="M -32 -144 C -34 -176 -18 -194 2 -194 C 22 -194 38 -176 36 -144 C 35 -122 24 -106 2 -106 C -20 -106 -30 -122 -32 -144 Z"
            fill="#0f1116"
          />
          {/* Amber rim light facing lantern */}
          <path
            d="M 10 -192 C 30 -186 40 -166 37 -138 C 35 -120 26 -108 20 -104 C 46 -98 66 -82 74 -52 L 65 62"
            fill="none"
            stroke="rgba(246,196,108,0.82)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="bushes" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.0} tint="amber" />
    </>
  );
};

// ============================================================================
// 2 & 3. PORTRAIT (Female: Marlene Warren) & PORTRAIT MAN (Male: Sheila Keen)
// ============================================================================
const PortraitCardScene = ({camState, localFrame, seed, gender}) => {
  const isFemale = gender === 'female';
  const tilt = isFemale ? -3.2 : 3.0;
  const captionText = isFemale ? 'MARLENE WARREN — 40' : 'SHEILA KEEN — 27';
  const lampX = isFemale ? '28%' : '72%';

  return (
    <>
      <ArchiveRoomFar camState={camState} seed={seed} blindsMode="slanted" cx={isFemale ? '44%' : '56%'} />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`pt-lamp-${seed}`} cx={lampX} cy="18%" r="65%">
            <stop offset="0%" stopColor="rgba(228,166,76,0.28)" />
            <stop offset="50%" stopColor="rgba(218,175,112,0.08)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        <rect x="60" y="-20" width="1160" height="720" rx="8" fill="#17191f" stroke="#2d313b" strokeWidth="6" />
        <g opacity="0.46" transform="translate(160, 115) rotate(-7)">
          <rect x="0" y="0" width="235" height="295" rx="3" fill="#252830" stroke="#454a56" strokeWidth="2" />
          <line x1="28" y1="54" x2="205" y2="54" stroke="#5c6270" strokeWidth="3" />
          <line x1="28" y1="86" x2="178" y2="86" stroke="#454b57" strokeWidth="2" />
          <line x1="28" y1="114" x2="195" y2="114" stroke="#454b57" strokeWidth="2" />
        </g>
        <g opacity="0.42" transform="translate(910, 130) rotate(6)">
          <rect x="0" y="0" width="230" height="290" rx="3" fill="#23262e" stroke="#424752" strokeWidth="2" />
          <line x1="28" y1="58" x2="200" y2="58" stroke="#5a606e" strokeWidth="3" />
          <line x1="28" y1="90" x2="175" y2="90" stroke="#444955" strokeWidth="2" />
        </g>
        <line x1="275" y1="145" x2="640" y2="100" stroke="rgba(215,165,92,0.28)" strokeWidth="2" strokeDasharray="6 4" />
        <line x1="640" y1="100" x2="1010" y2="165" stroke="rgba(215,165,92,0.24)" strokeWidth="2" strokeDasharray="6 4" />
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#pt-lamp-${seed})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`pt-paper-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5eedc" />
            <stop offset="55%" stopColor="#e6dcc6" />
            <stop offset="100%" stopColor="#cfc3a8" />
          </linearGradient>
          <radialGradient id={`pt-photo-${seed}`} cx="46%" cy="38%" r="68%">
            <stop offset="0%" stopColor="#6c717a" />
            <stop offset="58%" stopColor="#2f333b" />
            <stop offset="100%" stopColor="#14161b" />
          </radialGradient>
          <linearGradient id={`pt-clip-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5b616c" />
            <stop offset="45%" stopColor="#e5e0d2" />
            <stop offset="100%" stopColor="#3c414a" />
          </linearGradient>
          <filter id={`pt-shadow-${seed}`} x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="12" dy="18" stdDeviation="14" floodColor="#000000" floodOpacity="0.78" />
          </filter>
          <clipPath id={`pt-aperture-${seed}`}>
            <rect x="-190" y="-150" width="380" height="254" />
          </clipPath>
        </defs>

        <g transform={`translate(640, 294) scale(0.92) rotate(${tilt})`} filter={`url(#pt-shadow-${seed})`}>
          <rect x="-238" y="-182" width="476" height="376" rx="4" fill="#c9beaa" transform={`rotate(${-tilt * 0.8})`} opacity="0.72" />
          <rect x="-232" y="-190" width="464" height="386" rx="4" fill={`url(#pt-paper-${seed})`} stroke="#fff7e6" strokeWidth="2" />
          <rect x="-214" y="-172" width="428" height="350" fill="none" stroke="rgba(45,42,36,0.22)" strokeWidth="1.5" />
          <rect x="-192" y="-152" width="384" height="258" fill={`url(#pt-photo-${seed})`} stroke="#23252a" strokeWidth="3" />

          <g clipPath={`url(#pt-aperture-${seed})`}>
            <ellipse cx="0" cy="-26" rx="145" ry="118" fill="rgba(235,230,216,0.16)" />
            {isFemale ? (
              <>
                {/* Generic female silhouette: graceful shoulders & shoulder-length hair contour, faceless */}
                <path
                  d="M -138 112 C -130 58 -96 32 -44 22 L -20 12 L 20 12 L 44 22 C 96 32 130 58 138 112 Z"
                  fill="#121418"
                  stroke="rgba(226,222,212,0.42)"
                  strokeWidth="2"
                />
                <path d="M -22 18 Q 0 42 22 18" fill="none" stroke="rgba(218,212,200,0.32)" strokeWidth="2.2" />
                <rect x="-19" y="-22" width="38" height="40" rx="8" fill="#121418" />
                {/* Shoulder-length layered hair silhouette + oval head */}
                <path
                  d="M -62 -28 C -66 -88 -42 -134 0 -134 C 42 -134 66 -88 62 -28 C 60 6 50 28 38 36 C 28 22 24 -6 26 -24 C 18 -14 10 -10 0 -10 C -10 -10 -18 -14 -26 -24 C -24 -6 -28 22 -38 36 C -50 28 -60 6 -62 -28 Z"
                  fill="#111317"
                  stroke="rgba(238,232,218,0.48)"
                  strokeWidth="2.2"
                />
                <path d="M -56 -54 C -58 -98 -34 -128 -4 -132" fill="none" stroke="rgba(246,232,200,0.72)" strokeWidth="3" strokeLinecap="round" />
                <path d="M -122 92 C -112 52 -86 34 -44 24" fill="none" stroke="rgba(246,232,200,0.52)" strokeWidth="2.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                {/* Generic male silhouette: broad shoulders & collared jacket, faceless */}
                <path
                  d="M -165 112 C -156 54 -122 24 -64 14 L -32 4 L 32 4 L 64 14 C 122 24 156 54 165 112 Z"
                  fill="#121418"
                  stroke="rgba(226,222,212,0.42)"
                  strokeWidth="2"
                />
                <path d="M -30 8 L 0 42 L 30 8" fill="none" stroke="rgba(215,212,202,0.3)" strokeWidth="2.5" />
                <rect x="-26" y="-26" width="52" height="38" rx="8" fill="#121418" />
                <path
                  d="M -46 -68 C -48 -108 -26 -130 0 -130 C 26 -130 48 -108 46 -68 C 44 -34 26 -14 0 -14 C -26 -14 -44 -34 -46 -68 Z"
                  fill="#111317"
                  stroke="rgba(238,232,218,0.48)"
                  strokeWidth="2.2"
                />
                <path d="M 44 -72 C 46 -104 26 -126 4 -128" fill="none" stroke="rgba(246,232,200,0.68)" strokeWidth="3" strokeLinecap="round" />
                <path d="M 146 92 C 136 48 108 26 62 16" fill="none" stroke="rgba(246,232,200,0.52)" strokeWidth="2.6" strokeLinecap="round" />
              </>
            )}
          </g>

          {[
            [-192, -152, 1, 1],
            [192, -152, -1, 1],
            [-192, 106, 1, -1],
            [192, 106, -1, -1],
          ].map(([cx, cy, sx, sy], idx) => (
            <polygon key={idx} points={`${cx},${cy} ${cx + 22 * sx},${cy} ${cx},${cy + 22 * sy}`} fill="#2c2a26" opacity="0.72" />
          ))}

          <line x1="-186" y1="126" x2="186" y2="126" stroke="#474239" strokeWidth="1.5" opacity="0.55" />
          <text
            x="0"
            y="156"
            textAnchor="middle"
            fill="#1f1c17"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="700"
            fontSize="19"
            letterSpacing="2.4"
          >
            {captionText}
          </text>

          <g transform="translate(0, -194)">
            <path d="M -16 4 C -22 -28 -9 -40 0 -40 C 9 -40 22 -28 16 4" fill="none" stroke="#d5d2c8" strokeWidth="4" />
            <rect x="-36" y="-8" width="72" height="30" rx="4" fill={`url(#pt-clip-${seed})`} stroke="#23262d" strokeWidth="2" />
            <line x1="-32" y1="4" x2="32" y2="4" stroke="#2f333c" strokeWidth="2" />
            <circle cx="0" cy="8" r="10" fill="#d79c45" stroke="#f7e0b0" strokeWidth="2" />
            <circle cx="-3" cy="5" r="3" fill="#fff3d6" opacity="0.85" />
          </g>
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant={isFemale ? 'deskLamp' : 'deskRight'} />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.85} tint="amber" />
    </>
  );
};

// ============================================================================
// 4. HOUSE — Night house, amber glowing windows, footpath, trees, moon
// ============================================================================
const HouseScene = ({camState, localFrame, seed}) => {
  const glow = 0.95 + 0.05 * Math.sin(localFrame * 0.05);

  return (
    <>
      <NightSkyFar camState={camState} localFrame={localFrame} seed={seed} moonX={270} moonY={138} moonR={40} />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <path
          d="M -200 455 L -130 330 L -85 375 L -30 275 L 25 360 L 82 250 L 142 355 L 200 285 L 255 370 L 315 315 L 365 405 L 900 405 L 955 295 L 1010 365 L 1075 245 L 1135 350 L 1195 270 L 1260 365 L 1335 280 L 1410 385 L 1480 340 L 1480 860 L -200 860 Z"
          fill="#0f1217"
          stroke="rgba(180,188,200,0.12)"
          strokeWidth="1.5"
        />
        {[-120, 40, 200, 1020, 1180, 1340].map((fx) => (
          <rect key={fx} x={fx} y="416" width="12" height="58" fill="#232730" />
        ))}
        <rect x="-180" y="430" width="430" height="7" fill="#272c36" />
        <rect x="-180" y="450" width="430" height="7" fill="#21252e" />
        <rect x="980" y="430" width="480" height="7" fill="#272c36" />
        <rect x="980" y="450" width="480" height="7" fill="#21252e" />
        <rect x={-BLEED_X} y="445" width={SVG_W} height="415" fill="#101217" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`hs-wall-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#292e38" />
            <stop offset="100%" stopColor="#16191f" />
          </linearGradient>
          <radialGradient id={`hs-amber-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(244,186,90,${(0.75 * glow).toFixed(3)})`} />
            <stop offset="48%" stopColor={`rgba(218,142,48,${(0.26 * glow).toFixed(3)})`} />
            <stop offset="100%" stopColor="rgba(218,142,48,0)" />
          </radialGradient>
          <linearGradient id={`hs-path-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#656970" />
            <stop offset="45%" stopColor="#42464f" />
            <stop offset="100%" stopColor="#1d2027" />
          </linearGradient>
        </defs>

        <ellipse cx="640" cy="462" rx="520" ry="48" fill="#171a21" />
        <path
          d="M 595 450 L 685 450 C 708 515 745 590 835 760 L 475 760 C 540 595 575 518 595 450 Z"
          fill={`url(#hs-path-${seed})`}
          stroke="rgba(210,206,196,0.22)"
          strokeWidth="2"
        />

        <g>
          <rect x="782" y="132" width="44" height="92" fill="#1e222a" stroke="#575f6d" strokeWidth="2" />
          <rect x="774" y="128" width="60" height="12" fill="#323742" />
          <rect x="355" y="252" width="570" height="198" fill={`url(#hs-wall-${seed})`} stroke="#5b6372" strokeWidth="2.2" />
          {[276, 298, 320, 342, 364, 386, 408, 430].map((sy) => (
            <line key={sy} x1="358" y1={sy} x2="922" y2={sy} stroke="rgba(220,226,236,0.08)" strokeWidth="1.5" />
          ))}
          <polygon points="318,258 640,122 962,258" fill="#14171d" stroke="#8a92a1" strokeWidth="3.5" />
          <polygon points="515,252 640,158 765,252" fill="#232832" stroke="#737b8a" strokeWidth="2.5" />

          <circle cx="445" cy="346" r="95" fill={`url(#hs-amber-${seed})`} />
          <circle cx="835" cy="346" r="102" fill={`url(#hs-amber-${seed})`} />
          <circle cx="640" cy="218" r="78" fill={`url(#hs-amber-${seed})`} />

          {/* Attic window */}
          <rect x="612" y="188" width="56" height="58" fill="#e9ad52" stroke="#22262e" strokeWidth="4" />
          <line x1="640" y1="188" x2="640" y2="246" stroke="#232730" strokeWidth="3.5" />
          <line x1="612" y1="217" x2="668" y2="217" stroke="#232730" strokeWidth="3.5" />

          {/* Main floor windows */}
          {[405, 794].map((wx) => (
            <g key={wx}>
              <rect x={wx} y="304" width="82" height="86" fill="#e8a748" stroke="#1f232b" strokeWidth="5" />
              <rect x={wx + 6} y="310" width="70" height="74" fill="#f7cf82" opacity={(0.88 * glow).toFixed(2)} />
              <line x1={wx + 41} y1="304" x2={wx + 41} y2="390" stroke="#232730" strokeWidth="4" />
              <line x1={wx} y1="347" x2={wx + 82} y2="347" stroke="#232730" strokeWidth="4" />
              <rect x={wx - 20} y="304" width="18" height="86" fill="#171a20" stroke="#474e5c" strokeWidth="1.5" />
              <rect x={wx + 84} y="304" width="18" height="86" fill="#171a20" stroke="#474e5c" strokeWidth="1.5" />
            </g>
          ))}

          {/* Porch */}
          <polygon points="525,308 640,270 755,308" fill="#171a21" stroke="#7d8594" strokeWidth="2.5" />
          <rect x="536" y="308" width="208" height="142" fill="#181b22" />
          <rect x="610" y="334" width="60" height="114" fill="#252932" stroke="#707887" strokeWidth="2.5" />
          <circle cx="640" cy="320" r="6" fill="#f5c56c" />
          <rect x="540" y="308" width="12" height="142" fill="#636b7a" />
          <rect x="728" y="308" width="12" height="142" fill="#636b7a" />
          <rect x="588" y="444" width="104" height="10" fill="#5b6270" />
          <rect x="578" y="454" width="124" height="11" fill="#464c58" />

          <ellipse cx="378" cy="450" rx="48" ry="26" fill="#0d0f14" />
          <ellipse cx="905" cy="448" rx="52" ry="28" fill="#0d0f14" />
        </g>

        {/* Yard tree silhouette */}
        <path
          d="M 175 490 L 195 245 L 130 165 L 155 155 L 200 205 L 210 120 L 235 120 L 230 225 L 295 175 L 308 192 L 232 268 L 245 490 Z"
          fill="#0b0d11"
        />
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="branches" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.1} tint="silver" />
    </>
  );
};

// ============================================================================
// 5 & 6. RESTAURANT / RESTAURANT2 — Night restaurant, lit windows, BLANK sign, empty lot, streetlamps
// ============================================================================
const RestaurantScene = ({camState, localFrame, seed, variant = 1}) => {
  const glow = 0.96 + 0.04 * Math.sin(localFrame * 0.05);
  const isV2 = variant === 2;

  return (
    <>
      <NightSkyFar
        camState={camState}
        localFrame={localFrame}
        seed={seed}
        moonX={isV2 ? 960 : 215}
        moonY={125}
        moonR={34}
        hillPath="M -200 415 L 100 390 L 420 405 L 860 385 L 1480 410 L 1480 860 L -200 860 Z"
      />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        {/* Distant highway utility poles & darkened strip treeline */}
        <path
          d="M -200 435 L -110 355 L -20 390 L 80 340 L 190 385 L 310 365 L 980 365 L 1110 335 L 1220 380 L 1360 345 L 1480 390 L 1480 860 L -200 860 Z"
          fill="#0e1116"
        />
        {[120, 1140].map((px) => (
          <g key={px}>
            <rect x={px} y="150" width="8" height="295" fill="#1d212a" />
            <rect x={px - 26} y="172" width="60" height="6" fill="#242934" />
          </g>
        ))}
        <path d="M -200 176 Q 120 205 640 190 T 1480 178" fill="none" stroke="rgba(160,170,188,0.18)" strokeWidth="1.6" />
        {/* Empty asphalt parking lot ground plane */}
        <rect x={-BLEED_X} y="420" width={SVG_W} height="440" fill="#12141a" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <radialGradient id={`rst-lamp-${seed}`} cx="50%" cy="15%" r="85%">
            <stop offset="0%" stopColor={`rgba(246,196,104,${(0.56 * glow).toFixed(3)})`} />
            <stop offset="50%" stopColor="rgba(222,154,60,0.14)" />
            <stop offset="100%" stopColor="rgba(222,154,60,0)" />
          </radialGradient>
          <linearGradient id={`rst-win-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f3c570" />
            <stop offset="55%" stopColor="#d5943c" />
            <stop offset="100%" stopColor="#7a511e" />
          </linearGradient>
          <linearGradient id={`rst-lot-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b1f27" />
            <stop offset="100%" stopColor="#0a0c10" />
          </linearGradient>
        </defs>

        {/* Empty parking lot with perspective white stripes */}
        <polygon points="-200,425 1480,425 1480,760 -200,760" fill={`url(#rst-lot-${seed})`} />
        {[-120, 120, 360, 620, 880, 1140, 1380].map((sx, idx) => (
          <line
            key={idx}
            x1={sx}
            y1="448"
            x2={sx + (sx - 640) * 0.45}
            y2="565"
            stroke="rgba(225,222,210,0.22)"
            strokeWidth="5"
          />
        ))}
        {/* Curb */}
        <rect x="210" y="418" width="860" height="10" fill="#464d5c" />

        {/* Tall roadside BLANK pylon sign (no brand text) */}
        <g transform={`translate(${isV2 ? 195 : 1085}, 125)`}>
          <rect x="-8" y="88" width="16" height="225" fill="#2c313d" stroke="#6c7484" strokeWidth="2" />
          <rect x="-78" y="0" width="156" height="90" rx="6" fill="#ebe3d0" stroke="#424856" strokeWidth="6" opacity="0.9" />
          <rect x="-66" y="12" width="132" height="66" rx="3" fill="rgba(244,198,110,0.34)" stroke="rgba(80,72,60,0.35)" strokeWidth="2" />
        </g>

        {/* Large roadside restaurant building */}
        <g transform={`translate(${isV2 ? 56 : -30}, 0)`}>
          {/* Mansard / pitched commercial roof */}
          <polygon points="245,230 300,152 940,152 995,230" fill="#181c24" stroke="#7d8596" strokeWidth="3" />
          {/* Blank illuminated roof marquee box (no brand name) */}
          <rect x="445" y="134" width="350" height="50" rx="4" fill="#e8dfc9" stroke="#363c48" strokeWidth="5" />
          <rect x="458" y="144" width="324" height="30" fill="rgba(240,192,102,0.32)" />
          {/* Building main wall */}
          <rect x="265" y="230" width="710" height="190" fill="#242934" stroke="#687082" strokeWidth="2.5" />
          {/* Overhanging awning */}
          <rect x="242" y="226" width="756" height="18" fill="#13161d" stroke="#858d9e" strokeWidth="2" />

          {/* Wide glowing amber dining room windows */}
          {[296, 468, 706].map((wx, idx) => {
            const w = idx === 2 ? 152 : 148;
            return (
              <g key={wx}>
                <rect x={wx} y="264" width={w} height="118" fill={`url(#rst-win-${seed})`} stroke="#14171e" strokeWidth="5" />
                <line x1={wx + w / 2} y1="264" x2={wx + w / 2} y2="382" stroke="#1d212a" strokeWidth="4" />
                {/* Interior booth / counter silhouettes */}
                <rect x={wx + 12} y="340" width={w - 24} height="40" fill="rgba(22,20,18,0.52)" />
                <ellipse cx={wx + w / 2} cy="396" rx="90" ry="20" fill="rgba(242,182,82,0.18)" />
              </g>
            );
          })}

          {/* Locked double glass front entrance doors */}
          <rect x="628" y="274" width="66" height="144" fill="#1b2029" stroke="#8f97a8" strokeWidth="3" />
          <rect x="635" y="282" width="24" height="92" fill="rgba(242,190,98,0.42)" />
          <rect x="663" y="282" width="24" height="92" fill="rgba(242,190,98,0.42)" />
          <line x1="661" y1="274" x2="661" y2="418" stroke="#8f97a8" strokeWidth="3" />
          <rect x="652" y="338" width="4" height="18" fill="#e8dec6" />
          <rect x="666" y="338" width="4" height="18" fill="#e8dec6" />

          {/* Drive-through side window (partly ajar) on right edge */}
          <rect x="878" y="276" width="72" height="72" fill="#12151c" stroke="#7c8496" strokeWidth="3" />
          <rect x="882" y="280" width="38" height="64" fill="rgba(235,180,88,0.34)" />
          <polygon points="866,262 962,262 974,278 866,278" fill="#191d26" stroke="#6d7586" strokeWidth="2" />
        </g>

        {/* Tall parking-lot streetlamp(s) with downward amber light cone */}
        {[isV2 ? 1055 : 185, isV2 ? 415 : 885].map((lx, idx) => {
          if (idx === 1 && !isV2) return null;
          const armDir = lx > 640 ? -1 : 1;
          return (
            <g key={lx} transform={`translate(${lx}, 92)`}>
              <rect x="-6" y="0" width="12" height="365" fill="#2a2f3a" stroke="#6e7686" strokeWidth="1.5" />
              <path d={`M 0 12 Q ${armDir * 35} -10 ${armDir * 68} 6`} fill="none" stroke="#6e7686" strokeWidth="6" />
              <ellipse cx={armDir * 68} cy="10" rx="16" ry="7" fill="#f7d58b" />
              <polygon
                points={`${armDir * 56},16 ${armDir * 80},16 ${armDir * 68 + 150},370 ${armDir * 68 - 150},370`}
                fill={`url(#rst-lamp-${seed})`}
              />
            </g>
          );
        })}
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="bushes" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.05} tint="amber" />
    </>
  );
};

// ============================================================================
// 7. SAFE — Large open empty steel safe + scattered papers
// ============================================================================
const SafeScene = ({camState, localFrame, seed}) => {
  const papers = React.useMemo(() => {
    const rng = createRng(seed + 7);
    return Array.from({length: 10}, () => ({
      x: 340 + rng() * 580,
      y: 416 + rng() * 58,
      rot: -36 + rng() * 72,
      w: 44 + rng() * 24,
      h: 28 + rng() * 14,
    }));
  }, [seed]);

  return (
    <>
      <ArchiveRoomFar camState={camState} seed={seed} blindsMode="slanted" cx="50%" cy="38%" />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`sf-lamp-${seed}`} cx="50%" cy="14%" r="68%">
            <stop offset="0%" stopColor="rgba(235,176,82,0.34)" />
            <stop offset="52%" stopColor="rgba(218,162,76,0.09)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        {/* Back office shelving & counter */}
        <rect x="80" y="70" width="1120" height="390" fill="#14171e" stroke="#2f3542" strokeWidth="4" />
        {[155, 255, 355].map((sy) => (
          <line key={sy} x1="90" y1={sy} x2="1190" y2={sy} stroke="#2a303c" strokeWidth="6" />
        ))}
        {/* Faint binder boxes on upper shelves */}
        {[140, 235, 960, 1055].map((bx) => (
          <rect key={bx} x={bx} y="102" width="76" height="50" fill="#232833" stroke="#454c5c" strokeWidth="2" />
        ))}
        {/* Floor */}
        <rect x={-BLEED_X} y="438" width={SVG_W} height="420" fill="#0e1015" />
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#sf-lamp-${seed})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`sf-steel-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4c5462" />
            <stop offset="48%" stopColor="#282d37" />
            <stop offset="100%" stopColor="#14171e" />
          </linearGradient>
          <linearGradient id={`sf-door-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#586070" />
            <stop offset="50%" stopColor="#323845" />
            <stop offset="100%" stopColor="#1c2029" />
          </linearGradient>
          <radialGradient id={`sf-void-${seed}`} cx="45%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#1e222b" />
            <stop offset="100%" stopColor="#050608" />
          </radialGradient>
        </defs>

        {/* HUGE OPEN EMPTY STEEL SAFE centered upper-middle */}
        <g transform="translate(555, 272)">
          {/* Heavy steel body */}
          <rect x="-172" y="-145" width="320" height="310" rx="10" fill={`url(#sf-steel-${seed})`} stroke="#9ea6b5" strokeWidth="4" />
          {/* Heavy cast-iron feet */}
          <rect x="-152" y="162" width="46" height="18" rx="3" fill="#181c24" stroke="#6c7484" strokeWidth="2" />
          <rect x="82" y="162" width="46" height="18" rx="3" fill="#181c24" stroke="#6c7484" strokeWidth="2" />
          {/* Thick steel frame around open cavity */}
          <rect x="-136" y="-110" width="248" height="240" rx="4" fill={`url(#sf-void-${seed})`} stroke="#7c8496" strokeWidth="5" />
          {/* Empty interior walls & bare shelf */}
          <polygon points="-136,-110 -86,-78 112,-78 112,-110" fill="#161920" />
          <polygon points="-136,-110 -86,-78 -86,98 -136,130" fill="#1b2029" />
          <rect x="-134" y="6" width="244" height="12" fill="#3a414f" stroke="#7c8596" strokeWidth="2" />
          {/* One solitary empty cash wrapper / paper strip inside to emphasize emptiness */}
          <polygon points="-78,108 18,96 34,116 -62,126" fill="#dfd7c4" opacity="0.85" />
          {/* Subtle amber spill inside safe */}
          <ellipse cx="-10" cy="40" rx="95" ry="70" fill="rgba(235,176,82,0.14)" />

          {/* Thick steel door swung wide open to the right */}
          <g transform="translate(148, 0)">
            {/* Hinges */}
            <rect x="-12" y="-102" width="22" height="38" rx="4" fill="#6d7585" stroke="#22262f" strokeWidth="2" />
            <rect x="-12" y="68" width="22" height="38" rx="4" fill="#6d7585" stroke="#22262f" strokeWidth="2" />
            {/* Open door slab */}
            <polygon points="0,-138 192,-165 192,188 0,158" fill={`url(#sf-door-${seed})`} stroke="#adb5c4" strokeWidth="3.5" />
            <polygon points="18,-112 172,-134 172,158 18,134" fill="#212630" stroke="#636b7b" strokeWidth="2" />
            {/* Protruding steel locking bolts */}
            {[-72, 12, 92].map((by) => (
              <rect key={by} x="190" y={by} width="26" height="18" rx="4" fill="#c7ccd6" stroke="#2b303b" strokeWidth="2" />
            ))}
            {/* Chrome spoked handle & dial on visible door face */}
            <circle cx="95" cy="14" r="34" fill="#171b22" stroke="#d9d4c6" strokeWidth="4" />
            <circle cx="95" cy="14" r="14" fill="#d8a24a" stroke="#f7e1b2" strokeWidth="2" />
            {[0, 60, 120].map((ang) => (
              <line
                key={ang}
                x1={95 - Math.cos((ang * Math.PI) / 180) * 44}
                y1={14 - Math.sin((ang * Math.PI) / 180) * 44}
                x2={95 + Math.cos((ang * Math.PI) / 180) * 44}
                y2={14 + Math.sin((ang * Math.PI) / 180) * 44}
                stroke="#e2ddd0"
                strokeWidth="5"
                strokeLinecap="round"
              />
            ))}
          </g>
        </g>

        {/* Scattered blank paper records / receipts around base */}
        {papers.map((p, idx) => (
          <g key={idx} transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})`}>
            <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} rx="1.5" fill={idx % 2 === 0 ? '#e6dfd0' : '#c8c2b4'} stroke="#55524b" strokeWidth="1" />
            <line x1={-p.w / 2 + 6} y1="-3" x2={p.w / 2 - 8} y2="-3" stroke="rgba(40,42,48,0.45)" strokeWidth="1.5" />
            <line x1={-p.w / 2 + 6} y1="4" x2={p.w / 2 - 14} y2="4" stroke="rgba(40,42,48,0.35)" strokeWidth="1.5" />
          </g>
        ))}
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="doorframe" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.95} tint="amber" />
    </>
  );
};

// ============================================================================
// 8. INTERIOR DARK — Open door, tilted chair, scattered papers, slanted window light beam
// ============================================================================
const InteriorDarkScene = ({camState, localFrame, seed}) => {
  const papers = React.useMemo(() => {
    const rng = createRng(seed + 13);
    return Array.from({length: 14}, () => ({
      x: 280 + rng() * 680,
      y: 422 + rng() * 64,
      rot: -42 + rng() * 84,
      w: 36 + rng() * 24,
      h: 24 + rng() * 14,
    }));
  }, [seed]);
  const curtainSway = Math.sin(localFrame * 0.035) * 6;

  return (
    <>
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <linearGradient id={`int-out-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090b10" />
            <stop offset="65%" stopColor="#1e2430" />
            <stop offset="100%" stopColor="#0e1015" />
          </linearGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#int-out-${seed})`} />
        <circle cx="240" cy="145" r="145" fill="rgba(220,228,240,0.22)" />
        <path d="M 110 340 L 185 215 L 250 155 M 185 215 L 265 240 M 145 275 L 95 215" stroke="#0d0f14" strokeWidth="8" fill="none" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <linearGradient id={`int-wall-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1c2028" />
            <stop offset="55%" stopColor="#13161c" />
            <stop offset="100%" stopColor="#0b0d11" />
          </linearGradient>
          <linearGradient id={`int-beam-m-${seed}`} x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="rgba(232,238,248,0.28)" />
            <stop offset="55%" stopColor="rgba(210,218,232,0.11)" />
            <stop offset="100%" stopColor="rgba(210,218,232,0)" />
          </linearGradient>
        </defs>
        <path
          fillRule="evenodd"
          d={`M ${-BLEED_X} ${-BLEED_Y} H ${STAGE_W + BLEED_X} V 448 H ${-BLEED_X} Z M 165 78 H 355 V 338 H 165 Z`}
          fill={`url(#int-wall-${seed})`}
        />
        <rect x={-BLEED_X} y="444" width={SVG_W} height="414" fill="#101217" />
        {[468, 496, 530].map((fy) => (
          <line key={fy} x1={-BLEED_X} y1={fy} x2={STAGE_W + BLEED_X} y2={fy} stroke="rgba(200,206,218,0.08)" strokeWidth="2" />
        ))}
        <rect x={-BLEED_X} y="432" width={SVG_W} height="14" fill="#262b34" />

        <rect x="155" y="68" width="210" height="280" fill="none" stroke="#363c48" strokeWidth="14" />
        <line x1="260" y1="78" x2="260" y2="338" stroke="#2c323d" strokeWidth="8" />
        <line x1="165" y1="208" x2="355" y2="208" stroke="#2c323d" strokeWidth="8" />
        <path
          d={`M 155 68 L 210 68 C ${204 + curtainSway} 175 ${196 + curtainSway * 1.4} 280 ${212 + curtainSway} 375 L 145 375 Z`}
          fill="#222630"
          stroke="rgba(210,216,228,0.22)"
          strokeWidth="2"
        />

        {/* Open interior door */}
        <g transform="translate(955, 118)">
          <rect x="0" y="0" width="165" height="326" fill="#050608" stroke="#454c5a" strokeWidth="8" />
          <polygon points="165,0 258,28 258,366 165,326" fill="#232731" stroke="#6f7786" strokeWidth="3" />
          <polygon points="180,32 242,50 242,165 180,145" fill="#1a1d25" stroke="#4c5362" strokeWidth="2" />
          <polygon points="180,175 242,195 242,312 180,288" fill="#1a1d25" stroke="#4c5362" strokeWidth="2" />
          <circle cx="182" cy="184" r="6" fill="#d8a24c" />
        </g>
        <polygon points="165,78 355,78 900,590 460,590" fill={`url(#int-beam-m-${seed})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`int-beam-${seed}`} x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="rgba(232,238,248,0.34)" />
            <stop offset="52%" stopColor="rgba(210,218,232,0.14)" />
            <stop offset="100%" stopColor="rgba(210,218,232,0)" />
          </linearGradient>
          <radialGradient id={`int-lamp-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(232,166,68,0.46)" />
            <stop offset="55%" stopColor="rgba(218,144,48,0.14)" />
            <stop offset="100%" stopColor="rgba(218,144,48,0)" />
          </radialGradient>
        </defs>

        {/* Pulled-out desk/cabinet */}
        <g transform="translate(365, 244)">
          <rect x="0" y="0" width="218" height="202" fill="#1d2129" stroke="#6d7584" strokeWidth="2.5" />
          <rect x="-10" y="-12" width="238" height="16" rx="2" fill="#323844" stroke="#8991a0" strokeWidth="2" />
          <g transform="translate(20, 22)">
            <rect x="0" y="0" width="184" height="44" fill="#2d333f" stroke="#9098a8" strokeWidth="2" />
            <circle cx="92" cy="24" r="5" fill="#d9c9a8" />
          </g>
          <g transform="translate(42, 76) rotate(5)">
            <rect x="0" y="0" width="192" height="50" fill="#343b48" stroke="#a6aebc" strokeWidth="2.2" />
            <circle cx="96" cy="30" r="5.5" fill="#d9c9a8" />
          </g>
          <g transform="translate(-24, 136) rotate(-3)">
            <rect x="0" y="0" width="188" height="48" fill="#282e39" stroke="#8b93a2" strokeWidth="2" />
            <circle cx="94" cy="26" r="5" fill="#d9c9a8" />
          </g>
        </g>

        {/* Tilted side table & fallen amber lamp */}
        <g transform="translate(758, 354) rotate(22)">
          <rect x="-64" y="-56" width="128" height="16" rx="2" fill="#343a46" stroke="#98a0af" strokeWidth="2" />
          <rect x="-54" y="-40" width="12" height="114" fill="#242933" stroke="#6c7484" strokeWidth="1.5" />
          <rect x="42" y="-40" width="12" height="114" fill="#242933" stroke="#6c7484" strokeWidth="1.5" />
        </g>
        <ellipse cx="890" cy="456" rx="125" ry="40" fill={`url(#int-lamp-${seed})`} />
        <g transform="translate(842, 438) rotate(72)">
          <path d="M -22 -46 L 22 -46 L 34 4 L -34 4 Z" fill="#cfa25b" stroke="#f5d592" strokeWidth="2" />
          <rect x="-5" y="4" width="10" height="56" fill="#525866" />
          <ellipse cx="0" cy="62" rx="24" ry="8" fill="#363c48" />
        </g>

        {/* Overturned wooden chair */}
        <g transform="translate(618, 404) rotate(-56)">
          <rect x="-46" y="-116" width="12" height="120" fill="#2d333f" stroke="#9aa2b2" strokeWidth="2" />
          <rect x="34" y="-116" width="12" height="120" fill="#2d333f" stroke="#9aa2b2" strokeWidth="2" />
          <rect x="-38" y="-106" width="76" height="16" fill="#3b4250" stroke="#a6aebd" strokeWidth="1.8" />
          <rect x="-38" y="-74" width="76" height="12" fill="#313744" stroke="#8f97a6" strokeWidth="1.5" />
          <rect x="-38" y="-44" width="76" height="12" fill="#313744" stroke="#8f97a6" strokeWidth="1.5" />
          <rect x="-52" y="-4" width="104" height="18" rx="3" fill="#414858" stroke="#b6becb" strokeWidth="2.2" />
          <rect x="-46" y="14" width="11" height="90" fill="#252a34" stroke="#848c9c" strokeWidth="1.8" />
          <rect x="35" y="14" width="11" height="90" fill="#252a34" stroke="#848c9c" strokeWidth="1.8" />
        </g>

        {papers.map((p, idx) => (
          <g key={idx} transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})`}>
            <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} rx="1.5" fill={idx % 3 === 0 ? '#e6dfd0' : '#c6c0b2'} stroke="#5c5952" strokeWidth="1" />
            <line x1={-p.w / 2 + 5} y1="-3" x2={p.w / 2 - 6} y2="-3" stroke="rgba(40,42,48,0.42)" strokeWidth="1.5" />
            <line x1={-p.w / 2 + 5} y1="4" x2={p.w / 2 - 11} y2="4" stroke="rgba(40,42,48,0.34)" strokeWidth="1.5" />
          </g>
        ))}
        <polygon points="210,120 400,120 920,600 490,600" fill={`url(#int-beam-${seed})`} opacity="0.62" />
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="doorframe" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.05} tint="silver" />
    </>
  );
};

// ============================================================================
// 9. EVIDENCE — Large archive evidence bag + label EVIDENCE 1990 + magnifying glass
// ============================================================================
const EvidenceScene = ({camState, localFrame, seed}) => {
  const glassDrift = Math.sin(localFrame * 0.03) * 5;

  return (
    <>
      <ArchiveRoomFar camState={camState} seed={seed} blindsMode="grid" cx="50%" cy="38%" />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`ev-spot-${seed}`} cx="50%" cy="32%" r="60%">
            <stop offset="0%" stopColor="rgba(232,188,112,0.22)" />
            <stop offset="55%" stopColor="rgba(210,218,232,0.08)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        {/* Steel forensics table surface */}
        <polygon points="-200,105 1480,105 1480,860 -200,860" fill="#151920" stroke="#363d4c" strokeWidth="4" />
        {/* Measurement ruler ticks along top edge of table */}
        {Array.from({length: 24}, (_, i) => 160 + i * 42).map((rx, idx) => (
          <line key={rx} x1={rx} y1="112" x2={rx} y2={idx % 2 === 0 ? 132 : 122} stroke="rgba(220,224,232,0.2)" strokeWidth="2" />
        ))}
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#ev-spot-${seed})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`ev-bag-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#efe7d4" />
            <stop offset="55%" stopColor="#ddd2b8" />
            <stop offset="100%" stopColor="#bfb296" />
          </linearGradient>
          <radialGradient id={`ev-lens-${seed}`} cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="rgba(255,250,236,0.48)" />
            <stop offset="55%" stopColor="rgba(210,224,240,0.16)" />
            <stop offset="100%" stopColor="rgba(160,180,205,0.28)" />
          </radialGradient>
          <filter id={`ev-sh-${seed}`} x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="12" dy="18" stdDeviation="14" floodColor="#000000" floodOpacity="0.76" />
          </filter>
        </defs>

        {/* Large archival evidence bag */}
        <g transform="translate(595, 294) rotate(-3)" filter={`url(#ev-sh-${seed})`}>
          <rect x="-180" y="-175" width="360" height="356" rx="6" fill={`url(#ev-bag-${seed})`} stroke="#fff6e4" strokeWidth="2.5" />
          {/* Folded top closure & amber tamper-evident seal tape */}
          <rect x="-180" y="-175" width="360" height="46" rx="4" fill="#cfc3a7" stroke="#857a64" strokeWidth="1.5" />
          <rect x="-188" y="-142" width="376" height="24" rx="2" fill="#d79b44" stroke="#f6dca5" strokeWidth="1.5" opacity="0.92" />
          {/* Transparent inner specimen window */}
          <rect x="-136" y="-92" width="272" height="140" rx="4" fill="#232833" stroke="#5a606c" strokeWidth="3" />
          {/* Preserved specimen vial & cotton swab silhouette inside */}
          <rect x="-86" y="-44" width="142" height="40" rx="18" fill="rgba(235,240,248,0.22)" stroke="#cfd6e2" strokeWidth="2.5" />
          <rect x="44" y="-42" width="26" height="36" rx="4" fill="#d9a14a" stroke="#f7dfaa" strokeWidth="1.5" />
          <line x1="-68" y1="-24" x2="28" y2="-24" stroke="#ebe5d5" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="-68" cy="-24" rx="14" ry="8" fill="#f2ead8" />
          {/* Crisp archival label block */}
          <rect x="-136" y="66" width="272" height="86" rx="3" fill="#f7f1e2" stroke="#3c3830" strokeWidth="2" />
          <line x1="-118" y1="118" x2="118" y2="118" stroke="rgba(45,42,36,0.35)" strokeWidth="1.5" />
          <line x1="-118" y1="136" x2="72" y2="136" stroke="rgba(45,42,36,0.28)" strokeWidth="1.5" />
          <text
            x="0"
            y="102"
            textAnchor="middle"
            fill="#1f1b15"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="700"
            fontSize="26"
            letterSpacing="3.4"
          >
            EVIDENCE 1990
          </text>
        </g>

        {/* Large metallic magnifying glass */}
        <g transform={`translate(${(772 + glassDrift).toFixed(1)}, 276) rotate(28)`} filter={`url(#ev-sh-${seed})`}>
          {/* Handle */}
          <rect x="-14" y="102" width="28" height="148" rx="12" fill="#1c2029" stroke="#a6aebc" strokeWidth="3" />
          <rect x="-18" y="92" width="36" height="22" rx="4" fill="#c99546" stroke="#f3d69a" strokeWidth="2" />
          {/* Outer chrome rim */}
          <circle cx="0" cy="0" r="102" fill={`url(#ev-lens-${seed})`} stroke="#d8d4c8" strokeWidth="12" />
          <circle cx="0" cy="0" r="92" fill="none" stroke="#3b414e" strokeWidth="3" />
          {/* Glass specular arc */}
          <path d="M -56 -48 A 74 74 0 0 1 36 -66" fill="none" stroke="rgba(255,252,244,0.68)" strokeWidth="7" strokeLinecap="round" />
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="deskRight" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.85} tint="silver" />
    </>
  );
};

// ============================================================================
// 10. PHONE — CALL LOG archive card + crisp vector rotary telephone
// ============================================================================
const PhoneScene = ({camState, localFrame, seed}) => {
  const dialSubtle = Math.sin(localFrame * 0.03) * 4;
  const dialHoles = Array.from({length: 10}, (_, i) => {
    const rad = ((-60 + i * 27) * Math.PI) / 180;
    return {cx: Math.cos(rad) * 46, cy: Math.sin(rad) * 46};
  });

  return (
    <>
      <ArchiveRoomFar camState={camState} seed={seed} blindsMode="right" cx="55%" cy="35%" />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`ph-lamp-${seed}`} cx="72%" cy="22%" r="60%">
            <stop offset="0%" stopColor="rgba(232,168,74,0.28)" />
            <stop offset="52%" stopColor="rgba(215,160,84,0.08)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        <polygon points="-200,115 1480,115 1480,860 -200,860" fill="#15181e" stroke="#2d323e" strokeWidth="4" />
        {[185, 265, 355, 445].map((y) => (
          <line key={y} x1={-BLEED_X} y1={y} x2={STAGE_W + BLEED_X} y2={y} stroke="rgba(255,255,255,0.03)" strokeWidth="2" />
        ))}
        <g transform="translate(80, 175) rotate(-6)" opacity="0.52">
          <rect x="0" y="0" width="240" height="310" rx="4" fill="#272b34" stroke="#4c5362" strokeWidth="2" />
          <rect x="18" y="-18" width="90" height="22" rx="3" fill="#272b34" stroke="#4c5362" strokeWidth="2" />
        </g>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#ph-lamp-${seed})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`ph-paper-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f4ecd8" />
            <stop offset="60%" stopColor="#e5dbc3" />
            <stop offset="100%" stopColor="#cbc0a4" />
          </linearGradient>
          <linearGradient id={`ph-body-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#434955" />
            <stop offset="45%" stopColor="#1e222a" />
            <stop offset="100%" stopColor="#0d0f14" />
          </linearGradient>
          <linearGradient id={`ph-chr-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ece7da" />
            <stop offset="50%" stopColor="#9aa2b0" />
            <stop offset="100%" stopColor="#4d5360" />
          </linearGradient>
          <filter id={`ph-sh-${seed}`} x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="10" dy="16" stdDeviation="12" floodColor="#000000" floodOpacity="0.72" />
          </filter>
        </defs>

        {/* CALL LOG card */}
        <g transform="translate(500, 290) rotate(-2.2)" filter={`url(#ph-sh-${seed})`}>
          <rect x="-255" y="-170" width="510" height="352" rx="4" fill="#c7bca4" transform="rotate(2.4)" opacity="0.72" />
          <rect x="-260" y="-176" width="520" height="358" rx="4" fill={`url(#ph-paper-${seed})`} stroke="#fff7e6" strokeWidth="2" />
          <line x1="-226" y1="-110" x2="226" y2="-110" stroke="#2c2922" strokeWidth="3" />
          <line x1="-226" y1="-103" x2="226" y2="-103" stroke="#2c2922" strokeWidth="1.2" />
          <text
            x="0"
            y="-128"
            textAnchor="middle"
            fill="#1c1914"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="700"
            fontSize="28"
            letterSpacing="4.5"
          >
            CALL LOG
          </text>
          <line x1="-126" y1="-103" x2="-126" y2="146" stroke="rgba(68,62,52,0.34)" strokeWidth="1.5" />
          {[-68, -30, 8, 46, 84, 122].map((ly, idx) => (
            <g key={ly}>
              <line x1="-226" y1={ly} x2="226" y2={ly} stroke="rgba(55,50,42,0.32)" strokeWidth="1.4" />
              <rect x="-214" y={ly - 13} width={52 + (idx % 3) * 14} height="5" rx="2.5" fill="rgba(42,38,32,0.52)" />
              <rect x="-110" y={ly - 14} width={160 + ((idx * 37) % 105)} height="5.5" rx="2.5" fill="rgba(36,33,28,0.62)" />
            </g>
          ))}
        </g>

        {/* Rotary telephone */}
        <g transform="translate(866, 320)" filter={`url(#ph-sh-${seed})`}>
          <path
            d="M 96 68 C 148 76 168 38 142 20 C 118 4 176 -8 194 26 C 212 60 158 92 225 106 C 272 116 320 98 370 112"
            fill="none"
            stroke="#1b1f27"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 96 68 C 148 76 168 38 142 20 C 118 4 176 -8 194 26 C 212 60 158 92 225 106 C 272 116 320 98 370 112"
            fill="none"
            stroke="#6e7685"
            strokeWidth="3"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          <path
            d="M -134 92 L -108 -56 C -104 -78 -86 -92 -62 -92 L 62 -92 C 86 -92 104 -78 108 -56 L 134 92 C 138 112 122 126 102 126 L -102 126 C -122 126 -138 112 -134 92 Z"
            fill={`url(#ph-body-${seed})`}
            stroke="#9da5b4"
            strokeWidth="3"
          />
          <rect x="-76" y="-114" width="22" height="34" rx="4" fill="#2a2f39" stroke="#a6aebc" strokeWidth="2" />
          <rect x="54" y="-114" width="22" height="34" rx="4" fill="#2a2f39" stroke="#a6aebc" strokeWidth="2" />
          <g transform="translate(0, -112)">
            <path
              d="M -144 26 C -132 -24 -64 -44 0 -44 C 64 -44 132 -24 144 26 L 106 34 C 94 2 52 -10 0 -10 C -52 -10 -94 2 -106 34 Z"
              fill={`url(#ph-body-${seed})`}
              stroke="#bcc3d0"
              strokeWidth="2.8"
            />
            <ellipse cx="-126" cy="24" rx="34" ry="26" fill="#242933" stroke="#b5bcc9" strokeWidth="2.5" />
            <ellipse cx="126" cy="24" rx="34" ry="26" fill="#242933" stroke="#b5bcc9" strokeWidth="2.5" />
            <path d="M -92 -18 C -46 -34 46 -34 92 -18" fill="none" stroke="rgba(245,240,228,0.58)" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g transform={`translate(0, 18) rotate(${dialSubtle.toFixed(2)})`}>
            <circle cx="0" cy="0" r="74" fill="#181c23" stroke={`url(#ph-chr-${seed})`} strokeWidth="6" />
            <circle cx="0" cy="0" r="64" fill="#e8e0cc" />
            <circle cx="0" cy="0" r="62" fill="rgba(34,38,48,0.82)" stroke="#c8cdd8" strokeWidth="2.2" />
            {dialHoles.map((h, i) => (
              <circle key={i} cx={h.cx.toFixed(1)} cy={h.cy.toFixed(1)} r="9.2" fill="#f0e8d4" stroke="#2c313c" strokeWidth="2" />
            ))}
            <circle cx="0" cy="0" r="26" fill="#ebe3cf" stroke="#858d9c" strokeWidth="3" />
          </g>
          <path d="M 42 54 L 74 72 L 66 82 L 36 62 Z" fill={`url(#ph-chr-${seed})`} stroke="#232730" strokeWidth="1.8" />
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="deskRight" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.9} tint="amber" />
    </>
  );
};

// ============================================================================
// 11. LETTERS — Stacked archival envelopes/letters + tilted keepsake photo card
// ============================================================================
const LettersScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="slanted" cx="46%" cy="34%" />

    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <defs>
        <radialGradient id={`lt-lamp-${seed}`} cx="34%" cy="22%" r="65%">
          <stop offset="0%" stopColor="rgba(234,174,80,0.3)" />
          <stop offset="55%" stopColor="rgba(218,162,76,0.08)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <polygon points="-200,98 1480,98 1480,860 -200,860" fill="#161920" stroke="#313745" strokeWidth="4" />
      {[170, 250, 340, 430].map((y) => (
        <line key={y} x1={-BLEED_X} y1={y} x2={STAGE_W + BLEED_X} y2={y} stroke="rgba(255,255,255,0.03)" strokeWidth="2" />
      ))}
      <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#lt-lamp-${seed})`} />
    </ParallaxLayer>

    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <defs>
        <linearGradient id={`lt-env-${seed}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3ebda" />
          <stop offset="60%" stopColor="#e0d5bc" />
          <stop offset="100%" stopColor="#c4b79b" />
        </linearGradient>
        <filter id={`lt-sh-${seed}`} x="-15%" y="-15%" width="135%" height="135%">
          <feDropShadow dx="10" dy="15" stdDeviation="12" floodColor="#000000" floodOpacity="0.72" />
        </filter>
      </defs>

      {/* Stacked archival envelopes & handwritten letter sheets */}
      <g transform="translate(520, 304)" filter={`url(#lt-sh-${seed})`}>
        {/* Bottom tilted envelope */}
        <g transform="translate(-40, 28) rotate(-11)">
          <rect x="-190" y="-110" width="380" height="220" rx="4" fill="#c7baa0" stroke="#756b58" strokeWidth="2" />
          <polyline points="-190,-110 0,12 190,-110" fill="none" stroke="rgba(55,48,38,0.35)" strokeWidth="2.5" />
        </g>

        {/* Protruding lined letter page */}
        <g transform="translate(-60, -42) rotate(4)">
          <rect x="-165" y="-128" width="330" height="236" rx="3" fill="#f7f1e3" stroke="#b9ad94" strokeWidth="2" />
          {[-88, -58, -28, 2, 32, 62].map((ly, idx) => (
            <g key={ly}>
              <line x1="-132" y1={ly} x2="132" y2={ly} stroke="rgba(65,60,52,0.22)" strokeWidth="1.4" />
              <path
                d={`M -124 ${ly - 6} Q -60 ${ly - 14} ${10 + (idx % 3) * 35} ${ly - 6} T ${95 - (idx % 2) * 36} ${ly - 7}`}
                fill="none"
                stroke="rgba(45,42,36,0.52)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>

        {/* Main front envelope with amber wax seal & blank stamp box */}
        <g transform="translate(10, 44) rotate(-3)">
          <rect x="-200" y="-112" width="400" height="224" rx="4" fill={`url(#lt-env-${seed})`} stroke="#fff7e6" strokeWidth="2" />
          <polygon points="-200,-112 0,18 200,-112" fill="#e7dcc4" stroke="#9b8f77" strokeWidth="2" />
          <line x1="-200" y1="112" x2="-48" y2="-12" stroke="rgba(85,78,66,0.32)" strokeWidth="1.8" />
          <line x1="200" y1="112" x2="48" y2="-12" stroke="rgba(85,78,66,0.32)" strokeWidth="1.8" />
          {/* Blank vintage postage rectangle + wavy postmark lines */}
          <rect x="128" y="-92" width="48" height="56" rx="2" fill="#d7cbb0" stroke="#7c7360" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="104" cy="-64" r="22" fill="none" stroke="rgba(70,64,54,0.45)" strokeWidth="2" />
          <path d="M 60 -74 Q 76 -80 92 -74 M 60 -62 Q 76 -68 92 -62 M 60 -50 Q 76 -56 92 -50" fill="none" stroke="rgba(70,64,54,0.38)" strokeWidth="1.8" />
          {/* Address ink bars */}
          <rect x="-92" y="34" width="184" height="7" rx="3" fill="rgba(40,36,30,0.55)" />
          <rect x="-72" y="54" width="144" height="6" rx="3" fill="rgba(40,36,30,0.42)" />
          {/* Amber wax seal */}
          <circle cx="0" cy="18" r="19" fill="#c68532" stroke="#f0c778" strokeWidth="2" />
          <circle cx="0" cy="18" r="12" fill="none" stroke="rgba(50,30,10,0.4)" strokeWidth="1.5" />
        </g>
      </g>

      {/* Tilted keepsake photo card beside the letters */}
      <g transform="translate(888, 286) rotate(9)" filter={`url(#lt-sh-${seed})`}>
        <rect x="-126" y="-154" width="252" height="308" rx="4" fill="#f4ecd8" stroke="#fff7e6" strokeWidth="2" />
        <rect x="-104" y="-132" width="208" height="218" fill="#2b303a" stroke="#1d2027" strokeWidth="3" />
        {/* Soft abstract figure silhouette inside keepsake card */}
        <ellipse cx="0" cy="-34" rx="76" ry="74" fill="rgba(235,228,214,0.14)" />
        <path d="M -78 86 C -72 44 -48 24 0 22 C 48 24 72 44 78 86 Z" fill="#13161c" />
        <path d="M -32 -42 C -34 -74 -18 -92 0 -92 C 18 -92 34 -74 32 -42 C 30 -16 18 0 0 0 C -18 0 -30 -16 -32 -42 Z" fill="#12151b" />
        <path d="M -28 -50 C -30 -74 -16 -88 0 -90" fill="none" stroke="rgba(244,224,186,0.58)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Photo mount corners */}
        {[
          [-104, -132, 1, 1],
          [104, -132, -1, 1],
          [-104, 86, 1, -1],
          [104, 86, -1, -1],
        ].map(([cx, cy, sx, sy], idx) => (
          <polygon key={idx} points={`${cx},${cy} ${cx + 18 * sx},${cy} ${cx},${cy + 18 * sy}`} fill="#2d2b27" opacity="0.72" />
        ))}
        {/* Handwritten date rule bar (no extra text) */}
        <rect x="-56" y="114" width="112" height="6" rx="3" fill="rgba(45,42,36,0.38)" />
      </g>
    </ParallaxLayer>

    <ForegroundFrame camState={camState} variant="deskLamp" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.9} tint="amber" />
  </>
);

// ============================================================================
// 12. COLDFILE — Open steel file drawer / folder labeled COLD CASE + dust
// ============================================================================
const ColdFileScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="grid" cx="50%" cy="30%" />

    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <defs>
        <linearGradient id={`cf-beam-${seed}`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="rgba(232,236,245,0.24)" />
          <stop offset="65%" stopColor="rgba(218,176,104,0.08)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </linearGradient>
      </defs>
      {/* Flanking archive steel cabinets */}
      {[110, 930].map((cx) => (
        <g key={cx} opacity="0.62">
          <rect x={cx} y="75" width="240" height="440" fill="#171b22" stroke="#3c4352" strokeWidth="3" />
          {[140, 260, 380].map((dy) => (
            <g key={dy}>
              <rect x={cx + 16} y={dy} width="208" height="104" fill="#1d222b" stroke="#485060" strokeWidth="2" />
              <rect x={cx + 88} y={dy + 22} width="64" height="22" fill="#2f3542" stroke="#7d8596" strokeWidth="1.5" />
              <path d={`M ${cx + 96} ${dy + 64} Q ${cx + 120} ${dy + 78} ${cx + 144} ${dy + 64}`} fill="none" stroke="#8a92a2" strokeWidth="4" />
            </g>
          ))}
        </g>
      ))}
      {/* Overhead basement lamp beam */}
      <polygon points="560,-60 720,-60 1040,620 240,620" fill={`url(#cf-beam-${seed})`} />
    </ParallaxLayer>

    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <defs>
        <linearGradient id={`cf-folder-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#efe4cb" />
          <stop offset="55%" stopColor="#dacba8" />
          <stop offset="100%" stopColor="#b3a17c" />
        </linearGradient>
        <linearGradient id={`cf-metal-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#434a58" />
          <stop offset="50%" stopColor="#262b35" />
          <stop offset="100%" stopColor="#14171e" />
        </linearGradient>
        <filter id={`cf-sh-${seed}`} x="-15%" y="-15%" width="135%" height="135%">
          <feDropShadow dx="0" dy="18" stdDeviation="14" floodColor="#000000" floodOpacity="0.8" />
        </filter>
      </defs>

      {/* Large pulled-open archive drawer with prominent COLD CASE folder */}
      <g transform="translate(640, 315)" filter={`url(#cf-sh-${seed})`}>
        {/* Drawer outer body */}
        <polygon points="-255,-76 255,-76 285,154 -285,154" fill="#181c24" stroke="#6c7486" strokeWidth="3.5" />
        {/* Stacked background folders inside drawer */}
        {[-68, -42, -16].map((fy, idx) => (
          <g key={fy}>
            <path
              d={`M ${-232 + idx * 8} ${fy} L ${-140 + idx * 75} ${fy} L ${-124 + idx * 75} ${fy - 24} L ${-18 + idx * 75} ${fy - 24} L ${-2 + idx * 75} ${fy} L ${232 - idx * 8} ${fy} L ${242 - idx * 8} ${fy + 84} L ${-242 + idx * 8} ${fy + 84} Z`}
              fill={idx === 1 ? '#b8aa8c' : '#968b74'}
              stroke="#5c5548"
              strokeWidth="1.8"
            />
          </g>
        ))}

        {/* HERO FOREGROUND FOLDER pulled up clearly with COLD CASE stamp */}
        <g transform="translate(0, -48)">
          <path
            d="M -230 -84 L -68 -84 L -48 -116 L 108 -116 L 128 -84 L 230 -84 L 244 134 L -244 134 Z"
            fill={`url(#cf-folder-${seed})`}
            stroke="#fff5df"
            strokeWidth="2.5"
          />
          {/* Subtle document sheets peeking inside folder */}
          <rect x="-206" y="-98" width="388" height="18" fill="#f7f2e6" opacity="0.85" />
          {/* Bold archival stamp frame: COLD CASE */}
          <g transform="translate(0, 6) rotate(-4)">
            <rect x="-152" y="-42" width="304" height="84" rx="5" fill="rgba(166, 98, 34, 0.1)" stroke="#8c4f1d" strokeWidth="4.5" />
            <rect x="-143" y="-33" width="286" height="66" rx="2" fill="none" stroke="#8c4f1d" strokeWidth="1.5" opacity="0.72" />
            <text
              x="0"
              y="13"
              textAnchor="middle"
              fill="#7c4114"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="700"
              fontSize="36"
              letterSpacing="5.5"
            >
              COLD CASE
            </text>
          </g>
          {/* Abstract case line bars below stamp */}
          <rect x="-135" y="72" width="270" height="5" rx="2" fill="rgba(45,40,32,0.38)" />
          <rect x="-95" y="88" width="190" height="4" rx="2" fill="rgba(45,40,32,0.28)" />
        </g>

        {/* Steel drawer front face */}
        <rect x="-288" y="64" width="576" height="114" rx="4" fill={`url(#cf-metal-${seed})`} stroke="#98a0b0" strokeWidth="3" />
        {/* Drawer metal label holder & pull handle */}
        <rect x="-78" y="80" width="156" height="32" rx="2" fill="#e5dcc6" stroke="#7d8594" strokeWidth="3" />
        <line x1="-54" y1="96" x2="54" y2="96" stroke="#454037" strokeWidth="3" />
        <path d="M -68 134 C -68 158 68 158 68 134" fill="none" stroke="#cfd4de" strokeWidth="7" strokeLinecap="round" />
      </g>
    </ParallaxLayer>

    <ForegroundFrame camState={camState} variant="doorframe" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.25} tint="silver" />
  </>
);

// ============================================================================
// 13. LAB — Forensics lab bench, microscope, test tubes, cold overhead lamp
// ============================================================================
const LabScene = ({camState, localFrame, seed}) => {
  const glow = 0.96 + 0.04 * Math.sin(localFrame * 0.06);

  return (
    <>
      <ArchiveRoomFar camState={camState} seed={seed} blindsMode="grid" cx="50%" cy="28%" />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <linearGradient id={`lb-cold-${seed}`} x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="rgba(224,234,248,0.34)" />
            <stop offset="55%" stopColor="rgba(195,212,232,0.11)" />
            <stop offset="100%" stopColor="rgba(195,212,232,0)" />
          </linearGradient>
        </defs>
        {/* Cold overhead laboratory fluorescent fixture */}
        <rect x="340" y="74" width="600" height="18" rx="4" fill="#2a313e" stroke="#8994a8" strokeWidth="2" />
        <rect x="366" y="88" width="548" height="8" rx="3" fill="#e8eff8" opacity={glow.toFixed(2)} />
        <polygon points="366,96 914,96 1140,560 140,560" fill={`url(#lb-cold-${seed})`} />

        {/* Background lab shelving & specimen jars */}
        <rect x="130" y="185" width="1020" height="10" fill="#2b313d" />
        {[175, 245, 315, 955, 1025, 1095].map((jx, idx) => (
          <g key={jx} opacity="0.58">
            <rect x={jx} y={idx % 2 === 0 ? 132 : 144} width="38" height={idx % 2 === 0 ? 53 : 41} rx="4" fill="#232934" stroke="#6c7688" strokeWidth="2" />
            <rect x={jx + 5} y={idx % 2 === 0 ? 124 : 136} width="28" height="10" fill="#464f60" />
          </g>
        ))}

        {/* Lab bench tabletop */}
        <polygon points="-200,425 1480,425 1480,860 -200,860" fill="#171b23" stroke="#5a6375" strokeWidth="4" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`lb-metal-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d8dce4" />
            <stop offset="48%" stopColor="#7a8292" />
            <stop offset="100%" stopColor="#2c323e" />
          </linearGradient>
          <radialGradient id={`lb-stage-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(245,204,122,0.85)" />
            <stop offset="55%" stopColor="rgba(235,176,82,0.24)" />
            <stop offset="100%" stopColor="rgba(235,176,82,0)" />
          </radialGradient>
        </defs>

        {/* LARGE VECTOR MICROSCOPE (left-center) */}
        <g transform="translate(505, 300)">
          {/* Weighted base */}
          <path d="M -112 132 L 116 132 L 96 98 L -90 98 Z" fill="#252a35" stroke="#a6aebd" strokeWidth="3" />
          <rect x="-124" y="130" width="252" height="16" rx="4" fill="#3a4150" stroke="#c7ccd6" strokeWidth="2" />
          {/* Illuminator lamp under stage (single muted amber accent) */}
          <circle cx="-12" cy="78" r="56" fill={`url(#lb-stage-${seed})`} />
          <rect x="-26" y="76" width="28" height="24" rx="4" fill="#2e3442" stroke="#9aa3b4" strokeWidth="2" />
          <ellipse cx="-12" cy="76" rx="12" ry="4" fill="#f6ce7c" />

          {/* Curved microscope arm */}
          <path
            d="M 52 100 C 102 45 104 -46 58 -102 L 24 -86 C 62 -36 60 36 18 98 Z"
            fill={`url(#lb-metal-${seed})`}
            stroke="#e4e8f0"
            strokeWidth="2.5"
          />
          {/* Specimen stage with glass slide */}
          <rect x="-86" y="34" width="144" height="12" rx="2" fill="#1e232d" stroke="#b6becd" strokeWidth="2.5" />
          <rect x="-54" y="28" width="84" height="6" fill="rgba(235,244,255,0.72)" stroke="#ffffff" strokeWidth="1" />
          {/* Focus knob */}
          <circle cx="62" cy="24" r="20" fill="#2c323e" stroke="#d5dae2" strokeWidth="3" />
          <circle cx="62" cy="24" r="9" fill="#d8a24a" />

          {/* Optical head & objective lenses */}
          <g transform="translate(-8, -78) rotate(-18)">
            <rect x="-22" y="-64" width="44" height="114" rx="6" fill={`url(#lb-metal-${seed})`} stroke="#eef1f6" strokeWidth="2.5" />
            {/* Binocular eyepieces */}
            <rect x="-32" y="-108" width="24" height="48" rx="4" fill="#1c2029" stroke="#c8ceda" strokeWidth="2.5" />
            <rect x="8" y="-108" width="24" height="48" rx="4" fill="#1c2029" stroke="#c8ceda" strokeWidth="2.5" />
            {/* Revolving nosepiece & objectives */}
            <ellipse cx="0" cy="54" rx="34" ry="12" fill="#292f3b" stroke="#aeb6c6" strokeWidth="2.5" />
            <rect x="-10" y="60" width="18" height="34" rx="2" fill="#cfd4de" stroke="#2f3542" strokeWidth="2" />
            <rect x="16" y="56" width="14" height="26" rx="2" transform="rotate(-24 23 68)" fill="#9da5b5" stroke="#2f3542" strokeWidth="1.8" />
          </g>
        </g>

        {/* TEST TUBE RACK & GLASS BEAKER (right-center) */}
        <g transform="translate(835, 336)">
          {/* Rack frame */}
          <rect x="-126" y="92" width="252" height="18" rx="3" fill="#323846" stroke="#9ea6b6" strokeWidth="2.2" />
          <rect x="-118" y="4" width="236" height="12" rx="2" fill="#3d4454" stroke="#b5bdc9" strokeWidth="2" />
          <rect x="-116" y="14" width="12" height="80" fill="#292f3c" />
          <rect x="104" y="14" width="12" height="80" fill="#292f3c" />

          {/* 5 glass test tubes with liquid levels */}
          {[-80, -40, 0, 40, 80].map((tx, idx) => (
            <g key={tx} transform={`translate(${tx}, 0)`}>
              <path
                d="M -12 -64 L 12 -64 L 12 72 A 12 12 0 0 1 -12 72 Z"
                fill="rgba(220,232,248,0.16)"
                stroke="#dce3ee"
                strokeWidth="2.4"
              />
              <rect x="-15" y="-68" width="30" height="6" rx="2" fill="#cfd6e2" />
              {/* Specimen fluid inside tube (one highlighted amber) */}
              <path
                d={`M -9 ${24 - (idx % 3) * 14} L 9 ${24 - (idx % 3) * 14} L 9 70 A 9 9 0 0 1 -9 70 Z`}
                fill={idx === 2 ? 'rgba(238,184,88,0.72)' : 'rgba(205,218,236,0.34)'}
              />
              {/* Glass highlight streak */}
              <line x1="-6" y1="-54" x2="-6" y2="56" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="labHood" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.85} tint="silver" />
    </>
  );
};

// ============================================================================
// 14. DNA — Large luminous cream/amber vector double helix in the dark
// ============================================================================
const DnaScene = ({camState, localFrame, seed}) => {
  const phase = localFrame * 0.032;
  const rungs = 22;

  // Compute helical strand points deterministically
  const ptsA = [];
  const ptsB = [];
  const pairs = [];
  for (let i = 0; i <= rungs; i++) {
    const t = i / rungs;
    const x = 190 + t * 900;
    const theta = t * Math.PI * 3.1 + phase;
    const amp = 96;
    const yA = 285 + Math.sin(theta) * amp;
    const yB = 285 - Math.sin(theta) * amp;
    const depth = Math.cos(theta);
    ptsA.push(`${x.toFixed(1)},${yA.toFixed(1)}`);
    ptsB.push(`${x.toFixed(1)},${yB.toFixed(1)}`);
    if (i > 0 && i < rungs) {
      pairs.push({x, yA, yB, depth, i});
    }
  }

  return (
    <>
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <radialGradient id={`dna-bg-${seed}`} cx="50%" cy="42%" r="68%">
            <stop offset="0%" stopColor="#1f232c" />
            <stop offset="52%" stopColor="#0d1015" />
            <stop offset="100%" stopColor="#040507" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#dna-bg-${seed})`} />
        {/* Subtle vertical electrophoresis ladder columns */}
        {[240, 420, 640, 860, 1040].map((lx, cIdx) => (
          <g key={lx} opacity="0.16">
            <line x1={lx} y1="60" x2={lx} y2="520" stroke="#7d8696" strokeWidth="1.5" strokeDasharray="4 8" />
            {[115, 168, 212, 294, 345, 410].map((by, rIdx) => (
              <rect
                key={by}
                x={lx - 26}
                y={by + ((cIdx * 17 + rIdx * 9) % 24)}
                width="52"
                height={rIdx % 2 === 0 ? 7 : 4}
                rx="2"
                fill={(cIdx + rIdx) % 4 === 0 ? '#e5aa50' : '#cfd6e2'}
              />
            ))}
          </g>
        ))}
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        {/* Concentric optical lab reticles behind the helix */}
        <circle cx="640" cy="285" r="245" fill="none" stroke="rgba(225,222,210,0.1)" strokeWidth="1.5" strokeDasharray="10 8" />
        <circle cx="640" cy="285" r="170" fill="none" stroke="rgba(228,172,82,0.14)" strokeWidth="1.5" />
        <line x1="120" y1="285" x2="1160" y2="285" stroke="rgba(225,228,236,0.08)" strokeWidth="1.5" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <radialGradient id={`dna-glow-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(244,194,104,0.3)" />
            <stop offset="55%" stopColor="rgba(232,224,205,0.09)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <filter id={`dna-bloom-${seed}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <ellipse cx="640" cy="285" rx="480" ry="185" fill={`url(#dna-glow-${seed})`} />

        <g transform="rotate(-8 640 285)" filter={`url(#dna-bloom-${seed})`}>
          {/* Base-pair rungs connecting the two strands */}
          {pairs.map(({x, yA, yB, depth, i}) => {
            const op = 0.35 + 0.65 * Math.abs(depth);
            const midY = (yA + yB) / 2;
            const isAmber = i % 3 === 0;
            return (
              <g key={i} opacity={op.toFixed(2)}>
                <line x1={x} y1={yA} x2={x} y2={midY} stroke="#ede5d0" strokeWidth="4" strokeLinecap="round" />
                <line x1={x} y1={midY} x2={x} y2={yB} stroke={isAmber ? '#edb356' : '#c6ccd8'} strokeWidth="4" strokeLinecap="round" />
                <circle cx={x} cy={midY} r="4.2" fill={isAmber ? '#f8d284' : '#f4eedc'} />
              </g>
            );
          })}

          {/* Backbones */}
          <polyline
            points={ptsA.join(' ')}
            fill="none"
            stroke="#f5eedc"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={ptsB.join(' ')}
            fill="none"
            stroke="#e4a64a"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glowing nodes along both strands */}
          {pairs.map(({x, yA, yB, depth, i}) => {
            const rA = 5.5 + (depth > 0 ? 3.2 : 0);
            const rB = 5.5 + (depth <= 0 ? 3.2 : 0);
            return (
              <g key={`n-${i}`}>
                <circle cx={x} cy={yA} r={rA} fill="#fff7e6" stroke="#c9b894" strokeWidth="1.5" />
                <circle cx={x} cy={yB} r={rB} fill="#f6c76d" stroke="#fff0cc" strokeWidth="1.5" />
              </g>
            );
          })}
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="labHood" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.0} tint="amber" />
    </>
  );
};

// ============================================================================
// 15. TRASH — Curbside night trash can + tied trash bags + distant glowing houses
// ============================================================================
const TrashScene = ({camState, localFrame, seed}) => (
  <>
    <NightSkyFar camState={camState} localFrame={localFrame} seed={seed} moonX={975} moonY={122} moonR={36} />

    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      {/* Distant neighborhood houses with tiny amber windows */}
      {[120, 460, 860, 1120].map((hx, idx) => (
        <g key={hx} opacity="0.82">
          <rect x={hx} y={idx % 2 === 0 ? 295 : 310} width="175" height="105" fill="#151921" stroke="#353c4a" strokeWidth="2" />
          <polygon
            points={`${hx - 16},${idx % 2 === 0 ? 298 : 312} ${hx + 88},${idx % 2 === 0 ? 242 : 258} ${hx + 191},${idx % 2 === 0 ? 298 : 312}`}
            fill="#101319"
            stroke="#464e5e"
            strokeWidth="2"
          />
          <rect x={hx + 28} y={idx % 2 === 0 ? 326 : 338} width="26" height="30" fill={idx === 1 ? '#e6a546' : '#252a34'} />
          <rect x={hx + 114} y={idx % 2 === 0 ? 326 : 338} width="26" height="30" fill={idx === 2 ? '#e6a546' : '#252a34'} />
        </g>
      ))}
      {/* Lawn & neighborhood street */}
      <rect x={-BLEED_X} y="395" width={SVG_W} height="465" fill="#101318" />
      <line x1={-BLEED_X} y1="436" x2={STAGE_W + BLEED_X} y2="436" stroke="#3c4352" strokeWidth="6" />
      <rect x={-BLEED_X} y="440" width={SVG_W} height="420" fill="#171a22" />
    </ParallaxLayer>

    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <defs>
        <linearGradient id={`tr-can-${seed}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#656e7e" />
          <stop offset="35%" stopColor="#aeb6c4" />
          <stop offset="72%" stopColor="#464d5b" />
          <stop offset="100%" stopColor="#1e222b" />
        </linearGradient>
        <radialGradient id={`tr-cone-${seed}`} cx="50%" cy="0%" r="90%">
          <stop offset="0%" stopColor="rgba(244,192,100,0.48)" />
          <stop offset="55%" stopColor="rgba(220,152,58,0.14)" />
          <stop offset="100%" stopColor="rgba(220,152,58,0)" />
        </radialGradient>
      </defs>

      {/* Streetlamp casting muted amber pool onto curb */}
      <g transform="translate(310, 62)">
        <rect x="-7" y="0" width="14" height="395" fill="#2a2f3b" stroke="#6f7788" strokeWidth="1.5" />
        <path d="M 0 18 Q 70 -10 148 16" fill="none" stroke="#7d8596" strokeWidth="7" />
        <ellipse cx="148" cy="20" rx="22" ry="8" fill="#f7d284" />
        <polygon points="130,24 166,24 440,420 -80,420" fill={`url(#tr-cone-${seed})`} />
      </g>

      {/* Sidewalk curb */}
      <rect x="-200" y="458" width="1680" height="22" fill="#464d5c" stroke="#858e9e" strokeWidth="2" />
      <ellipse cx="645" cy="472" rx="245" ry="28" fill="rgba(0,0,0,0.68)" />

      {/* Large corrugated curbside metal trash can */}
      <g transform="translate(565, 314)">
        <path
          d="M -92 -118 L 92 -118 L 76 146 L -76 146 Z"
          fill={`url(#tr-can-${seed})`}
          stroke="#cfd5e0"
          strokeWidth="2.8"
        />
        {/* Corrugated vertical ribs */}
        {[-58, -30, 0, 30, 58].map((rx) => (
          <line key={rx} x1={rx} y1="-112" x2={rx * 0.85} y2="140" stroke="rgba(18,22,28,0.46)" strokeWidth="5" />
        ))}
        {/* Side handles */}
        <path d="M -88 -54 C -114 -54 -114 -10 -84 -10" fill="none" stroke="#adb5c4" strokeWidth="6" strokeLinecap="round" />
        <path d="M 88 -54 C 114 -54 114 -10 84 -10" fill="none" stroke="#adb5c4" strokeWidth="6" strokeLinecap="round" />
        {/* Slightly crooked lid */}
        <g transform="translate(4, -128) rotate(-6)">
          <rect x="-102" y="-12" width="204" height="22" rx="5" fill="#7d8696" stroke="#dce2ec" strokeWidth="2.5" />
          <path d="M -26 -12 C -26 -32 26 -32 26 -12" fill="none" stroke="#cfd5e0" strokeWidth="6" />
        </g>
      </g>

      {/* Tied plastic trash bags beside the can */}
      <g transform="translate(748, 386)">
        <path
          d="M -78 78 C -96 22 -74 -48 -18 -64 L -32 -92 L 2 -82 L 26 -96 L 14 -64 C 72 -48 96 18 78 78 Z"
          fill="#171b23"
          stroke="#6b7485"
          strokeWidth="2.8"
        />
        <path d="M -42 -20 C -22 14 -26 42 -44 62 M 20 -30 C 40 2 38 36 22 58" fill="none" stroke="rgba(220,228,240,0.22)" strokeWidth="3" strokeLinecap="round" />
        {/* Amber neck tie */}
        <rect x="-24" y="-70" width="48" height="8" rx="3" fill="#d99d44" />
      </g>
      <g transform="translate(432, 412)">
        <path
          d="M -56 54 C -68 12 -52 -32 -12 -44 L -20 -64 L 4 -56 L 20 -66 L 10 -44 C 52 -32 68 12 56 54 Z"
          fill="#141820"
          stroke="#5c6475"
          strokeWidth="2.4"
        />
        <rect x="-16" y="-48" width="32" height="6" rx="2" fill="#c98e3b" />
      </g>
    </ParallaxLayer>

    <ForegroundFrame camState={camState} variant="branches" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.1} tint="silver" />
  </>
);

// ============================================================================
// 16. COURT — Empty courtroom, judge's bench silhouette, classical columns, wooden gavel (NO people)
// ============================================================================
const CourtScene = ({camState, localFrame, seed}) => (
  <>
    <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
      <defs>
        <linearGradient id={`ct-bg-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#090b0f" />
          <stop offset="55%" stopColor="#1b2029" />
          <stop offset="100%" stopColor="#0b0d12" />
        </linearGradient>
      </defs>
      <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#ct-bg-${seed})`} />
      {/* Tall arched courtroom night windows */}
      {[340, 640, 940].map((wx) => (
        <g key={wx} opacity="0.5">
          <path d={`M ${wx - 58} 320 L ${wx - 58} 135 A 58 58 0 0 1 ${wx + 58} 135 L ${wx + 58} 320 Z`} fill="#242b38" stroke="#5c6576" strokeWidth="4" />
          <line x1={wx} y1="77" x2={wx} y2="320" stroke="#363e4d" strokeWidth="4" />
          <line x1={wx - 58} y1="190" x2={wx + 58} y2="190" stroke="#363e4d" strokeWidth="4" />
        </g>
      ))}
    </ParallaxLayer>

    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <defs>
        <radialGradient id={`ct-amber-${seed}`} cx="50%" cy="32%" r="62%">
          <stop offset="0%" stopColor="rgba(234,174,78,0.28)" />
          <stop offset="56%" stopColor="rgba(218,162,76,0.08)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      {/* Classical fluted courtroom columns */}
      {[175, 415, 865, 1105].map((cx) => (
        <g key={cx}>
          <rect x={cx - 32} y="-80" width="64" height="580" fill="#1e222b" stroke="#636b7c" strokeWidth="2.5" />
          {[-16, 0, 16].map((fx) => (
            <line key={fx} x1={cx + fx} y1="-60" x2={cx + fx} y2="480" stroke="rgba(220,226,238,0.1)" strokeWidth="2" />
          ))}
          <rect x={cx - 44} y="66" width="88" height="18" rx="2" fill="#2d3340" stroke="#7d8596" strokeWidth="2" />
        </g>
      ))}
      {/* Wood-paneled rear wall & courtroom floor */}
      <rect x={-BLEED_X} y="340" width={SVG_W} height="130" fill="#161920" stroke="#454d5d" strokeWidth="3" />
      <rect x={-BLEED_X} y="468" width={SVG_W} height="390" fill="#0d0f14" />
      <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#ct-amber-${seed})`} />
    </ParallaxLayer>

    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <defs>
        <linearGradient id={`ct-wood-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#353b48" />
          <stop offset="55%" stopColor="#1f232c" />
          <stop offset="100%" stopColor="#12151c" />
        </linearGradient>
        <linearGradient id={`ct-gavel-${seed}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e8c37c" />
          <stop offset="55%" stopColor="#b98137" />
          <stop offset="100%" stopColor="#6c4516" />
        </linearGradient>
      </defs>

      {/* Architectural balance-scale crest above empty judge's bench */}
      <g transform="translate(640, 148)" opacity="0.88">
        <line x1="0" y1="-38" x2="0" y2="34" stroke="#d8a24a" strokeWidth="3.5" />
        <line x1="-54" y1="-18" x2="54" y2="-18" stroke="#e8c98a" strokeWidth="3" />
        <path d="M -54 -18 L -72 16 L -36 16 Z" fill="none" stroke="#d9d4c4" strokeWidth="2" />
        <path d="M 54 -18 L 36 16 L 72 16 Z" fill="none" stroke="#d9d4c4" strokeWidth="2" />
        <path d="M -76 16 Q -54 30 -32 16 M 32 16 Q 54 30 76 16" fill="none" stroke="#e8c98a" strokeWidth="3" />
        <rect x="-24" y="32" width="48" height="7" rx="2" fill="#d8a24a" />
      </g>

      {/* EMPTY JUDGE'S BENCH (multi-tiered, imposing, zero people) */}
      <g transform="translate(640, 345)">
        {/* Empty tall-backed judge chair silhouette behind bench */}
        <path d="M -56 -112 C -56 -144 56 -144 56 -112 L 62 -36 L -62 -36 Z" fill="#14171e" stroke="#6f7788" strokeWidth="2.5" />
        {/* Elevated bench desk */}
        <rect x="-335" y="-42" width="670" height="176" fill={`url(#ct-wood-${seed})`} stroke="#8e96a6" strokeWidth="3" />
        <rect x="-354" y="-54" width="708" height="18" rx="3" fill="#464d5c" stroke="#b5bdc9" strokeWidth="2.2" />
        {/* Recessed classical bench panels */}
        {[-290, -90, 110].map((px) => (
          <rect key={px} x={px} y="-14" width="180" height="118" fill="#181c24" stroke="#5f6778" strokeWidth="2.5" />
        ))}
        {/* Bench steps */}
        <rect x="-374" y="132" width="748" height="16" fill="#2c313d" stroke="#767e8f" strokeWidth="2" />

        {/* LARGE PROMINENT WOODEN GAVEL & SOUND BLOCK resting on bench center */}
        <g transform="translate(0, -64)">
          {/* Sound block */}
          <rect x="-74" y="-4" width="148" height="22" rx="4" fill="#2b2722" stroke="#d9b77c" strokeWidth="2.2" />
          <rect x="-60" y="-12" width="120" height="10" rx="2" fill="#453a2c" stroke="#e8c98d" strokeWidth="1.5" />
          {/* Gavel angled cleanly */}
          <g transform="translate(6, -34) rotate(-22)">
            {/* Handle */}
            <rect x="-6" y="-6" width="168" height="16" rx="7" fill={`url(#ct-gavel-${seed})`} stroke="#f8e1b0" strokeWidth="1.8" />
            {/* Gavel head */}
            <rect x="-46" y="-34" width="74" height="72" rx="8" fill={`url(#ct-gavel-${seed})`} stroke="#fff0cc" strokeWidth="2.5" />
            <rect x="-46" y="-22" width="74" height="9" fill="#5e3d14" opacity="0.55" />
            <rect x="-46" y="16" width="74" height="9" fill="#5e3d14" opacity="0.55" />
          </g>
        </g>
      </g>
    </ParallaxLayer>

    <ForegroundFrame camState={camState} variant="gallery" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.9} tint="amber" />
  </>
);

// ============================================================================
// CHAPTER CARD — Split card by " / " into centered cream serif lines + amber rules
// ============================================================================
const ChapterCard = ({card, frames, segIndex}) => {
  const localFrame = useCurrentFrame();
  const progress = localFrame / Math.max(1, frames - 1);
  const fadeLen = Math.min(FADE_FRAMES, Math.floor(frames / 3));
  const fadeIn = interpolate(localFrame, [0, fadeLen], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeOut = interpolate(localFrame, [frames - fadeLen, frames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(fadeIn, fadeOut);

  const lines = card.split(' / ').map((s) => s.trim()).filter(Boolean);
  const camState = {
    dx: interpolate(progress, [0, 1], [-12, 12]),
    dy: interpolate(progress, [0, 1], [6, -6]),
    zoom: interpolate(progress, [0, 1], [0.0, 0.06]),
  };
  const ruleWidth = interpolate(localFrame, [5, 28], [0, 260], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: '#050608', overflow: 'hidden', opacity}}>
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <radialGradient id={`card-bg-${segIndex}`} cx="50%" cy="46%" r="62%">
            <stop offset="0%" stopColor="#1e222b" />
            <stop offset="60%" stopColor="#0c0e13" />
            <stop offset="100%" stopColor="#040507" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#card-bg-${segIndex})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <rect x="86" y="74" width="1108" height="572" fill="none" stroke="rgba(235,226,207,0.08)" strokeWidth="2" />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={800 + segIndex * 19} intensity={0.85} tint="amber" />

      <AbsoluteFill
        style={{
          zIndex: 6,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${(1 + progress * 0.045).toFixed(4)})`,
          fontFamily: "Georgia, 'Times New Roman', serif",
        }}
      >
        {lines[0] && (
          <div
            style={{
              color: '#d8a656',
              fontSize: 18,
              letterSpacing: '0.42em',
              textTransform: 'uppercase',
              marginBottom: 22,
              textShadow: '0 2px 14px rgba(0,0,0,0.9)',
            }}
          >
            {lines[0]}
          </div>
        )}

        <div
          style={{
            width: ruleWidth,
            height: 1.5,
            background: 'linear-gradient(90deg, rgba(216,166,86,0), rgba(216,166,86,0.82), rgba(216,166,86,0))',
            marginBottom: 26,
          }}
        />

        {lines[1] && (
          <div
            style={{
              color: '#f2ead8',
              fontSize: 52,
              fontWeight: 700,
              letterSpacing: '0.13em',
              textTransform: 'uppercase',
              textAlign: 'center',
              padding: '0 64px',
              lineHeight: 1.2,
              textShadow: '0 6px 28px rgba(0,0,0,0.95)',
            }}
          >
            {lines[1]}
          </div>
        )}

        <div
          style={{
            width: ruleWidth * 0.62,
            height: 1.5,
            background: 'linear-gradient(90deg, rgba(216,166,86,0), rgba(216,166,86,0.75), rgba(216,166,86,0))',
            marginTop: 26,
            marginBottom: lines[2] ? 20 : 0,
          }}
        />

        {lines.slice(2).map((line, i) => (
          <div
            key={i}
            style={{
              color: '#cbc2ae',
              fontSize: 22,
              letterSpacing: '0.38em',
              textTransform: 'uppercase',
              textShadow: '0 2px 14px rgba(0,0,0,0.9)',
            }}
          >
            {line}
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};


// Ep11 additions (adapted from Neon Ep10 base after agy runs were killed by daemon restarts)
const BalloonsOverlay = ({camState, localFrame, x=880, y=210, scale=1}) => {
  const sway = Math.sin(localFrame*0.03)*8;
  return (
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={4}>
      <g transform={`translate(${x+sway},${y}) scale(${scale})`}>
        <path d="M0 90 C -20 170, 30 230, 0 320" fill="none" stroke="rgba(235,226,207,0.7)" strokeWidth="2.5"/>
        <path d="M130 70 C 110 160, 60 240, 10 320" fill="none" stroke="rgba(235,226,207,0.55)" strokeWidth="2.5"/>
        <ellipse cx="0" cy="0" rx="82" ry="96" fill="#8a4a2b" stroke="#d99a5b" strokeWidth="3"/>
        <ellipse cx="-26" cy="-34" rx="24" ry="38" fill="rgba(255,240,214,0.35)"/>
        <text x="0" y="-8" textAnchor="middle" fontFamily="Georgia,serif" fontSize="19" fill="#f5eedc">YOU'RE THE</text>
        <text x="0" y="18" textAnchor="middle" fontFamily="Georgia,serif" fontSize="19" fill="#f5eedc">GREATEST</text>
        <ellipse cx="138" cy="-28" rx="66" ry="80" fill="#3c414c" stroke="#9aa2b0" strokeWidth="3"/>
        <ellipse cx="116" cy="-58" rx="18" ry="30" fill="rgba(255,255,255,0.28)"/>
        <g transform="translate(0,330)">
          <path d="M-52 0 L52 0 L34 78 L-34 78 Z" fill="#2a2118" stroke="#c9a35f" strokeWidth="3"/>
          {[-38,-18,0,20,40].map((fx,i)=>(<g key={i}><circle cx={fx} cy={-14-(i%2)*16} r="17" fill={i%2?'#e8e0cc':'#9c3d34'} stroke="rgba(0,0,0,0.4)"/><circle cx={fx} cy={-14-(i%2)*16} r="7" fill={i%2?'#c9b98f':'#c96a5e'}/></g>))}
        </g>
      </g>
    </ParallaxLayer>
  );
};
const ClownDoorScene = (props) => (<><DoorstepScene {...props}/><BalloonsOverlay camState={props.camState} localFrame={props.localFrame} x={905} y={205} scale={0.92}/></>);
const BalloonsScene = (props) => (<><HouseScene {...props}/><BalloonsOverlay camState={props.camState} localFrame={props.localFrame} x={600} y={215} scale={1.25}/></>);
const CarScene = ({camState, localFrame, seed}) => {
  const roll = Math.sin(localFrame*0.02)*6;
  return (<>
    <NightSkyFar camState={camState} localFrame={localFrame} seed={seed}/>
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <rect x="-200" y="470" width="1680" height="390" fill="#101218"/>
      <line x1="-200" y1="545" x2="1480" y2="545" stroke="rgba(235,226,207,0.35)" strokeWidth="5" strokeDasharray="70 46"/>
      {[120,430,760,1090].map((tx,i)=>(<g key={i} transform={`translate(${tx},470)`}><path d="M0 0 L14 -150 L28 0 Z" fill="#0b0d12"/><circle cx="14" cy="-170" r="62" fill="#12151d"/></g>))}
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <g transform={`translate(${640+roll},395)`}>
        <ellipse cx="0" cy="128" rx="430" ry="30" fill="rgba(0,0,0,0.7)"/>
        <path d="M-400 70 C-390 18,-300 -2,-190 -8 L-120 -72 C-40 -92,120 -92,200 -70 L300 -18 C380 -8,415 22,410 70 L392 104 L-378 104 Z" fill="#d8d3c4" stroke="#8f8a7c" strokeWidth="4"/>
        <path d="M-150 -70 L-115 -14 L150 -14 L185 -68" fill="none" stroke="#565d6a" strokeWidth="5"/><rect x="-120" y="-38" width="280" height="26" rx="10" fill="#3a2e22"/>
        <rect x="-400" y="52" width="810" height="16" fill="#8a4a2b" opacity="0.85"/>
        <circle cx="-255" cy="104" r="58" fill="#0c0e12" stroke="#6b7280" strokeWidth="8"/><circle cx="-255" cy="104" r="24" fill="#c9c2ae"/>
        <circle cx="262" cy="104" r="58" fill="#0c0e12" stroke="#6b7280" strokeWidth="8"/><circle cx="262" cy="104" r="24" fill="#c9c2ae"/>
        <ellipse cx="398" cy="42" rx="18" ry="12" fill="#f6d186"/>
      </g>
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="bushes"/>
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed+50} intensity={1} tint="amber"/>
  </>);
};
const RingsOverlay = ({camState, localFrame}) => {
  const bob=Math.sin(localFrame*0.025)*7;
  return (<ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={4}>
    <g transform={`translate(640,${268+bob})`}>
      <circle cx="-72" cy="0" r="105" fill="none" stroke="#d9b36c" strokeWidth="17"/>
      <circle cx="78" cy="18" r="105" fill="none" stroke="#b98f45" strokeWidth="17"/>
      <path d="M-72 -132 L-38 -178 L-72 -205 L-106 -178 Z" fill="#e9e2cf" stroke="#9aa2b0" strokeWidth="3"/>
      <text x="0" y="205" textAnchor="middle" fontFamily="Georgia,serif" fontSize="30" letterSpacing="6" fill="#ebe2cf">LAS VEGAS — 2002</text>
    </g></ParallaxLayer>);
};
const WeddingScene = (props)=>(<><LettersScene {...props}/><RingsOverlay camState={props.camState} localFrame={props.localFrame}/></>);
const PrisonGateScene = ({camState, localFrame, seed}) => (<>
  <NightSkyFar camState={camState} localFrame={localFrame} seed={seed}/>
  <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
    <rect x="880" y="120" width="150" height="360" fill="#14171e" stroke="#2d313b" strokeWidth="4"/>
    <path d="M865 125 L955 62 L1045 125 Z" fill="#1d212a"/>
    <rect x="928" y="165" width="54" height="44" fill="#e8b96a" opacity="0.85"/>
  </ParallaxLayer>
  <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
    <rect x="-200" y="505" width="1680" height="355" fill="#0d0f14"/>
    {Array.from({length:25},(_,i)=>(<rect key={i} x={-160+i*62} y="150" width="13" height="380" fill="#232833" stroke="#454c5a" strokeWidth="1.5"/>))}
    <rect x="-200" y="205" width="1680" height="16" fill="#2c323e"/>
    <rect x="-200" y="430" width="1680" height="16" fill="#2c323e"/>
    <circle cx="640" cy="330" r="52" fill="none" stroke="#c9a35f" strokeWidth="7"/>
    <rect x="622" y="352" width="36" height="52" rx="6" fill="#c9a35f"/>
  </ParallaxLayer>
  <ForegroundFrame camState={camState} variant="bushes"/>
  <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed+50} intensity={1.1}/>
</>);

// ============================================================================
// SCENE BEAT — Exact timing, 4+1 parallax scene, top label, word-by-word caption
// ============================================================================
const SceneBeat = ({scene, segIndex}) => {
  const localFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const effectiveFps = fps || DATA.fps || 30;
  const globalSec = (scene.start + localFrame) / effectiveFps;

  const progress = localFrame / Math.max(1, scene.frames - 1);
  const camState = getCameraState(scene.cam, segIndex, progress);

  const fadeLen = Math.min(FADE_FRAMES, Math.floor(scene.frames / 4));
  const fadeIn = interpolate(localFrame, [0, fadeLen], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeOut = interpolate(localFrame, [scene.frames - fadeLen, scene.frames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(fadeIn, fadeOut);

  const seed = 100 + segIndex * 31;
  const props = {camState, localFrame, seed};

  let visual = null;
  switch (scene.kind) {
    case 'doorstep':
      visual = <DoorstepScene {...props} />;
      break;
    case 'portrait':
      visual = <PortraitCardScene {...props} gender="female" />;
      break;
    case 'portraitMan':
      visual = <PortraitCardScene {...props} gender="male" />;
      break;
    case 'house':
      visual = <HouseScene {...props} />;
      break;
    case 'restaurant':
      visual = <RestaurantScene {...props} variant={1} />;
      break;
    case 'restaurant2':
      visual = <RestaurantScene {...props} variant={2} />;
      break;
    case 'safe':
      visual = <SafeScene {...props} />;
      break;
    case 'interiorDark':
      visual = <InteriorDarkScene {...props} />;
      break;
    case 'evidence':
      visual = <EvidenceScene {...props} />;
      break;
    case 'phone':
      visual = <PhoneScene {...props} />;
      break;
    case 'letters':
      visual = <LettersScene {...props} />;
      break;
    case 'coldfile':
      visual = <ColdFileScene {...props} />;
      break;
    case 'lab':
      visual = <LabScene {...props} />;
      break;
    case 'dna':
      visual = <DnaScene {...props} />;
      break;
    case 'trash':
      visual = <TrashScene {...props} />;
      break;
    case 'court':
      visual = <CourtScene {...props} />;
      break;

    case 'clownDoor':
      visual = <ClownDoorScene {...props} />;
      break;
    case 'balloons':
      visual = <BalloonsScene {...props} />;
      break;
    case 'car':
    case 'arrest':
      visual = <CarScene {...props} />;
      break;
    case 'portraitWoman':
      visual = <PortraitCardScene {...props} gender="male" />;
      break;
    case 'costumeShop':
    case 'carlot':
    case 'restaurantVA':
      visual = <RestaurantScene {...props} variant={2} />;
      break;
    case 'wedding':
      visual = <WeddingScene {...props} />;
      break;
    case 'prisonGate':
      visual = <PrisonGateScene {...props} />;
      break;
    default:
      visual = <ColdFileScene {...props} />;
  }

  const audioBaseSec = (scene.audioOffsetMs || 0) / 1000;
  const captionFontSize = (scene.text || '').length > 245 ? 26.5 : 28.5;

  return (
    <AbsoluteFill style={{backgroundColor: '#050608', overflow: 'hidden', opacity}}>
      {visual}

      {/* Top readability scrim + uppercase tracked cream label */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 88,
          zIndex: 8,
          background: 'linear-gradient(180deg, rgba(4,5,7,0.84) 0%, rgba(4,5,7,0.36) 62%, rgba(4,5,7,0) 100%)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 20,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            color: '#ebe2cf',
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            textAlign: 'center',
            padding: '0 40px',
            textShadow: '0 2px 10px rgba(0,0,0,0.98), 0 0 18px rgba(0,0,0,0.92)',
          }}
        >
          {scene.label}
        </div>
      </div>

      {/* Bottom dark caption box (~1000px wide, serif ~29px), all words visible from start */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 18,
          zIndex: 9,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: 1000,
            padding: '14px 26px 16px 26px',
            borderRadius: 6,
            background: 'rgba(6, 7, 10, 0.86)',
            border: '1px solid rgba(235, 226, 207, 0.15)',
            boxShadow: '0 10px 34px rgba(0, 0, 0, 0.8)',
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: captionFontSize,
            lineHeight: 1.3,
            textAlign: 'center',
            letterSpacing: '0.01em',
          }}
        >
          {(scene.words || []).map((word, idx) => {
            const wordStart = audioBaseSec + word.s;
            const wordEnd = audioBaseSec + word.e;
            const isActive =
              (globalSec >= wordStart && globalSec < wordEnd) ||
              (idx === 0 && word.s === 0 && globalSec >= wordStart - 0.01 && globalSec < wordEnd);
            const isPassed = globalSec >= wordEnd;

            const color = isActive
              ? '#f6d186'
              : isPassed
                ? 'rgba(235, 228, 214, 0.68)'
                : 'rgba(235, 228, 214, 0.34)';

            return (
              <span
                key={`${idx}-${word.w}`}
                style={{
                  color,
                  fontWeight: isActive ? 700 : 400,
                  textShadow: isActive
                    ? '0 0 14px rgba(240, 184, 88, 0.45), 0 2px 6px rgba(0, 0, 0, 0.95)'
                    : '0 1px 4px rgba(0, 0, 0, 0.85)',
                }}
              >
                {word.w}
                {idx < scene.words.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Subtle vignette + steady deterministic grain (NO flicker)
const FilmOverlay = () => (
  <AbsoluteFill style={{zIndex: 20, pointerEvents: 'none'}}>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.44) 84%, rgba(0,0,0,0.8) 100%)',
      }}
    />
    <svg
      width={STAGE_W}
      height={STAGE_H}
      style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.036,
        mixBlendMode: 'overlay',
      }}
    >
      <defs>
        <filter id="ep10-static-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed={7} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect x="0" y="0" width={STAGE_W} height={STAGE_H} filter="url(#ep10-static-grain)" />
    </svg>
  </AbsoluteFill>
);

export const Ep11 = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#050608', overflow: 'hidden'}}>
      <Audio src={staticFile('narration.mp3')} />

      {DATA.segments.map((seg, idx) => (
        <Sequence key={`${seg.card ? 'card' : seg.kind}-${seg.start}`} from={seg.start} durationInFrames={seg.frames}>
          {seg.card ? (
            <ChapterCard card={seg.card} frames={seg.frames} segIndex={idx} />
          ) : (
            <SceneBeat scene={seg} segIndex={idx} />
          )}
        </Sequence>
      ))}

      <FilmOverlay />
    </AbsoluteFill>
  );
};
