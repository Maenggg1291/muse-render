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

function generateSnow(seed, count) {
  const rng = createRng(seed);
  return Array.from({length: count}, () => ({
    x: -160 + rng() * (STAGE_W + 320),
    y: -120 + rng() * (STAGE_H + 200),
    r: 1.1 + rng() * 1.8,
    vx: -0.35 + rng() * 0.18,
    vy: 0.65 + rng() * 0.75,
    alpha: 0.2 + rng() * 0.32,
    phase: rng() * Math.PI * 2,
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
// 1. MALL (NEW) — Large night shopping mall, amber windows, blank sign, vast parking lot, lone car, lot lamps, light snow
// ============================================================================
const MallScene = ({camState, localFrame, seed}) => {
  const glow = 0.96 + 0.04 * Math.sin(localFrame * 0.045);
  const snow = React.useMemo(() => generateSnow(seed + 19, 38), [seed]);

  return (
    <>
      <NightSkyFar
        camState={camState}
        localFrame={localFrame}
        seed={seed}
        moonX={985}
        moonY={126}
        moonR={35}
        hillPath="M -200 398 Q 160 376 520 392 T 1080 380 T 1480 396 L 1480 860 L -200 860 Z"
      />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        {/* Distant winter treeline & perimeter highway silhouette */}
        <path
          d="M -200 402 L -115 335 L -30 372 L 58 320 L 152 368 L 228 345 L 1060 345 L 1148 318 L 1240 364 L 1355 328 L 1480 374 L 1480 860 L -200 860 Z"
          fill="#0e1116"
        />
        {/* Distant perimeter light poles */}
        {[92, 1188].map((px) => (
          <g key={px} opacity="0.7">
            <rect x={px} y="248" width="5" height="145" fill="#232833" />
            <circle cx={px + 2.5} cy="248" r="5" fill="#e8b865" />
            <circle cx={px + 2.5} cy="248" r="24" fill="rgba(235,178,86,0.16)" />
          </g>
        ))}
        {/* Expansive winter parking lot dark ground plane */}
        <rect x={-BLEED_X} y="388" width={SVG_W} height="472" fill="#11141a" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`ml-wall-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#282d38" />
            <stop offset="100%" stopColor="#171a22" />
          </linearGradient>
          <linearGradient id={`ml-win-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f4c772" />
            <stop offset="56%" stopColor="#d3923a" />
            <stop offset="100%" stopColor="#724c1b" />
          </linearGradient>
          <linearGradient id={`ml-lot-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#191d25" />
            <stop offset="100%" stopColor="#090b0f" />
          </linearGradient>
          <radialGradient id={`ml-cone-${seed}`} cx="50%" cy="6%" r="92%">
            <stop offset="0%" stopColor={`rgba(246,196,104,${(0.54 * glow).toFixed(3)})`} />
            <stop offset="48%" stopColor="rgba(222,154,60,0.14)" />
            <stop offset="100%" stopColor="rgba(222,154,60,0)" />
          </radialGradient>
        </defs>

        {/* Vast parking lot asphalt with perspective parking stall lines */}
        <polygon points="-200,388 1480,388 1480,760 -200,760" fill={`url(#ml-lot-${seed})`} />
        {[-120, 60, 240, 420, 600, 780, 960, 1140, 1320].map((sx, idx) => (
          <line
            key={idx}
            x1={sx}
            y1="406"
            x2={sx + (sx - 640) * 0.55}
            y2="560"
            stroke="rgba(228,224,212,0.22)"
            strokeWidth="4"
          />
        ))}
        {/* Horizontal lane divider line across the parking lot */}
        <line x1="-180" y1="472" x2="1460" y2="472" stroke="rgba(228,224,212,0.16)" strokeWidth="3" strokeDasharray="36 24" />
        {/* Mall sidewalk apron & curb */}
        <rect x="196" y="378" width="888" height="12" fill="#464d5c" />
        <ellipse cx="640" cy="396" rx="340" ry="18" fill="rgba(240,184,88,0.18)" />

        {/* LARGE 1970s NIGHT SHOPPING MALL BUILDING */}
        <g>
          {/* Left & Right anchor store wings */}
          <rect x="215" y="210" width="268" height="170" fill={`url(#ml-wall-${seed})`} stroke="#636c7e" strokeWidth="2.5" />
          <rect x="797" y="210" width="268" height="170" fill={`url(#ml-wall-${seed})`} stroke="#636c7e" strokeWidth="2.5" />
          {/* Raised central mall entrance atrium */}
          <rect x="470" y="148" width="340" height="232" fill="#2c323e" stroke="#858e9f" strokeWidth="3" />
          {/* Roofline parapet cap */}
          <rect x="206" y="202" width="272" height="12" fill="#14171f" stroke="#7d8696" strokeWidth="2" />
          <rect x="802" y="202" width="272" height="12" fill="#14171f" stroke="#7d8696" strokeWidth="2" />
          <rect x="460" y="140" width="360" height="14" fill="#14171f" stroke="#9aa3b4" strokeWidth="2.5" />

          {/* Architectural vertical masonry ribs */}
          {[250, 310, 370, 430, 850, 910, 970, 1030].map((rx) => (
            <line key={rx} x1={rx} y1="212" x2={rx} y2="378" stroke="rgba(220,226,238,0.08)" strokeWidth="2" />
          ))}

          {/* BLANK illuminated rectangular mall sign box (NO brand text) */}
          <rect x="504" y="166" width="272" height="50" rx="4" fill="#e9e0ca" stroke="#363c48" strokeWidth="5" />
          <rect x="516" y="176" width="248" height="30" fill="rgba(242,194,104,0.34)" />

          {/* Cantilevered entrance canopy */}
          <polygon points="448,236 832,236 816,256 464,256" fill="#151820" stroke="#9098a8" strokeWidth="2.5" />
          {[500, 570, 640, 710, 780].map((cx) => (
            <ellipse key={cx} cx={cx} cy="256" rx="14" ry="3.5" fill="#f7d58b" opacity="0.88" />
          ))}

          {/* Large glowing amber central glass mall foyer */}
          <rect x="506" y="256" width="268" height="122" fill={`url(#ml-win-${seed})`} stroke="#14171e" strokeWidth="5" />
          {[560, 614, 666, 720].map((mx) => (
            <line key={mx} x1={mx} y1="256" x2={mx} y2="378" stroke="#1b2029" strokeWidth="4" />
          ))}
          <line x1="506" y1="306" x2="774" y2="306" stroke="#1b2029" strokeWidth="4" />
          {/* Entrance door pulls */}
          <rect x="634" y="330" width="4" height="18" fill="#f2ead8" />
          <rect x="642" y="330" width="4" height="18" fill="#f2ead8" />

          {/* Left & right wide glowing amber store windows */}
          {[246, 840].map((wx) => (
            <g key={wx}>
              <rect x={wx} y="274" width="194" height="86" fill={`url(#ml-win-${seed})`} stroke="#14171e" strokeWidth="5" />
              <line x1={wx + 64} y1="274" x2={wx + 64} y2="360" stroke="#1c212a" strokeWidth="3.5" />
              <line x1={wx + 130} y1="274" x2={wx + 130} y2="360" stroke="#1c212a" strokeWidth="3.5" />
              <rect x={wx + 12} y="330" width="170" height="28" fill="rgba(22,20,18,0.44)" />
            </g>
          ))}
        </g>

        {/* ONE SOLITARY 1970s SEDAN parked out alone in the vast dark lot */}
        <g transform="translate(835, 444) scale(0.42)">
          <ellipse cx="0" cy="46" rx="225" ry="22" fill="rgba(0,0,0,0.75)" />
          <path
            d="M -205 22 L -198 -12 L -102 -18 L -62 -66 L 74 -66 L 118 -18 L 204 -10 L 210 22 L 194 34 L -192 34 Z"
            fill="#a9a08d"
            stroke="#59554c"
            strokeWidth="4"
          />
          <polygon points="-86,-18 -54,-56 66,-56 102,-18" fill="#181c24" stroke="#6f7786" strokeWidth="3" />
          <line x1="6" y1="-56" x2="6" y2="-18" stroke="#858d9c" strokeWidth="4" />
          <circle cx="-122" cy="34" r="28" fill="#0d0f14" stroke="#6c7484" strokeWidth="5" />
          <circle cx="-122" cy="34" r="11" fill="#c9c2ae" />
          <circle cx="128" cy="34" r="28" fill="#0d0f14" stroke="#6c7484" strokeWidth="5" />
          <circle cx="128" cy="34" r="11" fill="#c9c2ae" />
          <rect x="-208" y="4" width="12" height="10" rx="2" fill="#d9a14a" opacity="0.7" />
        </g>

        {/* Tall amber parking lot light poles */}
        {[205, 1075].map((lx) => {
          const armDir = lx > 640 ? -1 : 1;
          return (
            <g key={lx} transform={`translate(${lx}, 92)`}>
              <rect x="-6" y="0" width="12" height="370" fill="#292e3a" stroke="#6e7686" strokeWidth="1.5" />
              <path d={`M 0 12 Q ${armDir * 34} -8 ${armDir * 68} 6`} fill="none" stroke="#7d8596" strokeWidth="6" />
              <ellipse cx={armDir * 68} cy="10" rx="18" ry="7" fill="#f7d58b" />
              <polygon
                points={`${armDir * 56},16 ${armDir * 80},16 ${armDir * 68 + 165},380 ${armDir * 68 - 165},380`}
                fill={`url(#ml-cone-${seed})`}
              />
            </g>
          );
        })}

        {/* Subtle deterministic winter snow drifting gently */}
        {snow.map((fl, idx) => {
          const sx = ((fl.x + localFrame * fl.vx + Math.sin(localFrame * 0.03 + fl.phase) * 14 + 1600) % 1600) - 160;
          const sy = ((fl.y + localFrame * fl.vy + 900) % 900) - 120;
          return <circle key={idx} cx={sx.toFixed(1)} cy={sy.toFixed(1)} r={fl.r} fill={`rgba(242,240,234,${fl.alpha.toFixed(3)})`} />;
        })}
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="bushes" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.05} tint="amber" />
    </>
  );
};

// ============================================================================
// 2 & 3. PORTRAIT (Female: Michelle Martinko) & PORTRAIT MAN (Male: Jerry Burns)
// ============================================================================
const PortraitCardScene = ({camState, localFrame, seed, gender}) => {
  const isFemale = gender === 'female';
  const tilt = isFemale ? -3.2 : 3.0;
  const captionText = isFemale ? 'ROBERT P. CLARK' : 'ROBERT P. CLARK';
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
// 4. BANQUET (NEW) — Dark banquet hall, round vector tables, small amber candles, distant stage/curtains
// ============================================================================
const BanquetScene = ({camState, localFrame, seed}) => {
  const flame = 0.94 + 0.06 * Math.sin(localFrame * 0.07);

  const renderRoundTable = (cx, cy, scale, isHero) => (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {/* Floor shadow */}
      <ellipse cx="0" cy="128" rx="198" ry="26" fill="rgba(0,0,0,0.72)" />
      {/* Back empty banquet chairs (silhouettes) */}
      {[-138, -52, 52, 138].map((chx, i) => (
        <g key={i} transform={`translate(${chx}, -22)`}>
          <path d="M -22 36 L -20 -42 C -20 -58 20 -58 20 -42 L 22 36 Z" fill="#181c24" stroke="#5c6475" strokeWidth="2.2" />
          <path d="M -12 -36 C -12 -46 12 -46 12 -36 L 12 4 L -12 4 Z" fill="#101319" />
        </g>
      ))}
      {/* Draped tablecloth skirt */}
      <path
        d="M -182 0 L 182 0 L 194 126 Q 96 144 0 134 Q -96 144 -194 126 Z"
        fill={`url(#bq-cloth-${seed})`}
        stroke="#7b776e"
        strokeWidth="2.2"
      />
      {/* Vertical drape fold lines */}
      {[-124, -62, 0, 62, 124].map((fx) => (
        <line key={fx} x1={fx} y1="18" x2={fx * 1.05} y2="128" stroke="rgba(28,30,36,0.28)" strokeWidth="3" />
      ))}
      {/* Round tabletop ellipse */}
      <ellipse cx="0" cy="0" rx="182" ry="42" fill="#e8e0ce" stroke="#fff7e6" strokeWidth="2.2" />
      <ellipse cx="0" cy="0" rx="166" ry="34" fill="none" stroke="rgba(65,60,52,0.18)" strokeWidth="1.5" />
      {/* Minimal monochrome place settings (plates & goblets) */}
      {[-116, -42, 42, 116].map((px, i) => (
        <g key={i} transform={`translate(${px}, ${i === 1 || i === 2 ? 16 : 6})`}>
          <ellipse cx="0" cy="0" rx="22" ry="6.5" fill="#d3cab6" stroke="#7c7567" strokeWidth="1.5" />
          <line x1="22" y1="-2" x2="22" y2="-16" stroke="#b6becb" strokeWidth="1.8" />
          <ellipse cx="22" cy="-21" rx="6" ry="7" fill="rgba(235,240,248,0.22)" stroke="#cfd6e2" strokeWidth="1.5" />
        </g>
      ))}
      {/* Small amber candles centerpiece */}
      <ellipse cx="0" cy="-12" rx={isHero ? 115 : 85} ry={isHero ? 42 : 30} fill={`url(#bq-candle-${seed})`} />
      {(isHero ? [-24, 0, 24] : [0]).map((kx, idx) => {
        const kh = idx === 1 || !isHero ? 36 : 26;
        return (
          <g key={kx} transform={`translate(${kx}, -8)`}>
            <rect x="-8" y={-kh} width="16" height={kh + 8} rx="2" fill="#f3ebd8" stroke="#857d6e" strokeWidth="1.5" />
            <ellipse cx="0" cy={-kh - 8} rx="5.5" ry={(10 * flame).toFixed(1)} fill="#f4bc58" />
            <ellipse cx="0" cy={-kh - 6} rx="2.5" ry={(5.5 * flame).toFixed(1)} fill="#fff6dc" />
          </g>
        );
      })}
      {/* Foreground flanking chair backs */}
      {[-162, 162].map((fx) => (
        <g key={fx} transform={`translate(${fx}, 34)`}>
          <path d="M -22 86 L -20 -16 C -20 -32 20 -32 20 -16 L 22 86 Z" fill="#12151c" stroke="#4f5766" strokeWidth="2" />
        </g>
      ))}
    </g>
  );

  return (
    <>
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <radialGradient id={`bq-bg-${seed}`} cx="50%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#252934" />
            <stop offset="56%" stopColor="#12151c" />
            <stop offset="100%" stopColor="#050608" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#bq-bg-${seed})`} />
        {/* Distant arched banquet hall wall panels */}
        {[220, 440, 840, 1060].map((wx) => (
          <path
            key={wx}
            d={`M ${wx - 58} 340 L ${wx - 58} 130 A 58 58 0 0 1 ${wx + 58} 130 L ${wx + 58} 340 Z`}
            fill="#171b23"
            stroke="#323846"
            strokeWidth="3"
            opacity="0.65"
          />
        ))}
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`bq-stage-${seed}`} cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="rgba(235,182,92,0.24)" />
            <stop offset="55%" stopColor="rgba(220,178,108,0.06)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        {/* Distant raised stage & parted pleated curtains */}
        <rect x="240" y="72" width="800" height="270" fill="#101319" stroke="#363d4c" strokeWidth="3" />
        <ellipse cx="640" cy="220" rx="310" ry="135" fill={`url(#bq-stage-${seed})`} />

        {/* Stage riser & empty choir music stand / podium silhouette */}
        <rect x="220" y="318" width="840" height="26" fill="#232833" stroke="#626a7b" strokeWidth="2.2" />
        <g transform="translate(640, 266)" opacity="0.72">
          <rect x="-24" y="-22" width="48" height="24" rx="2" fill="#2b313e" stroke="#7d8696" strokeWidth="2" />
          <line x1="0" y1="2" x2="0" y2="50" stroke="#7d8696" strokeWidth="4" />
          <path d="M -22 52 L 0 44 L 22 52" fill="none" stroke="#7d8696" strokeWidth="3.5" />
        </g>

        {/* Left & right heavy pleated stage curtains */}
        <path d="M 236 72 L 420 72 C 392 175 352 252 310 318 L 236 318 Z" fill="#1c202a" stroke="#586070" strokeWidth="2.5" />
        <path d="M 1044 72 L 860 72 C 888 175 928 252 970 318 L 1044 318 Z" fill="#1c202a" stroke="#586070" strokeWidth="2.5" />
        {[275, 315, 355, 925, 965, 1005].map((cx) => (
          <line key={cx} x1={cx} y1="74" x2={cx + (cx < 640 ? -24 : 24)} y2="316" stroke="rgba(225,228,238,0.1)" strokeWidth="2" />
        ))}
        {/* Stage valance */}
        <path d="M 225 68 L 1055 68 L 1055 104 Q 848 128 640 104 Q 432 128 225 104 Z" fill="#151820" stroke="#687082" strokeWidth="2.5" />

        {/* Subtle overhead chandeliers */}
        {[380, 900].map((chx) => (
          <g key={chx} transform={`translate(${chx}, 102)`} opacity="0.78">
            <line x1="0" y1="-60" x2="0" y2="0" stroke="#6d7585" strokeWidth="2.5" />
            <ellipse cx="0" cy="8" rx="44" ry="10" fill="none" stroke="#a6aebc" strokeWidth="2.5" />
            {[-32, -12, 12, 32].map((bx) => (
              <circle key={bx} cx={bx} cy="3" r="4" fill="#f4c772" />
            ))}
          </g>
        ))}

        {/* Dark ballroom floor */}
        <rect x={-BLEED_X} y="344" width={SVG_W} height="516" fill="#0d0f15" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`bq-cloth-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dcd4c0" />
            <stop offset="52%" stopColor="#a9a292" />
            <stop offset="100%" stopColor="#5d5a52" />
          </linearGradient>
          <radialGradient id={`bq-candle-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(248,198,104,${(0.75 * flame).toFixed(3)})`} />
            <stop offset="48%" stopColor="rgba(226,154,58,0.22)" />
            <stop offset="100%" stopColor="rgba(226,154,58,0)" />
          </radialGradient>
        </defs>

        {renderRoundTable(295, 386, 0.78, false)}
        {renderRoundTable(985, 386, 0.78, false)}
        {renderRoundTable(640, 412, 1.0, true)}
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="gallery" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.9} tint="amber" />
    </>
  );
};

// ============================================================================
// 5. CAR & ARREST — 1970s full-size sedan (tan/cream muted) in night parking lot; arrest cruiser variant
// ============================================================================
const CarScene = ({camState, localFrame, seed, mode = 'buick'}) => {
  const isArrest = mode === 'arrest';
  const glow = 0.95 + 0.05 * Math.sin(localFrame * 0.05);
  const beaconPulse = 0.72 + 0.28 * Math.sin(localFrame * 0.14);

  return (
    <>
      <NightSkyFar
        camState={camState}
        localFrame={localFrame}
        seed={seed}
        moonX={isArrest ? 245 : 960}
        moonY={128}
        moonR={36}
        hillPath="M -200 412 Q 220 388 640 402 T 1480 398 L 1480 860 L -200 860 Z"
      />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        {/* Distant low mall/commercial silhouette along far edge of lot */}
        <rect x="90" y="294" width="1100" height="118" fill="#141820" stroke="#313846" strokeWidth="2.5" />
        {[175, 365, 555, 765, 955].map((wx, idx) => (
          <rect
            key={wx}
            x={wx}
            y="330"
            width="124"
            height="48"
            fill={idx === 2 ? 'rgba(232,174,78,0.44)' : 'rgba(210,164,84,0.16)'}
            stroke="#2a303d"
            strokeWidth="3"
          />
        ))}
        {/* Dark parking lot ground */}
        <rect x={-BLEED_X} y="410" width={SVG_W} height="450" fill="#11141a" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`cr-body-${seed}`} x1="0" y1="0" x2="0" y2="1">
            {isArrest ? (
              <>
                <stop offset="0%" stopColor="#3c4352" />
                <stop offset="50%" stopColor="#20252f" />
                <stop offset="100%" stopColor="#0f1218" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#d8ceb8" />
                <stop offset="52%" stopColor="#b2a791" />
                <stop offset="100%" stopColor="#6c6558" />
              </>
            )}
          </linearGradient>
          <radialGradient id={`cr-lamp-${seed}`} cx="50%" cy="6%" r="90%">
            <stop offset="0%" stopColor={`rgba(246,196,104,${(0.54 * glow).toFixed(3)})`} />
            <stop offset="50%" stopColor="rgba(222,154,60,0.14)" />
            <stop offset="100%" stopColor="rgba(222,154,60,0)" />
          </radialGradient>
          <radialGradient id={`cr-beacon-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(255,220,142,${(0.85 * beaconPulse).toFixed(3)})`} />
            <stop offset="45%" stopColor={`rgba(232,164,62,${(0.32 * beaconPulse).toFixed(3)})`} />
            <stop offset="100%" stopColor="rgba(232,164,62,0)" />
          </radialGradient>
        </defs>

        {/* Parking lot asphalt & painted white parking stall lines */}
        <rect x={-BLEED_X} y="416" width={SVG_W} height="380" fill="#141820" />
        {[-120, 120, 360, 600, 840, 1080, 1320].map((sx, idx) => (
          <line
            key={idx}
            x1={sx}
            y1="422"
            x2={sx + (sx - 640) * 0.42}
            y2="542"
            stroke="rgba(228,224,212,0.22)"
            strokeWidth="5"
          />
        ))}

        {/* Overhead parking lot streetlamp */}
        <g transform="translate(215, 76)">
          <rect x="-7" y="0" width="14" height="365" fill="#292e3a" stroke="#6f7788" strokeWidth="1.5" />
          <path d="M 0 14 Q 68 -12 142 12" fill="none" stroke="#7d8596" strokeWidth="7" />
          <ellipse cx="142" cy="16" rx="20" ry="7" fill="#f7d58b" />
          <polygon points="122,22 162,22 520,420 -95,420" fill={`url(#cr-lamp-${seed})`} />
        </g>

        {/* LARGE 1970s FULL-SIZE SEDAN IN SIDE PROFILE */}
        <g transform="translate(650, 362)">
          {/* Grounded shadow */}
          <ellipse cx="0" cy="112" rx="435" ry="26" fill="rgba(0,0,0,0.78)" />

          {/* Arrest cruiser roof beacon */}
          {isArrest && (
            <g transform="translate(-14, -104)">
              <circle cx="0" cy="0" r="165" fill={`url(#cr-beacon-${seed})`} />
              <rect x="-42" y="-12" width="84" height="16" rx="5" fill="#2a303c" stroke="#aeb6c4" strokeWidth="2" />
              <rect x="-36" y="-10" width="28" height="12" rx="3" fill="#f6c76d" opacity={beaconPulse.toFixed(2)} />
              <rect x="8" y="-10" width="28" height="12" rx="3" fill="#e5dfd0" opacity={(1.1 - beaconPulse * 0.4).toFixed(2)} />
            </g>
          )}

          {/* Classic 1970s long hood, squared trunk & vinyl-top roofline */}
          <path
            d="M -416 64 L -408 8 C -396 -6 -362 -10 -234 -14 L -154 -84 C -126 -96 96 -96 146 -82 L 244 -12 L 386 -4 C 408 0 416 14 416 48 L 404 88 L -404 88 Z"
            fill={`url(#cr-body-${seed})`}
            stroke={isArrest ? '#9aa3b4' : '#ede5d0'}
            strokeWidth="3"
          />

          {/* Contrasting 1970s roof cap / door white panel for cruiser */}
          {isArrest ? (
            <path d="M -146 -12 L 136 -12 L 136 74 L -146 74 Z" fill="#dcd6c6" opacity="0.88" />
          ) : (
            <path d="M -154 -84 C -126 -96 96 -96 146 -82 L 240 -14 L -226 -14 Z" fill="#3a3833" opacity="0.34" />
          )}

          {/* Side glass greenhouse (dark reflective windows) */}
          <path d="M -182 -14 L -132 -74 L 122 -74 L 204 -14 Z" fill="#141820" stroke="#9aa2b2" strokeWidth="3.5" />
          {/* Window pillars */}
          <line x1="-18" y1="-74" x2="-22" y2="-14" stroke="#8f97a6" strokeWidth="6" />
          <line x1="94" y1="-74" x2="112" y2="-14" stroke="#8f97a6" strokeWidth="5" />
          {/* Subtle glass reflection streaks */}
          <polygon points="-112,-68 -72,-68 -96,-20 -136,-20" fill="rgba(235,240,248,0.12)" />
          <polygon points="12,-68 58,-68 38,-20 -8,-20" fill="rgba(235,240,248,0.09)" />

          {/* Horizontal 1970s chrome beltline & door seams */}
          <line x1="-404" y1="22" x2="404" y2="22" stroke="#ece6d8" strokeWidth="4" opacity="0.72" />
          <line x1="-126" y1="-12" x2="-126" y2="78" stroke="rgba(25,28,34,0.55)" strokeWidth="2.5" />
          <line x1="-22" y1="-12" x2="-22" y2="78" stroke="rgba(25,28,34,0.55)" strokeWidth="2.5" />
          <line x1="128" y1="-12" x2="128" y2="78" stroke="rgba(25,28,34,0.55)" strokeWidth="2.5" />
          {/* Chrome door handles */}
          <rect x="-56" y="4" width="24" height="6" rx="2" fill="#ece6d8" />
          <rect x="86" y="4" width="24" height="6" rx="2" fill="#ece6d8" />

          {/* Heavy chrome bumpers */}
          <rect x="-428" y="44" width="38" height="26" rx="6" fill="#c7ccd6" stroke="#454c5a" strokeWidth="2.5" />
          <rect x="390" y="44" width="38" height="26" rx="6" fill="#c7ccd6" stroke="#454c5a" strokeWidth="2.5" />
          {/* Muted amber headlamp / parking marker */}
          <rect x="392" y="10" width="22" height="18" rx="3" fill="#f3c56e" opacity="0.86" />
          <rect x="-412" y="12" width="16" height="16" rx="2" fill="#b8843c" opacity="0.72" />

          {/* Wheel wells & classic period hubcap wheels */}
          {[-256, 258].map((wx) => (
            <g key={wx} transform={`translate(${wx}, 86)`}>
              <path d="M -68 2 A 68 68 0 0 1 68 2 Z" fill="#090b0f" />
              <circle cx="0" cy="0" r="56" fill="#101318" stroke="#767e8e" strokeWidth="7" />
              <circle cx="0" cy="0" r="36" fill="none" stroke="#c8c2b2" strokeWidth="3.5" />
              <circle cx="0" cy="0" r="24" fill="#d8d1be" stroke="#4b5260" strokeWidth="3" />
              <circle cx="0" cy="0" r="8" fill="#464d5a" />
            </g>
          ))}
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="bushes" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.05} tint="amber" />
    </>
  );
};

// ============================================================================
// 6. EVIDENCE — Large archive evidence bag + label EVIDENCE 1979 + magnifying glass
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
        <polygon points="-200,105 1480,105 1480,860 -200,860" fill="#151920" stroke="#363d4c" strokeWidth="4" />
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

        {/* Large archival evidence bag labeled EVIDENCE 1979 */}
        <g transform="translate(595, 294) rotate(-3)" filter={`url(#ev-sh-${seed})`}>
          <rect x="-180" y="-175" width="360" height="356" rx="6" fill={`url(#ev-bag-${seed})`} stroke="#fff6e4" strokeWidth="2.5" />
          <rect x="-180" y="-175" width="360" height="46" rx="4" fill="#cfc3a7" stroke="#857a64" strokeWidth="1.5" />
          <rect x="-188" y="-142" width="376" height="24" rx="2" fill="#d79b44" stroke="#f6dca5" strokeWidth="1.5" opacity="0.92" />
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
            EVIDENCE 1979
          </text>
        </g>

        {/* Large metallic magnifying glass */}
        <g transform={`translate(${(772 + glassDrift).toFixed(1)}, 276) rotate(28)`} filter={`url(#ev-sh-${seed})`}>
          <rect x="-14" y="102" width="28" height="148" rx="12" fill="#1c2029" stroke="#a6aebc" strokeWidth="3" />
          <rect x="-18" y="92" width="36" height="22" rx="4" fill="#c99546" stroke="#f3d69a" strokeWidth="2" />
          <circle cx="0" cy="0" r="102" fill={`url(#ev-lens-${seed})`} stroke="#d8d4c8" strokeWidth="12" />
          <circle cx="0" cy="0" r="92" fill="none" stroke="#3b414e" strokeWidth="3" />
          <path d="M -56 -48 A 74 74 0 0 1 36 -66" fill="none" stroke="rgba(255,252,244,0.68)" strokeWidth="7" strokeLinecap="round" />
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="deskRight" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.85} tint="silver" />
    </>
  );
};

// ============================================================================
// 7. COLDFILE — Open steel file drawer / folder labeled COLD CASE + dust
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

      <g transform="translate(640, 315)" filter={`url(#cf-sh-${seed})`}>
        <polygon points="-255,-76 255,-76 285,154 -285,154" fill="#181c24" stroke="#6c7486" strokeWidth="3.5" />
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

        <g transform="translate(0, -48)">
          <path
            d="M -230 -84 L -68 -84 L -48 -116 L 108 -116 L 128 -84 L 230 -84 L 244 134 L -244 134 Z"
            fill={`url(#cf-folder-${seed})`}
            stroke="#fff5df"
            strokeWidth="2.5"
          />
          <rect x="-206" y="-98" width="388" height="18" fill="#f7f2e6" opacity="0.85" />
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
          <rect x="-135" y="72" width="270" height="5" rx="2" fill="rgba(45,40,32,0.38)" />
          <rect x="-95" y="88" width="190" height="4" rx="2" fill="rgba(45,40,32,0.28)" />
        </g>

        <rect x="-288" y="64" width="576" height="114" rx="4" fill={`url(#cf-metal-${seed})`} stroke="#98a0b0" strokeWidth="3" />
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
// 8. LAB — Forensics lab bench, microscope, test tubes, cold overhead lamp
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
        <rect x="340" y="74" width="600" height="18" rx="4" fill="#2a313e" stroke="#8994a8" strokeWidth="2" />
        <rect x="366" y="88" width="548" height="8" rx="3" fill="#e8eff8" opacity={glow.toFixed(2)} />
        <polygon points="366,96 914,96 1140,560 140,560" fill={`url(#lb-cold-${seed})`} />

        <rect x="130" y="185" width="1020" height="10" fill="#2b313d" />
        {[175, 245, 315, 955, 1025, 1095].map((jx, idx) => (
          <g key={jx} opacity="0.58">
            <rect x={jx} y={idx % 2 === 0 ? 132 : 144} width="38" height={idx % 2 === 0 ? 53 : 41} rx="4" fill="#232934" stroke="#6c7688" strokeWidth="2" />
            <rect x={jx + 5} y={idx % 2 === 0 ? 124 : 136} width="28" height="10" fill="#464f60" />
          </g>
        ))}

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

        <g transform="translate(505, 300)">
          <path d="M -112 132 L 116 132 L 96 98 L -90 98 Z" fill="#252a35" stroke="#a6aebd" strokeWidth="3" />
          <rect x="-124" y="130" width="252" height="16" rx="4" fill="#3a4150" stroke="#c7ccd6" strokeWidth="2" />
          <circle cx="-12" cy="78" r="56" fill={`url(#lb-stage-${seed})`} />
          <rect x="-26" y="76" width="28" height="24" rx="4" fill="#2e3442" stroke="#9aa3b4" strokeWidth="2" />
          <ellipse cx="-12" cy="76" rx="12" ry="4" fill="#f6ce7c" />

          <path
            d="M 52 100 C 102 45 104 -46 58 -102 L 24 -86 C 62 -36 60 36 18 98 Z"
            fill={`url(#lb-metal-${seed})`}
            stroke="#e4e8f0"
            strokeWidth="2.5"
          />
          <rect x="-86" y="34" width="144" height="12" rx="2" fill="#1e232d" stroke="#b6becd" strokeWidth="2.5" />
          <rect x="-54" y="28" width="84" height="6" fill="rgba(235,244,255,0.72)" stroke="#ffffff" strokeWidth="1" />
          <circle cx="62" cy="24" r="20" fill="#2c323e" stroke="#d5dae2" strokeWidth="3" />
          <circle cx="62" cy="24" r="9" fill="#d8a24a" />

          <g transform="translate(-8, -78) rotate(-18)">
            <rect x="-22" y="-64" width="44" height="114" rx="6" fill={`url(#lb-metal-${seed})`} stroke="#eef1f6" strokeWidth="2.5" />
            <rect x="-32" y="-108" width="24" height="48" rx="4" fill="#1c2029" stroke="#c8ceda" strokeWidth="2.5" />
            <rect x="8" y="-108" width="24" height="48" rx="4" fill="#1c2029" stroke="#c8ceda" strokeWidth="2.5" />
            <ellipse cx="0" cy="54" rx="34" ry="12" fill="#292f3b" stroke="#aeb6c6" strokeWidth="2.5" />
            <rect x="-10" y="60" width="18" height="34" rx="2" fill="#cfd4de" stroke="#2f3542" strokeWidth="2" />
            <rect x="16" y="56" width="14" height="26" rx="2" transform="rotate(-24 23 68)" fill="#9da5b5" stroke="#2f3542" strokeWidth="1.8" />
          </g>
        </g>

        <g transform="translate(835, 336)">
          <rect x="-126" y="92" width="252" height="18" rx="3" fill="#323846" stroke="#9ea6b6" strokeWidth="2.2" />
          <rect x="-118" y="4" width="236" height="12" rx="2" fill="#3d4454" stroke="#b5bdc9" strokeWidth="2" />
          <rect x="-116" y="14" width="12" height="80" fill="#292f3c" />
          <rect x="104" y="14" width="12" height="80" fill="#292f3c" />

          {[-80, -40, 0, 40, 80].map((tx, idx) => (
            <g key={tx} transform={`translate(${tx}, 0)`}>
              <path
                d="M -12 -64 L 12 -64 L 12 72 A 12 12 0 0 1 -12 72 Z"
                fill="rgba(220,232,248,0.16)"
                stroke="#dce3ee"
                strokeWidth="2.4"
              />
              <rect x="-15" y="-68" width="30" height="6" rx="2" fill="#cfd6e2" />
              <path
                d={`M -9 ${24 - (idx % 3) * 14} L 9 ${24 - (idx % 3) * 14} L 9 70 A 9 9 0 0 1 -9 70 Z`}
                fill={idx === 2 ? 'rgba(238,184,88,0.72)' : 'rgba(205,218,236,0.34)'}
              />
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
// 9. DNA — Large luminous cream/amber vector double helix in the dark
// ============================================================================
const DnaScene = ({camState, localFrame, seed}) => {
  const phase = localFrame * 0.032;
  const rungs = 22;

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
// 10. LETTERS — Stacked archival envelopes/letters + tilted keepsake photo card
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

      <g transform="translate(520, 304)" filter={`url(#lt-sh-${seed})`}>
        <g transform="translate(-40, 28) rotate(-11)">
          <rect x="-190" y="-110" width="380" height="220" rx="4" fill="#c7baa0" stroke="#756b58" strokeWidth="2" />
          <polyline points="-190,-110 0,12 190,-110" fill="none" stroke="rgba(55,48,38,0.35)" strokeWidth="2.5" />
        </g>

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

        <g transform="translate(10, 44) rotate(-3)">
          <rect x="-200" y="-112" width="400" height="224" rx="4" fill={`url(#lt-env-${seed})`} stroke="#fff7e6" strokeWidth="2" />
          <polygon points="-200,-112 0,18 200,-112" fill="#e7dcc4" stroke="#9b8f77" strokeWidth="2" />
          <line x1="-200" y1="112" x2="-48" y2="-12" stroke="rgba(85,78,66,0.32)" strokeWidth="1.8" />
          <line x1="200" y1="112" x2="48" y2="-12" stroke="rgba(85,78,66,0.32)" strokeWidth="1.8" />
          <rect x="128" y="-92" width="48" height="56" rx="2" fill="#d7cbb0" stroke="#7c7360" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="104" cy="-64" r="22" fill="none" stroke="rgba(70,64,54,0.45)" strokeWidth="2" />
          <path d="M 60 -74 Q 76 -80 92 -74 M 60 -62 Q 76 -68 92 -62 M 60 -50 Q 76 -56 92 -50" fill="none" stroke="rgba(70,64,54,0.38)" strokeWidth="1.8" />
          <rect x="-92" y="34" width="184" height="7" rx="3" fill="rgba(40,36,30,0.55)" />
          <rect x="-72" y="54" width="144" height="6" rx="3" fill="rgba(40,36,30,0.42)" />
          <circle cx="0" cy="18" r="19" fill="#c68532" stroke="#f0c778" strokeWidth="2" />
          <circle cx="0" cy="18" r="12" fill="none" stroke="rgba(50,30,10,0.4)" strokeWidth="1.5" />
        </g>
      </g>

      <g transform="translate(888, 286) rotate(9)" filter={`url(#lt-sh-${seed})`}>
        <rect x="-126" y="-154" width="252" height="308" rx="4" fill="#f4ecd8" stroke="#fff7e6" strokeWidth="2" />
        <rect x="-104" y="-132" width="208" height="218" fill="#2b303a" stroke="#1d2027" strokeWidth="3" />
        <ellipse cx="0" cy="-34" rx="76" ry="74" fill="rgba(235,228,214,0.14)" />
        <path d="M -78 86 C -72 44 -48 24 0 22 C 48 24 72 44 78 86 Z" fill="#13161c" />
        <path d="M -32 -42 C -34 -74 -18 -92 0 -92 C 18 -92 34 -74 32 -42 C 30 -16 18 0 0 0 C -18 0 -30 -16 -32 -42 Z" fill="#12151b" />
        <path d="M -28 -50 C -30 -74 -16 -88 0 -90" fill="none" stroke="rgba(244,224,186,0.58)" strokeWidth="2.5" strokeLinecap="round" />
        {[
          [-104, -132, 1, 1],
          [104, -132, -1, 1],
          [-104, 86, 1, -1],
          [104, 86, -1, -1],
        ].map(([cx, cy, sx, sy], idx) => (
          <polygon key={idx} points={`${cx},${cy} ${cx + 18 * sx},${cy} ${cx},${cy + 18 * sy}`} fill="#2d2b27" opacity="0.72" />
        ))}
        <rect x="-56" y="114" width="112" height="6" rx="3" fill="rgba(45,42,36,0.38)" />
      </g>
    </ParallaxLayer>

    <ForegroundFrame camState={camState} variant="deskLamp" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.9} tint="amber" />
  </>
);

// ============================================================================
// 11. FAMILYTREE (NEW) — Large vector genealogy tree: cream circle nodes connected by lines, ONE glowing amber node at bottom
// ============================================================================
const FamilyTreeScene = ({camState, localFrame, seed}) => {
  const pulse = 0.88 + 0.12 * Math.sin(localFrame * 0.065);
  const ringExpand = 1 + 0.14 * Math.sin(localFrame * 0.045);

  const gen1 = [
    {x: 268, y: 132},
    {x: 516, y: 132},
    {x: 764, y: 132},
    {x: 1012, y: 132},
  ];
  const gen2 = [
    {x: 392, y: 230},
    {x: 640, y: 230},
    {x: 888, y: 230},
  ];
  const gen3 = [
    {x: 452, y: 330},
    {x: 764, y: 330},
  ];
  const gen4 = [
    {x: 382, y: 438, amber: false},
    {x: 522, y: 438, amber: false},
    {x: 644, y: 438, amber: false},
    {x: 764, y: 438, amber: false},
    {x: 884, y: 438, amber: true},
  ];

  const renderCreamNode = (x, y, r, highlightedBranch = false) => (
    <g key={`${x}-${y}`}>
      <circle
        cx={x}
        cy={y}
        r={r + 6}
        fill="none"
        stroke={highlightedBranch ? 'rgba(232,174,78,0.42)' : 'rgba(235,226,207,0.16)'}
        strokeWidth="2"
      />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="#1a1e27"
        stroke={highlightedBranch ? '#e8c47a' : '#e5dcc6'}
        strokeWidth="3.5"
      />
      {/* Abstract faceless silhouette bust icon inside circle (no text) */}
      <circle cx={x} cy={y - r * 0.22} r={r * 0.26} fill={highlightedBranch ? '#f4d99b' : '#ddd4be'} />
      <path
        d={`M ${x - r * 0.48} ${y + r * 0.54} C ${x - r * 0.42} ${y + r * 0.14} ${x + r * 0.42} ${y + r * 0.14} ${x + r * 0.48} ${y + r * 0.54} Z`}
        fill={highlightedBranch ? '#e6be70' : '#cfc5ad'}
      />
    </g>
  );

  return (
    <>
      <ArchiveRoomFar camState={camState} seed={seed} blindsMode="grid" cx="50%" cy="44%" />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`ft-spot-${seed}`} cx="54%" cy="56%" r="62%">
            <stop offset="0%" stopColor="rgba(236,178,82,0.22)" />
            <stop offset="55%" stopColor="rgba(210,218,232,0.06)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        {/* Subtle dark investigation board frame */}
        <rect x="115" y="78" width="1050" height="440" rx="6" fill="#13161d" stroke="#2d3341" strokeWidth="3.5" />
        {/* Generational guide horizontal hairlines */}
        {[132, 230, 330, 438].map((gy) => (
          <line key={gy} x1="145" y1={gy} x2="1135" y2={gy} stroke="rgba(235,226,207,0.06)" strokeWidth="1.5" strokeDasharray="8 10" />
        ))}
        {/* Faint concentric radar/pedigree arcs behind the glowing target node */}
        <circle cx="884" cy="438" r="145" fill="none" stroke="rgba(234,174,78,0.12)" strokeWidth="1.5" strokeDasharray="8 8" />
        <circle cx="884" cy="438" r="92" fill="none" stroke="rgba(234,174,78,0.18)" strokeWidth="1.5" />
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#ft-spot-${seed})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <radialGradient id={`ft-amber-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(255,224,142,${(0.92 * pulse).toFixed(3)})`} />
            <stop offset="38%" stopColor={`rgba(235,168,66,${(0.46 * pulse).toFixed(3)})`} />
            <stop offset="100%" stopColor="rgba(235,168,66,0)" />
          </radialGradient>
          <filter id={`ft-glow-${seed}`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Neutral cream orthogonal family-tree connector lines */}
        <g fill="none" stroke="rgba(232,224,205,0.52)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Gen 1 -> Gen 2 */}
          <path d="M 268 132 V 182 H 516 V 132 M 392 182 V 230" />
          <path d="M 516 132 V 182 H 764 V 132 M 640 182 V 230" />
          <path d="M 764 132 V 182 H 1012 V 132 M 888 182 V 230" />
          {/* Gen 2 -> Gen 3 */}
          <path d="M 392 230 V 280 H 640 V 230 M 452 280 V 330" />
          <path d="M 640 230 V 280 H 888 V 230 M 764 280 V 330" />
          {/* Gen 3 -> Gen 4 */}
          <path d="M 452 330 V 384 H 382 V 438 M 452 384 H 522 V 438" />
          <path d="M 764 330 V 384 H 644 V 438 M 764 384 V 438 M 764 384 H 884 V 438" />
        </g>

        {/* Highlighted amber descent path tracing directly down to the single glowing target node */}
        <path
          d="M 764 132 V 182 H 888 V 230 V 280 H 764 V 330 V 384 H 884 V 438"
          fill="none"
          stroke="#ebb152"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={(0.85 * pulse).toFixed(2)}
        />

        {/* Cream nodes for Generations 1, 2, 3 */}
        {gen1.map((n, idx) => renderCreamNode(n.x, n.y, 21, idx === 2))}
        {gen2.map((n, idx) => renderCreamNode(n.x, n.y, 23, idx === 2))}
        {gen3.map((n, idx) => renderCreamNode(n.x, n.y, 25, idx === 1))}

        {/* Generation 4 bottom row: cream sibling/cousin nodes + ONE glowing amber node */}
        {gen4.map((n) => {
          if (!n.amber) {
            return renderCreamNode(n.x, n.y, 24, false);
          }
          return (
            <g key="amber-target" transform={`translate(${n.x}, ${n.y})`}>
              <circle cx="0" cy="0" r={(86 * ringExpand).toFixed(1)} fill={`url(#ft-amber-${seed})`} />
              <circle
                cx="0"
                cy="0"
                r={(42 * ringExpand).toFixed(1)}
                fill="none"
                stroke="rgba(248,204,114,0.65)"
                strokeWidth="2.5"
              />
              <g filter={`url(#ft-glow-${seed})`}>
                <circle cx="0" cy="0" r="30" fill="#e6a644" stroke="#fff4d6" strokeWidth="4" />
                <circle cx="0" cy="-7" r="7.5" fill="#1b160e" />
                <path d="M -14 16 C -12 4 12 4 14 16 Z" fill="#1b160e" />
              </g>
            </g>
          );
        })}
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="deskLamp" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.85} tint="amber" />
    </>
  );
};

// ============================================================================
// 12. STRAW (NEW) — Restaurant table, large soda glass, HUGE prominent clear plastic straw as main subject + small evidence bag beside
// ============================================================================
const StrawScene = ({camState, localFrame, seed}) => {
  const glow = 0.96 + 0.04 * Math.sin(localFrame * 0.05);

  return (
    <>
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <radialGradient id={`st-bg-${seed}`} cx="48%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#242832" />
            <stop offset="56%" stopColor="#11141a" />
            <stop offset="100%" stopColor="#050608" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#st-bg-${seed})`} />
        {/* Soft out-of-focus background diner wall sconces */}
        {[240, 1020].map((sx) => (
          <g key={sx} opacity="0.32">
            <circle cx={sx} cy="175" r="72" fill="rgba(235,176,82,0.45)" />
            <rect x={sx - 18} y="152" width="36" height="44" rx="4" fill="#d9a44e" />
          </g>
        ))}
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`st-lamp-${seed}`} cx="48%" cy="10%" r="74%">
            <stop offset="0%" stopColor={`rgba(242,190,98,${(0.36 * glow).toFixed(3)})`} />
            <stop offset="54%" stopColor="rgba(220,170,88,0.09)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        {/* Background restaurant booth divider silhouettes */}
        <rect x="85" y="185" width="320" height="190" rx="14" fill="#171b23" stroke="#313846" strokeWidth="3" />
        <rect x="875" y="185" width="320" height="190" rx="14" fill="#171b23" stroke="#313846" strokeWidth="3" />
        {/* Hanging diner lamp silhouette at top center */}
        <line x1="640" y1="-120" x2="640" y2="76" stroke="#626a7a" strokeWidth="5" />
        <path d="M 548 112 Q 640 58 732 112 Z" fill="#1c2029" stroke="#858e9f" strokeWidth="3" />
        <ellipse cx="640" cy="112" rx="82" ry="10" fill="#f2c46e" opacity="0.72" />
        {/* Restaurant tabletop surface */}
        <polygon points="-200,362 1480,362 1480,860 -200,860" fill="#181c24" stroke="#4c5464" strokeWidth="4" />
        {[410, 462, 518].map((ty) => (
          <line key={ty} x1={-BLEED_X} y1={ty} x2={STAGE_W + BLEED_X} y2={ty} stroke="rgba(235,228,214,0.04)" strokeWidth="2" />
        ))}
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill={`url(#st-lamp-${seed})`} />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id={`st-soda-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#141312" />
            <stop offset="35%" stopColor="#352a1d" />
            <stop offset="68%" stopColor="#211b14" />
            <stop offset="100%" stopColor="#0f0f11" />
          </linearGradient>
          <linearGradient id={`st-glass-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(240,244,250,0.34)" />
            <stop offset="28%" stopColor="rgba(215,224,236,0.1)" />
            <stop offset="76%" stopColor="rgba(215,224,236,0.08)" />
            <stop offset="100%" stopColor="rgba(246,232,202,0.3)" />
          </linearGradient>
          <linearGradient id={`st-straw-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(250,248,242,0.72)" />
            <stop offset="30%" stopColor="rgba(230,238,248,0.22)" />
            <stop offset="68%" stopColor="rgba(230,238,248,0.18)" />
            <stop offset="100%" stopColor="rgba(248,208,128,0.78)" />
          </linearGradient>
          <linearGradient id={`st-bag-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ebe2cd" />
            <stop offset="60%" stopColor="#d4c9af" />
            <stop offset="100%" stopColor="#b5a88d" />
          </linearGradient>
          <filter id={`st-sh-${seed}`} x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="10" dy="16" stdDeviation="12" floodColor="#000000" floodOpacity="0.74" />
          </filter>
        </defs>

        {/* Folded cream paper napkin under the soda glass */}
        <polygon points="418,458 552,418 708,454 576,496" fill="#dfd7c4" stroke="#857d6e" strokeWidth="2" opacity="0.9" />

        {/* LARGE SODA GLASS + HUGE PROMINENT CLEAR PLASTIC STRAW (HERO SUBJECT) */}
        <g transform="translate(556, 336)" filter={`url(#st-sh-${seed})`}>
          {/* Contact shadow */}
          <ellipse cx="0" cy="126" rx="82" ry="18" fill="rgba(0,0,0,0.68)" />

          {/* Lower portion of clear plastic straw submerged inside the soda glass */}
          <g transform="rotate(17)">
            <rect x="-12" y="-108" width="24" height="214" rx="2" fill="rgba(225,232,242,0.16)" stroke="rgba(238,236,228,0.48)" strokeWidth="2.2" />
          </g>

          {/* Dark soda liquid fill inside tapered glass */}
          <path d="M -66 -32 L 66 -32 L 50 106 L -50 106 Z" fill={`url(#st-soda-${seed})`} />
          {/* Floating monochrome ice cubes */}
          <rect x="-46" y="-26" width="32" height="28" rx="4" transform="rotate(-14 -30 -12)" fill="rgba(232,240,250,0.22)" stroke="rgba(240,244,250,0.45)" strokeWidth="1.8" />
          <rect x="6" y="-28" width="34" height="30" rx="4" transform="rotate(12 23 -13)" fill="rgba(232,240,250,0.2)" stroke="rgba(240,244,250,0.42)" strokeWidth="1.8" />
          <rect x="-18" y="-12" width="28" height="24" rx="4" transform="rotate(6 -4 0)" fill="rgba(232,240,250,0.16)" stroke="rgba(240,244,250,0.34)" strokeWidth="1.5" />
          {/* Soda liquid meniscus */}
          <ellipse cx="0" cy="-32" rx="66" ry="12" fill="#3a2e1f" stroke="rgba(238,198,122,0.45)" strokeWidth="2" />

          {/* Tapered diner soda glass body */}
          <path
            d="M -78 -108 L 78 -108 L 56 120 L -56 120 Z"
            fill={`url(#st-glass-${seed})`}
            stroke="#e4e8f0"
            strokeWidth="3.2"
          />
          {/* Thick heavy glass base */}
          <path d="M -56 102 L 56 102 L 54 120 L -54 120 Z" fill="rgba(235,240,248,0.26)" stroke="#cfd6e2" strokeWidth="2" />
          {/* Specular vertical glass reflections */}
          <line x1="-58" y1="-94" x2="-42" y2="96" stroke="rgba(255,255,255,0.46)" strokeWidth="6" strokeLinecap="round" />
          <line x1="48" y1="-92" x2="36" y2="92" stroke="rgba(246,210,136,0.32)" strokeWidth="4" strokeLinecap="round" />
          {/* Glass top rim ellipse */}
          <ellipse cx="0" cy="-108" rx="78" ry="15" fill="rgba(235,242,250,0.12)" stroke="#f2eee4" strokeWidth="3.2" />

          {/* HERO: LARGE PROMINENT CLEAR PLASTIC STRAW rising boldly above the rim */}
          <g transform="rotate(17)">
            {/* Subtle luminous halo behind exposed clear straw */}
            <rect x="-20" y="-242" width="40" height="148" rx="14" fill="rgba(246,214,142,0.12)" />
            {/* Main exposed clear plastic straw shaft */}
            <rect
              x="-13"
              y="-236"
              width="26"
              height="148"
              rx="2"
              fill={`url(#st-straw-${seed})`}
              stroke="#f6f2e8"
              strokeWidth="2.8"
            />
            {/* Crisp internal specular glare streaks making it unmistakably clear plastic */}
            <line x1="-6" y1="-228" x2="-6" y2="-92" stroke="rgba(255,255,255,0.82)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="6" y1="-224" x2="6" y2="-96" stroke="rgba(248,202,110,0.68)" strokeWidth="2.4" strokeLinecap="round" />
            {/* Ribbed bend-joint detail on plastic straw */}
            {[-188, -182, -176, -170].map((ry) => (
              <line key={ry} x1="-13" y1={ry} x2="13" y2={ry} stroke="rgba(255,252,244,0.72)" strokeWidth="1.8" />
            ))}
            {/* Open cylindrical straw top lip */}
            <ellipse cx="0" cy="-236" rx="13" ry="5" fill="rgba(245,248,255,0.38)" stroke="#fff8ea" strokeWidth="2.6" />
          </g>
        </g>

        {/* Small forensic evidence bag resting on the table beside the soda glass */}
        <g transform="translate(822, 412) rotate(7)" filter={`url(#st-sh-${seed})`}>
          <rect x="-92" y="-58" width="184" height="116" rx="5" fill={`url(#st-bag-${seed})`} stroke="#fff6e4" strokeWidth="2.2" />
          {/* Translucent inner pouch sheen */}
          <rect x="-78" y="-32" width="156" height="76" rx="3" fill="rgba(34,39,48,0.18)" stroke="rgba(90,84,72,0.38)" strokeWidth="1.5" />
          {/* Amber tamper-evident seal strip */}
          <rect x="-96" y="-48" width="192" height="18" rx="2" fill="#d79b44" stroke="#f6dca5" strokeWidth="1.5" />
          {/* Blank archival label patch (abstract lines only, no extra text) */}
          <rect x="-56" y="-8" width="112" height="42" rx="2" fill="#f7f1e2" stroke="#454037" strokeWidth="1.5" />
          <rect x="-42" y="4" width="84" height="5" rx="2" fill="rgba(45,40,32,0.48)" />
          <rect x="-32" y="18" width="64" height="4" rx="2" fill="rgba(45,40,32,0.34)" />
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="deskRight" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={0.85} tint="amber" />
    </>
  );
};

// ============================================================================
// 13. RESTAURANT — Night restaurant, lit windows, BLANK sign, empty lot, streetlamps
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
        <rect x="210" y="418" width="860" height="10" fill="#464d5c" />

        {/* Tall roadside BLANK pylon sign (no brand text) */}
        <g transform={`translate(${isV2 ? 195 : 1085}, 125)`}>
          <rect x="-8" y="88" width="16" height="225" fill="#2c313d" stroke="#6c7484" strokeWidth="2" />
          <rect x="-78" y="0" width="156" height="90" rx="6" fill="#ebe3d0" stroke="#424856" strokeWidth="6" opacity="0.9" />
          <rect x="-66" y="12" width="132" height="66" rx="3" fill="rgba(244,198,110,0.34)" stroke="rgba(80,72,60,0.35)" strokeWidth="2" />
        </g>

        <g transform={`translate(${isV2 ? 56 : -30}, 0)`}>
          <polygon points="245,230 300,152 940,152 995,230" fill="#181c24" stroke="#7d8596" strokeWidth="3" />
          <rect x="445" y="134" width="350" height="50" rx="4" fill="#e8dfc9" stroke="#363c48" strokeWidth="5" />
          <rect x="458" y="144" width="324" height="30" fill="rgba(240,192,102,0.32)" />
          <rect x="265" y="230" width="710" height="190" fill="#242934" stroke="#687082" strokeWidth="2.5" />
          <rect x="242" y="226" width="756" height="18" fill="#13161d" stroke="#858d9e" strokeWidth="2" />

          {[296, 468, 706].map((wx, idx) => {
            const w = idx === 2 ? 152 : 148;
            return (
              <g key={wx}>
                <rect x={wx} y="264" width={w} height="118" fill={`url(#rst-win-${seed})`} stroke="#14171e" strokeWidth="5" />
                <line x1={wx + w / 2} y1="264" x2={wx + w / 2} y2="382" stroke="#1d212a" strokeWidth="4" />
                <rect x={wx + 12} y="340" width={w - 24} height="40" fill="rgba(22,20,18,0.52)" />
                <ellipse cx={wx + w / 2} cy="396" rx="90" ry="20" fill="rgba(242,182,82,0.18)" />
              </g>
            );
          })}

          <rect x="628" y="274" width="66" height="144" fill="#1b2029" stroke="#8f97a8" strokeWidth="3" />
          <rect x="635" y="282" width="24" height="92" fill="rgba(242,190,98,0.42)" />
          <rect x="663" y="282" width="24" height="92" fill="rgba(242,190,98,0.42)" />
          <line x1="661" y1="274" x2="661" y2="418" stroke="#8f97a8" strokeWidth="3" />
          <rect x="652" y="338" width="4" height="18" fill="#e8dec6" />
          <rect x="666" y="338" width="4" height="18" fill="#e8dec6" />

          <rect x="878" y="276" width="72" height="72" fill="#12151c" stroke="#7c8496" strokeWidth="3" />
          <rect x="882" y="280" width="38" height="64" fill="rgba(235,180,88,0.34)" />
          <polygon points="866,262 962,262 974,278 866,278" fill="#191d26" stroke="#6d7586" strokeWidth="2" />
        </g>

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
// 14. INTERIOR DARK — Open door, desk, tilted chair, scattered papers, slanted window light beam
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
// 15. COURT — Empty courtroom, judge's bench silhouette, classical columns, wooden gavel (NO people)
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
      {[175, 415, 865, 1105].map((cx) => (
        <g key={cx}>
          <rect x={cx - 32} y="-80" width="64" height="580" fill="#1e222b" stroke="#636b7c" strokeWidth="2.5" />
          {[-16, 0, 16].map((fx) => (
            <line key={fx} x1={cx + fx} y1="-60" x2={cx + fx} y2="480" stroke="rgba(220,226,238,0.1)" strokeWidth="2" />
          ))}
          <rect x={cx - 44} y="66" width="88" height="18" rx="2" fill="#2d3340" stroke="#7d8596" strokeWidth="2" />
        </g>
      ))}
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

      <g transform="translate(640, 148)" opacity="0.88">
        <line x1="0" y1="-38" x2="0" y2="34" stroke="#d8a24a" strokeWidth="3.5" />
        <line x1="-54" y1="-18" x2="54" y2="-18" stroke="#e8c98a" strokeWidth="3" />
        <path d="M -54 -18 L -72 16 L -36 16 Z" fill="none" stroke="#d9d4c4" strokeWidth="2" />
        <path d="M 54 -18 L 36 16 L 72 16 Z" fill="none" stroke="#d9d4c4" strokeWidth="2" />
        <path d="M -76 16 Q -54 30 -32 16 M 32 16 Q 54 30 76 16" fill="none" stroke="#e8c98a" strokeWidth="3" />
        <rect x="-24" y="32" width="48" height="7" rx="2" fill="#d8a24a" />
      </g>

      <g transform="translate(640, 345)">
        <path d="M -56 -112 C -56 -144 56 -144 56 -112 L 62 -36 L -62 -36 Z" fill="#14171e" stroke="#6f7788" strokeWidth="2.5" />
        <rect x="-335" y="-42" width="670" height="176" fill={`url(#ct-wood-${seed})`} stroke="#8e96a6" strokeWidth="3" />
        <rect x="-354" y="-54" width="708" height="18" rx="3" fill="#464d5c" stroke="#b5bdc9" strokeWidth="2.2" />
        {[-290, -90, 110].map((px) => (
          <rect key={px} x={px} y="-14" width="180" height="118" fill="#181c24" stroke="#5f6778" strokeWidth="2.5" />
        ))}
        <rect x="-374" y="132" width="748" height="16" fill="#2c313d" stroke="#767e8f" strokeWidth="2" />

        <g transform="translate(0, -64)">
          <rect x="-74" y="-4" width="148" height="22" rx="4" fill="#2b2722" stroke="#d9b77c" strokeWidth="2.2" />
          <rect x="-60" y="-12" width="120" height="10" rx="2" fill="#453a2c" stroke="#e8c98d" strokeWidth="1.5" />
          <g transform="translate(6, -34) rotate(-22)">
            <rect x="-6" y="-6" width="168" height="16" rx="7" fill={`url(#ct-gavel-${seed})`} stroke="#f8e1b0" strokeWidth="1.8" />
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
// 16. PRISONGATE — Night prison gate bars, distant amber watchtower, heavy amber padlock
// ============================================================================
const PrisonGateScene = ({camState, localFrame, seed}) => {
  const glow = 0.95 + 0.05 * Math.sin(localFrame * 0.05);

  return (
    <>
      <NightSkyFar camState={camState} localFrame={localFrame} seed={seed} moonX={255} moonY={126} moonR={36} />

      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id={`pg-watch-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(246,196,104,${(0.58 * glow).toFixed(3)})`} />
            <stop offset="55%" stopColor="rgba(222,154,60,0.14)" />
            <stop offset="100%" stopColor="rgba(222,154,60,0)" />
          </radialGradient>
        </defs>
        {/* Distant perimeter concrete wall */}
        <rect x={-BLEED_X} y="325" width={SVG_W} height="220" fill="#13161d" stroke="#2d3340" strokeWidth="3" />
        {/* Guard watchtower with muted amber window */}
        <circle cx="955" cy="186" r="140" fill={`url(#pg-watch-${seed})`} />
        <rect x="880" y="120" width="150" height="360" fill="#14171e" stroke="#3a4150" strokeWidth="3.5" />
        <path d="M 860 124 L 955 58 L 1050 124 Z" fill="#1d212a" stroke="#5b6374" strokeWidth="2.5" />
        <rect x="920" y="162" width="70" height="44" fill="#e8b96a" stroke="#1e222b" strokeWidth="4" opacity="0.9" />
        <line x1="955" y1="162" x2="955" y2="206" stroke="#1e222b" strokeWidth="3" />
      </ParallaxLayer>

      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <rect x={-BLEED_X} y="495" width={SVG_W} height="365" fill="#0d0f14" />
        {Array.from({length: 25}, (_, i) => (
          <rect key={i} x={-160 + i * 62} y="140" width="14" height="385" fill="#232833" stroke="#565e70" strokeWidth="1.6" />
        ))}
        <rect x={-BLEED_X} y="198" width={SVG_W} height="18" fill="#2c323e" stroke="#6c7486" strokeWidth="2" />
        <rect x={-BLEED_X} y="426" width={SVG_W} height="18" fill="#2c323e" stroke="#6c7486" strokeWidth="2" />
        {/* Heavy chain & muted amber padlock centered */}
        <g transform="translate(640, 336)">
          <circle cx="0" cy="-24" r="40" fill="none" stroke="#c9a35f" strokeWidth="9" />
          <rect x="-36" y="-8" width="72" height="72" rx="8" fill="#c9933f" stroke="#f6dca5" strokeWidth="3" />
          <circle cx="0" cy="22" r="9" fill="#17140f" />
          <polygon points="-5,26 5,26 8,46 -8,46" fill="#17140f" />
        </g>
      </ParallaxLayer>

      <ForegroundFrame camState={camState} variant="bushes" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 50} intensity={1.1} tint="amber" />
    </>
  );
};

// ============================================================================
// CHAPTER CARD — Split card by " / " into centered cream serif lines + amber rules
// ============================================================================
// ============================================================================
// EP13 NEW SUBJECTS — John List / Breeze Knoll / Robert P. Clark / clay bust
// ============================================================================
const Silhouette = ({x, y, s = 1, glasses = false, tone = '#20242e'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle cx="0" cy="-58" r="34" fill={tone} />
    <path d="M -52 78 C -48 18 -28 -8 0 -10 C 28 -8 48 18 52 78 Z" fill={tone} />
    {glasses && (
      <g stroke="#0b0c0f" strokeWidth="7" fill="none">
        <rect x="-40" y="-72" width="34" height="26" rx="4" />
        <rect x="6" y="-72" width="34" height="26" rx="4" />
        <line x1="-6" y1="-62" x2="6" y2="-62" />
      </g>
    )}
  </g>
);

const MansionScene = ({camState, localFrame, seed, burned = false}) => {
  const glow = 0.95 + 0.05 * Math.sin(localFrame * 0.04);
  const wins = [];
  [300, 410, 520, 700, 810, 920].forEach((x) => [215, 300].forEach((y) => wins.push([x, y])));
  return (
    <>
      <NightSkyFar camState={camState} localFrame={localFrame} seed={seed} moonX={1060} moonY={110} moonR={32} />
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <path d="M -200 430 L 60 350 L 180 410 L 320 345 L 1080 345 L 1210 340 L 1340 405 L 1480 355 L 1480 860 L -200 860 Z" fill="#0d1015" />
        <rect x={-BLEED_X} y="425" width={SVG_W} height="435" fill="#10131a" />
      </ParallaxLayer>
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <ellipse cx="640" cy="452" rx="430" ry="26" fill={burned ? 'rgba(0,0,0,0.6)' : 'rgba(240,184,88,0.16)'} />
        {/* Victorian mansion: main block, tower, steep roofs */}
        <rect x="255" y="185" width="770" height="255" fill={burned ? '#141519' : '#262b36'} stroke="#6b7284" strokeWidth="3" />
        <polygon points="235,190 640,78 1045,190" fill={burned ? '#0c0d10' : '#171b24'} stroke="#7c8496" strokeWidth="3" />
        <rect x="838" y="105" width="130" height="335" fill={burned ? '#111216' : '#2b303c'} stroke="#6b7284" strokeWidth="3" />
        <polygon points="822,110 903,28 984,110" fill="#12151d" stroke="#7c8496" strokeWidth="3" />
        <rect x="580" y="118" width="120" height="72" fill={burned ? '#101114' : '#2b303c'} stroke="#6b7284" strokeWidth="2.5" />
        <polygon points="568,122 640,72 712,122" fill="#12151d" stroke="#7c8496" strokeWidth="2.5" />
        {wins.map(([x, y], i) => (
          <g key={i}>
            <rect x={x} y={y} width="52" height="66" fill={burned ? '#08090c' : `rgba(244,199,114,${(0.92 * glow).toFixed(3)})`} stroke="#10131a" strokeWidth="4" />
            <line x1={x + 26} y1={y} x2={x + 26} y2={y + 66} stroke="#20242e" strokeWidth="3" />
            <line x1={x} y1={y + 33} x2={x + 52} y2={y + 33} stroke="#20242e" strokeWidth="3" />
          </g>
        ))}
        <rect x="886" y="150" width="36" height="52" fill={burned ? '#08090c' : '#f4c772'} stroke="#10131a" strokeWidth="4" />
        <rect x="612" y="345" width="56" height="95" fill={burned ? '#060708' : '#3a2c18'} stroke="#0e1016" strokeWidth="4" />
        <circle cx="640" cy="330" r="17" fill={burned ? '#0a0b0e' : '#f7d58b'} opacity={burned ? 1 : glow} />
        {/* porch + iron fence + bare trees */}
        <rect x="300" y="398" width="680" height="14" fill="#151922" stroke="#5c6374" strokeWidth="2" />
        {[330, 470, 810, 950].map((x) => <rect key={x} x={x} y="398" width="10" height="46" fill="#1c2029" />)}
        {Array.from({length: 33}, (_, i) => 120 + i * 32).map((x) => (
          <g key={x}><rect x={x} y="470" width="4" height="62" fill="#232833" /><polygon points={`${x - 3},472 ${x + 2},458 ${x + 7},472`} fill="#232833" /></g>
        ))}
        <rect x="110" y="492" width="1060" height="5" fill="#232833" />
        {[165, 1115].map((x) => (
          <g key={x} stroke="#0a0c10" strokeWidth="9" fill="none" strokeLinecap="round">
            <path d={`M ${x} 500 C ${x - 6} 400 ${x - 30} 330 ${x - 78} 268`} />
            <path d={`M ${x} 500 C ${x + 8} 395 ${x + 42} 320 ${x + 88} 258`} />
            <path d={`M ${x - 40} 345 C ${x - 85} 315 ${x - 115} 300 ${x - 150} 300`} strokeWidth="6" />
            <path d={`M ${x + 48} 330 C ${x + 92} 300 ${x + 122} 288 ${x + 155} 292`} strokeWidth="6" />
          </g>
        ))}
        {burned && [380, 560, 760, 940].map((x, i) => (
          <circle key={x} cx={x} cy={415 - (i % 2) * 28} r="6" fill="rgba(232,150,60,0.75)" />
        ))}
        {burned && <path d="M 300 190 C 420 120 560 150 700 95 C 840 45 960 90 1060 40" stroke="rgba(200,205,215,0.20)" strokeWidth="26" fill="none" strokeLinecap="round" />}
      </ParallaxLayer>
      <ForegroundFrame camState={camState} variant="branches" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 51} intensity={1.1} tint="amber" />
    </>
  );
};

const PortraitFamilyScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="slanted" cx="50%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <rect x="90" y="20" width="1100" height="640" rx="8" fill="#161920" stroke="#2d313b" strokeWidth="6" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <g transform="rotate(-1.2 640 330)">
        <rect x="215" y="92" width="850" height="430" rx="4" fill="#e9dfc9" stroke="#8a7f66" strokeWidth="3" />
        <rect x="245" y="122" width="790" height="330" fill="#232833" />
        <Silhouette x={360} y={392} s={1.55} tone="#39404e" />
        <Silhouette x={505} y={398} s={1.32} tone="#454c5c" />
        <Silhouette x={640} y={388} s={1.62} tone="#39404e" />
        <Silhouette x={772} y={400} s={1.42} tone="#454c5c" />
        <Silhouette x={898} y={408} s={1.28} tone="#39404e" />
        <text x="640" y="498" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" letterSpacing="3" fill="#3c362a">
          HELEN · ALMA · PATRICIA · JOHN · FREDERICK
        </text>
      </g>
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="gallery" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 52} intensity={0.95} tint="amber" />
  </>
);

const StationScene = ({camState, localFrame, seed}) => (
  <>
    <NightSkyFar camState={camState} localFrame={localFrame} seed={seed} moonX={250} moonY={120} moonR={30} />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <rect x="-200" y="180" width="1680" height="250" fill="#12151d" />
      {[80, 330, 580, 830, 1080].map((x) => <rect key={x} x={x} y="215" width="150" height="150" fill="rgba(244,199,114,0.20)" stroke="#2c313d" strokeWidth="4" />)}
      <rect x="-200" y="425" width="1680" height="435" fill="#0f1218" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <rect x="120" y="452" width="1040" height="26" fill="#272c37" stroke="#565e6e" strokeWidth="2" />
      {[210, 1070].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="150" width="10" height="310" fill="#232833" />
          <circle cx={x} cy="142" r="17" fill="#f7d58b" />
          <circle cx={x} cy="142" r="58" fill="rgba(240,184,88,0.16)" />
        </g>
      ))}
      {/* bench + seated man reading a big newspaper */}
      <g>
        {[430, 560, 690, 820].map((x) => <rect key={x} x={x} y="392" width="14" height="66" fill="#1d212b" />)}
        <rect x="405" y="378" width="470" height="16" rx="4" fill="#4a3d2a" />
        <rect x="405" y="322" width="470" height="13" rx="4" fill="#4a3d2a" />
        <rect x="405" y="348" width="470" height="11" rx="4" fill="#413625" />
        <Silhouette x={640} y={352} s={1.25} glasses tone="#14171f" />
        <g transform="rotate(-4 640 330)">
          <rect x="528" y="252" width="224" height="158" fill="#ddd2b8" stroke="#8a7f66" strokeWidth="3" />
          <line x1="640" y1="252" x2="640" y2="410" stroke="#a99c7e" strokeWidth="3" />
          {[282, 308, 334, 360].map((y) => (
            <g key={y}><line x1="548" y1={y} x2="622" y2={y} stroke="#7d7460" strokeWidth="4" /><line x1="660" y1={y} x2="734" y2={y} stroke="#7d7460" strokeWidth="4" /></g>
          ))}
        </g>
      </g>
      {/* tracks foreground of main layer */}
      <line x1="-200" y1="540" x2="1480" y2="540" stroke="#6b7284" strokeWidth="6" />
      <line x1="-200" y1="578" x2="1480" y2="578" stroke="#565e6e" strokeWidth="6" />
      {Array.from({length: 18}, (_, i) => -140 + i * 92).map((x) => <rect key={x} x={x} y="532" width="52" height="54" fill="#1a1e27" />)}
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="bushes" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 53} intensity={1.0} tint="amber" />
  </>
);

const LetterScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="right" cx="38%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <rect x="-200" y="470" width="1680" height="390" fill="#14100c" />
      <circle cx="300" cy="240" r="150" fill="rgba(240,184,88,0.13)" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <g transform="rotate(-3 640 330)">
        <rect x="370" y="105" width="540" height="450" rx="4" fill="#eee3cb" stroke="#9a8c6e" strokeWidth="3" />
        {[180, 228, 276, 324, 372, 420, 468].map((y, i) => (
          <path key={y} d={`M 425 ${y} q 60 ${i % 2 ? 7 : -7} 130 0 t 130 0 t 130 0`} stroke="#6e6450" strokeWidth="4" fill="none" opacity="0.75" />
        ))}
        <path d="M 425 140 q 45 -8 95 0" stroke="#4c4434" strokeWidth="6" fill="none" />
      </g>
      <g transform="rotate(7 955 470)">
        <rect x="800" y="405" width="310" height="140" rx="4" fill="#d9cdae" stroke="#8a7f66" strokeWidth="3" />
        <polygon points="800,405 955,492 1110,405" fill="#c9bb99" stroke="#8a7f66" strokeWidth="3" />
      </g>
      <g>
        <rect x="238" y="392" width="26" height="86" fill="#e6dcc6" />
        <ellipse cx="251" cy="378" rx="13" ry="24" fill="#f4c772" />
        <circle cx="251" cy="378" r="62" fill="rgba(240,184,88,0.18)" />
      </g>
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="deskLamp" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 54} intensity={0.9} tint="amber" />
  </>
);

const PhotosScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="grid" cx="50%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <rect x="70" y="30" width="1140" height="620" fill="#181b22" stroke="#2d313b" strokeWidth="6" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      {[[215, 105, -4], [500, 85, 3], [790, 105, -2], [355, 360, 2], [675, 365, -3]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x},${y}) rotate(${r})`}>
          <rect x="0" y="0" width="225" height="235" fill="#e6dcc6" stroke="#8a7f66" strokeWidth="3" />
          <rect x="16" y="16" width="193" height="172" fill="#2a2f3a" />
          <Silhouette x={72} y={168} s={0.95} tone="#454c5c" />
          <Silhouette x={150} y={172} s={0.85} tone="#39404e" />
          {/* the cut-out face: jagged black hole where he was */}
          <polygon points="150,52 182,66 176,102 196,124 164,140 138,122 128,88 132,62" fill="#050608" stroke="#e6dcc6" strokeWidth="2" strokeDasharray="5 4" />
        </g>
      ))}
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="gallery" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 55} intensity={0.9} tint="silver" />
  </>
);

const BallroomScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="grid" cx="50%" cy="22%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      {[150, 330, 950, 1130].map((x) => <rect key={x} x={x} y="120" width="42" height="430" fill="#1e222c" stroke="#3a404e" strokeWidth="2" />)}
      <polygon points="-200,560 1480,560 1480,860 -200,860" fill="#171310" />
      {[-80, 180, 440, 700, 960, 1220].map((x) => <line key={x} x1={x} y1="560" x2={x + (x - 640) * 0.7} y2="760" stroke="rgba(220,200,165,0.13)" strokeWidth="4" />)}
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      {/* stained-glass skylight */}
      <polygon points="390,28 890,28 1010,205 270,205" fill="rgba(244,199,114,0.30)" stroke="#8a7f66" strokeWidth="5" />
      {[470, 565, 660, 755].map((x) => <line key={x} x1={x} y1="30" x2={x + (x - 640) * 0.55} y2="203" stroke="#5c5340" strokeWidth="4" />)}
      <line x1="325" y1="118" x2="955" y2="118" stroke="#5c5340" strokeWidth="4" />
      <polygon points="430,205 850,205 1010,560 270,560" fill="rgba(240,184,88,0.10)" />
      <ellipse cx="640" cy="562" rx="330" ry="30" fill="rgba(240,184,88,0.14)" />
      {/* distant organ silhouette */}
      <g fill="#14171f" stroke="#3a404e" strokeWidth="2">
        <rect x="905" y="330" width="150" height="225" />
        {[925, 955, 985, 1015].map((x, i) => <rect key={x} x={x} y={250 + i * 14} width="16" height={110 - i * 14} />)}
      </g>
      {/* empty chairs in a row */}
      {[330, 450, 570, 690].map((x) => (
        <g key={x} stroke="#2c2620" strokeWidth="8" fill="none">
          <path d={`M ${x} 470 L ${x} 560 M ${x + 62} 470 L ${x + 62} 560 M ${x} 505 L ${x + 62} 505 M ${x} 470 L ${x + 62} 470`} />
        </g>
      ))}
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="doorframe" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 56} intensity={1.15} tint="amber" />
  </>
);

const TrainScene = ({camState, localFrame, seed}) => (
  <>
    <NightSkyFar camState={camState} localFrame={localFrame} seed={seed} moonX={1085} moonY={105} moonR={30} />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      {[60, 360, 1020, 1300].map((x) => (
        <g key={x} stroke="#1c2029" strokeWidth="7"><line x1={x} y1="430" x2={x} y2="180" /><line x1={x - 42} y1="215" x2={x + 42} y2="215" /></g>
      ))}
      <path d="M -200 235 Q 640 285 1480 230" stroke="rgba(200,208,220,0.25)" strokeWidth="3" fill="none" />
      <rect x="-200" y="432" width="1680" height="428" fill="#0f1218" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <rect x="105" y="215" width="1070" height="215" rx="26" fill="#2a2f3a" stroke="#7c8496" strokeWidth="4" />
      <rect x="105" y="215" width="1070" height="42" rx="20" fill="#1a1e27" />
      {Array.from({length: 9}, (_, i) => 155 + i * 112).map((x, i) => (
        <g key={x}>
          <rect x={x} y="282" width="80" height="88" rx="8" fill={i === 4 ? '#12151d' : 'rgba(244,199,114,0.88)'} stroke="#10131a" strokeWidth="4" />
          {i !== 4 && i % 3 === 0 && <Silhouette x={x + 40} y={366} s={0.52} tone="#3a2c18" />}
        </g>
      ))}
      <rect x="105" y="398" width="1070" height="16" fill="#8a6a34" opacity="0.8" />
      {[255, 430, 850, 1025].map((x) => (
        <g key={x}><circle cx={x} cy="468" r="42" fill="#0c0e13" stroke="#6b7284" strokeWidth="6" /><circle cx={x} cy="468" r="14" fill="#454c5c" /></g>
      ))}
      <line x1="-200" y1="512" x2="1480" y2="512" stroke="#7c8496" strokeWidth="6" />
      <line x1="-200" y1="548" x2="1480" y2="548" stroke="#565e6e" strokeWidth="6" />
      {Array.from({length: 18}, (_, i) => -140 + i * 92).map((x) => <rect key={x} x={x} y="505" width="52" height="50" fill="#1a1e27" />)}
      <circle cx="112" cy="330" r="15" fill="#f7d58b" />
      <polygon points="112,318 112,345 -190,430 -190,240" fill="rgba(240,184,88,0.13)" />
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="bushes" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 57} intensity={1.05} tint="amber" />
  </>
);

const MapScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="grid" cx="50%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <rect x="80" y="40" width="1120" height="600" rx="8" fill="#14171f" stroke="#2d313b" strokeWidth="5" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <path
        d="M 205 215 L 300 165 L 470 150 L 640 140 L 790 155 L 900 130 L 1010 165 L 1085 225 L 1045 300 L 1075 395 L 990 470 L 900 445 L 835 505 L 760 470 L 640 495 L 520 455 L 420 480 L 330 420 L 250 435 L 215 330 Z"
        fill="#20242e" stroke="#9aa3b4" strokeWidth="4" strokeLinejoin="round"
      />
      {[[1010, 225], [855, 185], [560, 300]].map(([x, y], i) => (
        <g key={i}><circle cx={x} cy={y} r="13" fill="#f4c772" /><circle cx={x} cy={y} r="34" fill="rgba(240,184,88,0.18)" /></g>
      ))}
      <path d="M 1010 225 Q 930 175 855 185 Q 700 225 560 300" stroke="#f4c772" strokeWidth="5" strokeDasharray="14 11" fill="none" />
      <text x="1010" y="185" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" letterSpacing="3" fill="#ebe2cf">NEW JERSEY</text>
      <text x="855" y="150" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" letterSpacing="3" fill="#ebe2cf">MICHIGAN</text>
      <text x="560" y="352" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="4" fill="#f6d186">DENVER</text>
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="deskRight" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 58} intensity={0.85} tint="amber" />
  </>
);

const BustHead = ({x, y, s = 1, clay = '#b8a88e'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M -78 -118 C -88 -30 -70 58 -34 96 L -30 150 L 30 150 L 34 96 C 70 58 88 -30 78 -118 C 60 -172 -60 -172 -78 -118 Z" fill={clay} stroke="#6e6152" strokeWidth="4" />
    <ellipse cx="-84" cy="-18" rx="16" ry="30" fill={clay} stroke="#6e6152" strokeWidth="3" />
    <ellipse cx="84" cy="-18" rx="16" ry="30" fill={clay} stroke="#6e6152" strokeWidth="3" />
    <path d="M -70 -128 C -30 -158 34 -158 70 -126 C 40 -140 -38 -140 -70 -128 Z" fill="#8d7d68" />
    <g stroke="#14100c" strokeWidth="11" fill="rgba(20,16,12,0.10)">
      <rect x="-66" y="-62" width="54" height="42" rx="6" />
      <rect x="12" y="-62" width="54" height="42" rx="6" />
      <line x1="-12" y1="-48" x2="12" y2="-48" />
      <line x1="-66" y1="-52" x2="-84" y2="-58" />
      <line x1="66" y1="-52" x2="84" y2="-58" />
    </g>
    <path d="M 0 -28 L -10 22 L 12 24" stroke="#6e6152" strokeWidth="5" fill="none" />
    <path d="M -30 58 Q 0 68 30 58" stroke="#6e6152" strokeWidth="5" fill="none" />
    <path d="M -52 -84 Q -38 -92 -20 -86 M 22 -86 Q 40 -92 54 -84" stroke="#5c5042" strokeWidth="7" fill="none" />
  </g>
);

const BustScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="slanted" cx="50%" cy="30%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <polygon points="470,-60 810,-60 1010,560 270,560" fill="rgba(240,184,88,0.10)" />
      <rect x="-200" y="520" width="1680" height="340" fill="#14100c" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <BustHead x={640} y={262} s={1.28} />
      <rect x="545" y="500" width="190" height="26" fill="#3a3226" stroke="#6e6152" strokeWidth="3" />
      <polygon points="575,526 705,526 745,600 535,600" fill="#241e16" stroke="#4c4434" strokeWidth="3" />
      {/* sculptor tools */}
      <g stroke="#9aa3b4" strokeWidth="7" strokeLinecap="round">
        <line x1="400" y1="565" x2="505" y2="540" />
        <line x1="790" y1="545" x2="895" y2="570" />
      </g>
      <circle cx="392" cy="568" r="11" fill="#b8a88e" />
      <circle cx="905" cy="572" r="11" fill="#b8a88e" />
      <ellipse cx="640" cy="606" rx="300" ry="24" fill="rgba(240,184,88,0.13)" />
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="deskLamp" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 59} intensity={1.0} tint="amber" />
  </>
);

const TvScene = ({camState, localFrame, seed}) => {
  const flick = 0.97;
  return (
    <>
      <ArchiveRoomFar camState={camState} seed={seed} blindsMode="right" cx="50%" />
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <rect x="-200" y="520" width="1680" height="340" fill="#100d0a" />
        <circle cx="640" cy="300" r="330" fill="rgba(240,184,88,0.10)" />
      </ParallaxLayer>
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <g stroke="#565e6e" strokeWidth="6" strokeLinecap="round">
          <line x1="640" y1="118" x2="430" y2="8" />
          <line x1="640" y1="118" x2="855" y2="14" />
        </g>
        <rect x="300" y="112" width="680" height="448" rx="30" fill="#23201c" stroke="#565046" strokeWidth="5" />
        <rect x="338" y="148" width="520" height="376" rx="42" fill={`rgba(226,205,170,${flick.toFixed(3)})`} stroke="#14110d" strokeWidth="6" />
        <BustHead x={598} y={322} s={1.08} clay="#a08c70" />
        {[205, 268, 331].map((y) => <circle key={y} cx="915" cy={y} r="21" fill="#171410" stroke="#6e6450" strokeWidth="4" />)}
        {[405, 445, 485].map((y) => <line key={y} x1="888" y1={y} x2="942" y2={y} stroke="#4c4434" strokeWidth="6" />)}
        <rect x="430" y="560" width="420" height="20" fill="#1a1712" />
        <ellipse cx="640" cy="596" rx="360" ry="26" fill="rgba(240,184,88,0.15)" />
      </ParallaxLayer>
      <ForegroundFrame camState={camState} variant="doorframe" />
      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 60} intensity={0.9} tint="amber" />
    </>
  );
};

const OfficeScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="right" cx="72%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      {[120, 300].map((x) => (
        <g key={x}><rect x={x} y="90" width="140" height="380" fill="#191d26" stroke="#333947" strokeWidth="3" />
        {[150, 230, 310, 390].map((y) => <line key={y} x1={x + 14} y1={y} x2={x + 126} y2={y} stroke="#454c5c" strokeWidth="5" />)}</g>
      ))}
      <rect x="-200" y="500" width="1680" height="360" fill="#12100d" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <Silhouette x={760} y={392} s={1.5} glasses tone="#14171f" />
      <rect x="330" y="452" width="760" height="34" rx="5" fill="#3a2e20" stroke="#6e5a40" strokeWidth="3" />
      <rect x="370" y="486" width="680" height="105" fill="#241c14" stroke="#4c3e2c" strokeWidth="3" />
      {/* open ledger */}
      <g transform="rotate(-2 560 440)">
        <rect x="410" y="388" width="300" height="72" fill="#e9dfc9" stroke="#9a8c6e" strokeWidth="3" />
        <line x1="560" y1="388" x2="560" y2="460" stroke="#a99c7e" strokeWidth="3" />
        {[408, 428, 448].map((y) => <g key={y}><line x1="428" y1={y} x2="545" y2={y} stroke="#7d7460" strokeWidth="4" /><line x1="578" y1={y} x2="692" y2={y} stroke="#7d7460" strokeWidth="4" /></g>)}
      </g>
      {/* calculator + lamp */}
      <rect x="845" y="398" width="105" height="58" rx="7" fill="#1c2029" stroke="#565e6e" strokeWidth="3" />
      <rect x="858" y="408" width="79" height="18" fill="#cfe0c8" opacity="0.75" />
      <g>
        <line x1="1015" y1="452" x2="975" y2="330" stroke="#565e6e" strokeWidth="9" />
        <polygon points="935,335 1018,305 1042,352 962,378" fill="#2c2620" stroke="#8a7f66" strokeWidth="3" />
        <circle cx="985" cy="352" r="72" fill="rgba(240,184,88,0.17)" />
      </g>
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="deskRight" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 61} intensity={0.9} tint="amber" />
  </>
);

const FingerprintScene = ({camState, localFrame, seed}) => (
  <>
    <ArchiveRoomFar camState={camState} seed={seed} blindsMode="slanted" cx="46%" />
    <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
      <rect x="110" y="35" width="1060" height="610" rx="8" fill="#161920" stroke="#2d313b" strokeWidth="6" />
    </ParallaxLayer>
    <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
      <g transform="rotate(-2 560 340)">
        <rect x="300" y="85" width="520" height="510" rx="5" fill="#e9dfc9" stroke="#9a8c6e" strokeWidth="3" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path
            key={i}
            d={`M ${400 - i * 4} ${500 - i * 6} C ${380 - i * 10} ${330 - i * 8} ${440 - i * 6} ${175 + i * 14} 560 ${168 + i * 16} C 680 ${175 + i * 14} ${742 + i * 8} ${335 - i * 6} ${722 + i * 4} ${500 - i * 6}`}
            fill="none" stroke={i === 3 ? '#b57e2e' : '#4c4434'} strokeWidth={i === 3 ? 8 : 6} opacity="0.88"
          />
        ))}
        <text x="560" y="562" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" letterSpacing="4" fill="#3c362a">JOHN EMIL LIST</text>
      </g>
      <g>
        <circle cx="895" cy="300" r="118" fill="rgba(220,230,244,0.10)" stroke="#c9c2ae" strokeWidth="13" />
        <line x1="978" y1="388" x2="1095" y2="510" stroke="#8a7f66" strokeWidth="30" strokeLinecap="round" />
        <path d="M 830 250 C 865 215 930 218 958 258" stroke="rgba(255,255,255,0.5)" strokeWidth="10" fill="none" strokeLinecap="round" />
      </g>
    </ParallaxLayer>
    <ForegroundFrame camState={camState} variant="deskLamp" />
    <AtmosphereLayer camState={camState} localFrame={localFrame} seed={seed + 62} intensity={0.9} tint="amber" />
  </>
);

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
    case 'mansion':
      visual = <MansionScene {...props} />;
      break;
    case 'mansionFire':
      visual = <MansionScene {...props} burned />;
      break;
    case 'portraitFamily':
      visual = <PortraitFamilyScene {...props} />;
      break;
    case 'portraitMan':
      visual = <PortraitCardScene {...props} gender="male" />;
      break;
    case 'station':
      visual = <StationScene {...props} />;
      break;
    case 'letter':
      visual = <LetterScene {...props} />;
      break;
    case 'letters':
      visual = <LettersScene {...props} />;
      break;
    case 'photos':
      visual = <PhotosScene {...props} />;
      break;
    case 'ballroom':
      visual = <BallroomScene {...props} />;
      break;
    case 'coldfile':
      visual = <ColdFileScene {...props} />;
      break;
    case 'train':
      visual = <TrainScene {...props} />;
      break;
    case 'map':
      visual = <MapScene {...props} />;
      break;
    case 'restaurant':
      visual = <RestaurantScene {...props} variant={1} />;
      break;
    case 'tv':
      visual = <TvScene {...props} />;
      break;
    case 'bust':
      visual = <BustScene {...props} />;
      break;
    case 'office':
      visual = <OfficeScene {...props} />;
      break;
    case 'fingerprint':
      visual = <FingerprintScene {...props} />;
      break;
    case 'interiorDark':
      visual = <InteriorDarkScene {...props} />;
      break;
    case 'court':
      visual = <CourtScene {...props} />;
      break;
    case 'prisonGate':
      visual = <PrisonGateScene {...props} />;
      break;
    default:
      visual = <ColdFileScene {...props} />;
  }

  const audioBaseSec = (scene.audioOffsetMs || 0) / 1000;
  const captionFontSize = (scene.text || '').length > 245 ? 26.5 : 29;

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
        <filter id="ep13-static-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed={7} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect x="0" y="0" width={STAGE_W} height={STAGE_H} filter="url(#ep13-static-grain)" />
    </svg>
  </AbsoluteFill>
);

export const Ep13 = () => {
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
