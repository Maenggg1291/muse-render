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

const PARALLAX = {
  far: 0.15,
  mid: 0.45,
  main: 1.0,
  fg: 1.7,
  fog: 1.9,
};

const TITLE_START = 396;
const TITLE_DURATION = 75; // frames 396..470 inclusive
const FADE_FRAMES = 10;

// Deterministic pseudo-random generator (mulberry32)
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

function generateStars(seed, count, maxY = 420) {
  const rng = createRng(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: -160 + rng() * (STAGE_W + 320),
      y: -90 + rng() * (maxY + 90),
      r: 0.7 + rng() * 1.7,
      baseOpacity: 0.25 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
      speed: 0.03 + rng() * 0.05,
    });
  }
  return stars;
}

function generateDust(seed, count) {
  const rng = createRng(seed);
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: -140 + rng() * (STAGE_W + 280),
      y: -40 + rng() * (STAGE_H + 80),
      r: 1.0 + rng() * 2.4,
      vx: 0.28 + rng() * 0.55,
      vy: -0.18 + rng() * 0.36,
      alpha: 0.16 + rng() * 0.4,
      phase: rng() * Math.PI * 2,
      amber: rng() > 0.78,
    });
  }
  return motes;
}

// Continuous smooth camera motion per beat, honoring scene.cam with distinct direction per scene
function getCameraState(cam, sceneIndex, progress) {
  // Blend linear + subtle sine ease so camera moves continuously from first to last frame
  const p = 0.78 * progress + 0.22 * (0.5 - 0.5 * Math.cos(Math.PI * progress));

  if (cam === 'crane') {
    if (sceneIndex === 0) {
      // Scene 0 (parrot): crane UP + zoom in + gentle pan right
      return {
        dx: interpolate(p, [0, 1], [-22, 24]),
        dy: interpolate(p, [0, 1], [-18, 20]),
        zoom: interpolate(p, [0, 1], [0.0, 0.10]),
      };
    }
    if (sceneIndex === 2) {
      // Scene 2 (house): crane UP + zoom in + pan LEFT (opposite horizontal sweep)
      return {
        dx: interpolate(p, [0, 1], [34, -34]),
        dy: interpolate(p, [0, 1], [-22, 26]),
        zoom: interpolate(p, [0, 1], [0.0, 0.12]),
      };
    }
    // Scene 5 (phone) or fallback crane: diagonal crane sweep + zoom in
    return {
      dx: interpolate(p, [0, 1], [-30, 26]),
      dy: interpolate(p, [0, 1], [22, -24]),
      zoom: interpolate(p, [0, 1], [0.0, 0.12]),
    };
  }

  if (cam === 'push') {
    if (sceneIndex === 1) {
      // Scene 1 (portrait): slow push-in zoom + subtle leftward drift
      return {
        dx: interpolate(p, [0, 1], [16, -16]),
        dy: interpolate(p, [0, 1], [8, -8]),
        zoom: interpolate(p, [0, 1], [0.0, 0.14]),
      };
    }
    // Scene 4 (doorstep): push-in zoom + rightward drift + slight tilt
    return {
      dx: interpolate(p, [0, 1], [-24, 20]),
      dy: interpolate(p, [0, 1], [-10, 14]),
      zoom: interpolate(p, [0, 1], [0.0, 0.15]),
    };
  }

  if (cam === 'track') {
    // Scene 3 (interiorDark): steady lateral tracking across the room
    return {
      dx: interpolate(p, [0, 1], [58, -58]),
      dy: interpolate(p, [0, 1], [6, -6]),
      zoom: interpolate(p, [0, 1], [0.02, 0.06]),
    };
  }

  // 'orbit': curved pan + zoom
  const angle = p * Math.PI;
  return {
    dx: interpolate(p, [0, 1], [-36, 36]),
    dy: Math.sin(angle) * 18 - 6,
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
      transformOrigin: '640px 305px',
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

// Front atmospheric fog/mist + floating dust layer (~1.9x parallax, in front of subject)
const AtmosphereLayer = ({camState, localFrame, seed, intensity = 1, tint = 'silver'}) => {
  const motes = React.useMemo(() => generateDust(seed, 34), [seed]);
  const driftA = ((localFrame * 1.45) % 900) - 450;
  const driftB = -(((localFrame * 0.95) % 800) - 400);
  const mistIdA = `mist-a-${seed}`;
  const mistIdB = `mist-b-${seed}`;
  const mistColor = tint === 'amber' ? '238, 224, 198' : '228, 234, 242';

  return (
    <ParallaxLayer camState={camState} factor={PARALLAX.fog} zIndex={5}>
      <defs>
        <radialGradient id={mistIdA} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(${mistColor}, ${(0.22 * intensity).toFixed(3)})`} />
          <stop offset="55%" stopColor={`rgba(${mistColor}, ${(0.09 * intensity).toFixed(3)})`} />
          <stop offset="100%" stopColor={`rgba(${mistColor}, 0)`} />
        </radialGradient>
        <radialGradient id={mistIdB} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(242, 245, 250, ${(0.17 * intensity).toFixed(3)})`} />
          <stop offset="60%" stopColor={`rgba(242, 245, 250, ${(0.06 * intensity).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(242, 245, 250, 0)" />
        </radialGradient>
      </defs>

      {/* Sideways drifting translucent mist ribbons */}
      <g transform={`translate(${driftA.toFixed(1)}, 0)`}>
        <ellipse cx="420" cy="430" rx="580" ry="155" fill={`url(#${mistIdA})`} />
        <ellipse cx="1180" cy="360" rx="520" ry="135" fill={`url(#${mistIdA})`} />
      </g>
      <g transform={`translate(${driftB.toFixed(1)}, 0)`}>
        <ellipse cx="760" cy="240" rx="540" ry="130" fill={`url(#${mistIdB})`} />
        <ellipse cx="120" cy="510" rx="460" ry="140" fill={`url(#${mistIdB})`} />
      </g>

      {/* Deterministic floating dust motes */}
      {motes.map((m, idx) => {
        const px = ((m.x + localFrame * m.vx + 1600) % 1600) - 160;
        const py = m.y + Math.sin(localFrame * 0.03 + m.phase) * 14 + localFrame * m.vy * 0.25;
        const twinkle = 0.55 + 0.45 * Math.sin(localFrame * 0.06 + m.phase);
        const fill = m.amber
          ? `rgba(242, 198, 122, ${(m.alpha * twinkle * intensity).toFixed(3)})`
          : `rgba(236, 240, 246, ${(m.alpha * twinkle * intensity).toFixed(3)})`;
        return <circle key={idx} cx={px} cy={py} r={m.r} fill={fill} />;
      })}
    </ParallaxLayer>
  );
};

// ============================================================================
// SCENE 1: PARROT — Large dark-room birdcage, grey parrot silhouette, moon window, "BUD", sound waves
// ============================================================================
const ParrotScene = ({camState, localFrame}) => {
  const stars = React.useMemo(() => generateStars(101, 46, 360), []);
  const breathe = Math.sin(localFrame * 0.075) * 1.8;
  const headTilt = Math.sin(localFrame * 0.045) * 3.2;
  const cageSway = Math.sin(localFrame * 0.028) * 1.1;

  // Pulse sound waves stronger around "'Don't shoot!'" (seconds 8.0..10.2 -> frames 240..306)
  const localSec = localFrame / 30;
  const quoteBoost =
    localSec >= 7.8 && localSec <= 10.6
      ? 1.0
      : localSec >= 5.6 && localSec <= 7.8
        ? 0.72
        : 0.48;

  const waveRings = [0, 1, 2, 3].map((idx) => {
    const cycle = ((localFrame * 0.032 + idx * 0.25) % 1);
    const radius = 24 + cycle * 115;
    const opacity = (1 - cycle) * Math.sin(cycle * Math.PI) * 0.85 * quoteBoost;
    return {radius, opacity};
  });

  return (
    <>
      {/* FAR 0.15x: Night sky, stars, moon, distant treeline */}
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <linearGradient id="parrot-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#050608" />
            <stop offset="55%" stopColor="#12161d" />
            <stop offset="100%" stopColor="#232830" />
          </linearGradient>
          <radialGradient id="parrot-moon-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(244,238,224,0.88)" />
            <stop offset="22%" stopColor="rgba(220,224,232,0.36)" />
            <stop offset="65%" stopColor="rgba(165,175,190,0.08)" />
            <stop offset="100%" stopColor="rgba(165,175,190,0)" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#parrot-sky)" />
        {stars.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill="#ebe6d8"
            opacity={s.baseOpacity * (0.7 + 0.3 * Math.sin(localFrame * s.speed + s.phase))}
          />
        ))}
        {/* Moon */}
        <circle cx="815" cy="185" r="190" fill="url(#parrot-moon-halo)" />
        <circle cx="815" cy="185" r="46" fill="#ede6d6" />
        <circle cx="803" cy="175" r="11" fill="rgba(130,136,146,0.22)" />
        <circle cx="828" cy="196" r="14" fill="rgba(130,136,146,0.18)" />
        {/* Distant Michigan treeline outside window */}
        <path
          d="M-200 470 L-120 420 L-60 445 L10 398 L75 435 L145 385 L210 430 L280 392 L355 438 L430 378 L505 426 L580 388 L660 428 L740 375 L825 418 L905 384 L985 430 L1065 390 L1140 428 L1220 388 L1320 436 L1480 410 L1480 860 L-200 860 Z"
          fill="#0c0e12"
        />
      </ParallaxLayer>

      {/* MID 0.45x: Dark living room back wall with large moonlit window & curtains */}
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <linearGradient id="parrot-wall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#121418" />
            <stop offset="50%" stopColor="#1b1e24" />
            <stop offset="100%" stopColor="#0d0f13" />
          </linearGradient>
          <linearGradient id="parrot-light-shaft" x1="0.7" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="rgba(230,234,242,0.26)" />
            <stop offset="60%" stopColor="rgba(205,212,224,0.09)" />
            <stop offset="100%" stopColor="rgba(205,212,224,0)" />
          </linearGradient>
        </defs>

        {/* Room wall with large centered window cutout */}
        <path
          fillRule="evenodd"
          d={`M ${-BLEED_X} ${-BLEED_Y} H ${STAGE_W + BLEED_X} V ${STAGE_H + BLEED_Y} H ${-BLEED_X} Z M 370 76 H 910 V 490 H 370 Z`}
          fill="url(#parrot-wall)"
        />
        {/* Subtle vertical wallpaper ribs */}
        {[-120, -40, 40, 120, 200, 280, 990, 1070, 1150, 1230, 1310].map((x) => (
          <line key={x} x1={x} y1={-120} x2={x} y2={840} stroke="rgba(255,255,255,0.025)" strokeWidth="2" />
        ))}
        {/* Wainscoting molding */}
        <rect x={-BLEED_X} y="490" width={SVG_W} height="14" fill="#262a32" />
        <rect x={-BLEED_X} y="504" width={SVG_W} height="340" fill="#101216" />

        {/* Window frame & mullions */}
        <rect x="356" y="62" width="568" height="442" fill="none" stroke="#2c313b" strokeWidth="18" />
        <rect x="370" y="76" width="540" height="414" fill="rgba(205,216,232,0.06)" stroke="#5b626f" strokeWidth="3" />
        <line x1="640" y1="76" x2="640" y2="490" stroke="#252932" strokeWidth="10" />
        <line x1="370" y1="278" x2="910" y2="278" stroke="#252932" strokeWidth="12" />
        <line x1="505" y1="76" x2="505" y2="490" stroke="#1e222a" strokeWidth="4" />
        <line x1="775" y1="76" x2="775" y2="490" stroke="#1e222a" strokeWidth="4" />
        {/* Window sill */}
        <rect x="336" y="488" width="608" height="20" rx="3" fill="#3a404b" />
        <line x1="340" y1="490" x2="940" y2="490" stroke="#7d8594" strokeWidth="2" />

        {/* Parted sheer curtains on window sides */}
        <path
          d="M356 62 L442 62 C432 195 408 320 382 496 L332 496 Z"
          fill="#1b1e25"
          stroke="rgba(190,196,208,0.22)"
          strokeWidth="2"
        />
        <path
          d="M924 62 L838 62 C848 195 872 320 898 496 L948 496 Z"
          fill="#1b1e25"
          stroke="rgba(190,196,208,0.22)"
          strokeWidth="2"
        />

        {/* Moonlight beam pouring through window */}
        <polygon points="410,95 900,95 720,640 160,640" fill="url(#parrot-light-shaft)" />

        {/* Distant dim table lamp silhouette on far left */}
        <path d="M150 375 L235 375 L252 440 L132 440 Z" fill="#1e2128" stroke="#444a55" strokeWidth="2" />
        <rect x="184" y="440" width="16" height="54" fill="#17191f" />
      </ParallaxLayer>

      {/* MAIN 1.0x: Large vintage birdcage + African Grey parrot silhouette + "BUD" tag + sound waves */}
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id="parrot-cage-metal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6c7380" />
            <stop offset="35%" stopColor="#d7d2c4" />
            <stop offset="65%" stopColor="#858c98" />
            <stop offset="100%" stopColor="#464c56" />
          </linearGradient>
          <radialGradient id="parrot-back-glow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="rgba(226,232,242,0.24)" />
            <stop offset="70%" stopColor="rgba(180,190,206,0.06)" />
            <stop offset="100%" stopColor="rgba(180,190,206,0)" />
          </radialGradient>
          <linearGradient id="parrot-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6c727e" />
            <stop offset="45%" stopColor="#3c4048" />
            <stop offset="100%" stopColor="#1b1e24" />
          </linearGradient>
          <linearGradient id="parrot-plaque" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e5c890" />
            <stop offset="55%" stopColor="#b98a44" />
            <stop offset="100%" stopColor="#7a5624" />
          </linearGradient>
        </defs>

        <g transform={`translate(640, 274) rotate(${cageSway.toFixed(2)}, 0, -274)`}>
          {/* Subtle moonlight halo behind the cage for crisp figure-ground contrast */}
          <ellipse cx="0" cy="10" rx="220" ry="230" fill="url(#parrot-back-glow)" />

          {/* Hanging chain from ceiling */}
          <line x1="0" y1="-360" x2="0" y2="-212" stroke="#9ea5b2" strokeWidth="5" strokeDasharray="10 5" />
          <circle cx="0" cy="-204" r="14" fill="none" stroke="url(#parrot-cage-metal)" strokeWidth="5" />

          {/* Back cage bars (subtle depth behind parrot) */}
          {[-112, -74, -37, 0, 37, 74, 112].map((bx) => (
            <line
              key={`back-${bx}`}
              x1={bx}
              y1={-120}
              x2={bx}
              y2={155}
              stroke="rgba(130,138,150,0.34)"
              strokeWidth="2.5"
            />
          ))}

          {/* Wooden perch inside cage */}
          <rect x="-132" y="42" width="264" height="12" rx="6" fill="#463e34" stroke="#857867" strokeWidth="1.5" />

          {/* AFRICAN GREY PARROT SILHOUETTE (large, bold, unmistakable) */}
          <g transform={`translate(-6, ${(42 + breathe * 0.4).toFixed(2)})`}>
            {/* Tail feathers */}
            <path
              d="M -26 4 L -78 96 L -54 102 L -36 74 L -50 112 L -26 112 L -4 34 Z"
              fill="#2c3038"
              stroke="#7e8694"
              strokeWidth="1.8"
            />
            {/* Main body & folded wing */}
            <path
              d="M -30 -54 C -46 -22 -42 18 -14 34 C 12 46 44 26 52 -4 C 58 -26 48 -56 26 -72 C 8 -84 -16 -76 -30 -54 Z"
              fill="url(#parrot-body)"
              stroke="#aeb5c2"
              strokeWidth="2.2"
            />
            {/* Wing feather highlight contour */}
            <path
              d="M -24 -30 C -26 2 -6 24 24 22 C 36 20 42 4 38 -18 C 30 -38 2 -46 -24 -30 Z"
              fill="#505662"
              stroke="rgba(225,228,236,0.45)"
              strokeWidth="1.5"
            />
            <path d="M -12 -6 C 2 4 18 6 32 0" fill="none" stroke="rgba(225,228,236,0.32)" strokeWidth="1.5" />
            <path d="M -8 8 C 4 16 18 17 29 12" fill="none" stroke="rgba(225,228,236,0.28)" strokeWidth="1.5" />

            {/* Head & hooked parrot beak (subtle tilt animation) */}
            <g transform={`translate(18, -74) rotate(${headTilt.toFixed(2)})`}>
              {/* Head */}
              <path
                d="M -28 8 C -30 -24 -8 -44 20 -42 C 42 -40 54 -22 50 -2 C 46 14 26 24 4 22 Z"
                fill="#59606d"
                stroke="#cbd0da"
                strokeWidth="2.2"
              />
              {/* Pale cheek patch characteristic of African Grey */}
              <ellipse cx="25" cy="-14" rx="13" ry="10" fill="#c7ccd6" opacity="0.72" />
              {/* Small dark eye dot */}
              <circle cx="27" cy="-16" r="3.4" fill="#0d0f13" />
              <circle cx="28.3" cy="-17.2" r="1.1" fill="#f4ecd8" />
              {/* Iconic curved hooked parrot beak */}
              <path
                d="M 46 -22 C 68 -24 80 -8 76 14 C 72 6 62 4 50 4 L 44 -4 Z"
                fill="#1d2027"
                stroke="#c7ccd6"
                strokeWidth="2"
              />
              {/* Lower beak */}
              <path d="M 48 4 C 58 6 62 12 56 17 C 49 16 44 12 44 6 Z" fill="#15181e" stroke="#9aa2b0" strokeWidth="1.5" />
            </g>

            {/* Claws gripping perch */}
            <path d="M -2 34 C -4 44 -10 50 -4 52 M 8 34 C 6 44 2 50 8 52" stroke="#9ba2ae" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <path d="M 24 32 C 22 44 18 50 24 52 M 32 32 C 30 44 28 50 34 52" stroke="#9ba2ae" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </g>

          {/* Subtle sound waves emanating from the parrot's beak */}
          <g transform="translate(88, -32)">
            {waveRings.map((ring, idx) => (
              <path
                key={idx}
                d={`M ${(ring.radius * 0.48).toFixed(1)} ${(-ring.radius * 0.72).toFixed(1)} A ${ring.radius.toFixed(1)} ${ring.radius.toFixed(1)} 0 0 1 ${(ring.radius * 0.48).toFixed(1)} ${(ring.radius * 0.72).toFixed(1)}`}
                fill="none"
                stroke={idx % 2 === 0 ? '#f0c474' : '#e6e2d5'}
                strokeWidth={2.8 - idx * 0.35}
                strokeLinecap="round"
                opacity={ring.opacity.toFixed(3)}
              />
            ))}
          </g>

          {/* Front cage dome & outer silhouette */}
          <path
            d="M -154 156 L -154 -84 C -154 -172 -88 -196 0 -196 C 88 -196 154 -172 154 -84 L 154 156"
            fill="none"
            stroke="url(#parrot-cage-metal)"
            strokeWidth="8"
          />
          {/* Decorative dome ribs */}
          {[-118, -82, -44, 0, 44, 82, 118].map((bx) => {
            const topY = -Math.sqrt(Math.max(0, 1 - (bx / 154) ** 2)) * 112 - 84;
            return (
              <line
                key={`front-${bx}`}
                x1={bx}
                y1={topY}
                x2={bx}
                y2={156}
                stroke="url(#parrot-cage-metal)"
                strokeWidth={bx === 0 ? 4 : 3.2}
                opacity="0.86"
              />
            );
          })}
          {/* Horizontal cross rings */}
          <line x1="-154" y1="-84" x2="154" y2="-84" stroke="url(#parrot-cage-metal)" strokeWidth="6" />
          <line x1="-154" y1="36" x2="154" y2="36" stroke="url(#parrot-cage-metal)" strokeWidth="5" />
          <line x1="-130" y1="-142" x2="130" y2="-142" stroke="url(#parrot-cage-metal)" strokeWidth="4" />

          {/* Cage tray base */}
          <path
            d="M -168 156 L 168 156 L 156 202 L -156 202 Z"
            fill="#1e222a"
            stroke="url(#parrot-cage-metal)"
            strokeWidth="5"
          />
          <rect x="-174" y="148" width="348" height="14" rx="5" fill="#3a404c" stroke="#c8c4b6" strokeWidth="2" />

          {/* Small nameplate plaque on cage: "BUD" */}
          <g transform="translate(0, 179)">
            <rect x="-46" y="-15" width="92" height="30" rx="4" fill="url(#parrot-plaque)" stroke="#f6e3ba" strokeWidth="1.6" />
            <circle cx="-36" cy="0" r="2.5" fill="#463214" />
            <circle cx="36" cy="0" r="2.5" fill="#463214" />
            <text
              x="0"
              y="6"
              textAnchor="middle"
              fill="#19130a"
              fontFamily="Georgia, serif"
              fontWeight="700"
              fontSize="17"
              letterSpacing="4"
            >
              BUD
            </text>
          </g>
        </g>
      </ParallaxLayer>

      {/* FOREGROUND 1.7x (blurred): Room curtain & silhouetted chair/plant edges partially outside frame */}
      <ParallaxLayer camState={camState} factor={PARALLAX.fg} blur={6} zIndex={4}>
        {/* Left hanging heavy drape */}
        <path d="M -200 -140 L 148 -140 C 110 120 96 360 135 860 L -200 860 Z" fill="#07080b" />
        {/* Right blurred potted branch / floor lamp edge */}
        <path d="M 1140 -140 L 1480 -140 L 1480 860 L 1160 860 C 1210 560 1185 250 1140 -140 Z" fill="#07080b" />
        <path
          d="M 1180 540 C 1100 470 1045 430 980 410 C 1030 450 1070 495 1120 555 Z"
          fill="#0a0c10"
        />
        <path
          d="M 1210 470 C 1130 390 1080 355 1030 325 C 1085 375 1130 430 1165 495 Z"
          fill="#090b0f"
        />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={109} intensity={1.0} tint="silver" />
    </>
  );
};

// ============================================================================
// SCENE 2: PORTRAIT — Large bright archive photo card, tilted, generic male silhouette, clip, "MARTIN 'MARTY' DURAM — 45"
// ============================================================================
const PortraitScene = ({camState, localFrame}) => {
  const lampFlicker = 0.96 + 0.04 * Math.sin(localFrame * 0.14);

  return (
    <>
      {/* FAR 0.15x: Deep dark archive room backdrop with venetian blind shadow bands */}
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <radialGradient id="portrait-bg" cx="45%" cy="38%" r="72%">
            <stop offset="0%" stopColor="#262930" />
            <stop offset="55%" stopColor="#121419" />
            <stop offset="100%" stopColor="#060709" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#portrait-bg)" />
        {/* Slanted venetian blind light/shadow stripes */}
        {[-60, 40, 140, 240, 340, 440, 540, 640].map((y, idx) => (
          <polygon
            key={idx}
            points={`-200,${y} 1480,${y - 170} 1480,${y - 125} -200,${y + 45}`}
            fill="rgba(235,230,218,0.035)"
          />
        ))}
      </ParallaxLayer>

      {/* MID 0.45x: Detective case board, faint pinned folders, string lines, muted amber lamp pool */}
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id="portrait-lamp" cx="28%" cy="18%" r="65%">
            <stop offset="0%" stopColor={`rgba(228,166,76,${(0.28 * lampFlicker).toFixed(3)})`} />
            <stop offset="48%" stopColor="rgba(218,175,112,0.08)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        {/* Subtle corkboard / case desk grid */}
        <rect x="60" y="-20" width="1160" height="720" rx="8" fill="#17191f" stroke="#2d313b" strokeWidth="6" />
        {/* Faint background dossier folders */}
        <g opacity="0.45" transform="translate(170, 120) rotate(-7)">
          <rect x="0" y="0" width="240" height="300" rx="3" fill="#252830" stroke="#454a56" strokeWidth="2" />
          <line x1="28" y1="54" x2="210" y2="54" stroke="#5c6270" strokeWidth="3" />
          <line x1="28" y1="86" x2="180" y2="86" stroke="#454b57" strokeWidth="2" />
          <line x1="28" y1="112" x2="195" y2="112" stroke="#454b57" strokeWidth="2" />
          <line x1="28" y1="138" x2="160" y2="138" stroke="#454b57" strokeWidth="2" />
        </g>
        <g opacity="0.42" transform="translate(910, 140) rotate(6)">
          <rect x="0" y="0" width="235" height="295" rx="3" fill="#23262e" stroke="#424752" strokeWidth="2" />
          <line x1="28" y1="60" x2="205" y2="60" stroke="#5a606e" strokeWidth="3" />
          <line x1="28" y1="92" x2="178" y2="92" stroke="#444955" strokeWidth="2" />
          <line x1="28" y1="118" x2="195" y2="118" stroke="#444955" strokeWidth="2" />
        </g>
        {/* Evidence board connecting threads */}
        <line x1="280" y1="150" x2="640" y2="105" stroke="rgba(215,165,92,0.28)" strokeWidth="2" strokeDasharray="6 4" />
        <line x1="640" y1="105" x2="1010" y2="170" stroke="rgba(215,165,92,0.24)" strokeWidth="2" strokeDasharray="6 4" />
        {/* Warm desk-lamp spill */}
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#portrait-lamp)" />
      </ParallaxLayer>

      {/* MAIN 1.0x: Large bright tilted archive photo card, binder clip/pin, generic male silhouette */}
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id="portrait-card-paper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5eedc" />
            <stop offset="55%" stopColor="#e6dcc6" />
            <stop offset="100%" stopColor="#cfc3a8" />
          </linearGradient>
          <radialGradient id="portrait-photo-bg" cx="44%" cy="38%" r="68%">
            <stop offset="0%" stopColor="#6c717a" />
            <stop offset="58%" stopColor="#2f333b" />
            <stop offset="100%" stopColor="#14161b" />
          </radialGradient>
          <linearGradient id="portrait-clip-metal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5b616c" />
            <stop offset="45%" stopColor="#e5e0d2" />
            <stop offset="100%" stopColor="#3c414a" />
          </linearGradient>
          <filter id="portrait-card-shadow" x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="12" dy="18" stdDeviation="14" floodColor="#000000" floodOpacity="0.78" />
          </filter>
          <clipPath id="portrait-photo-clip">
            <rect x="-190" y="-150" width="380" height="254" />
          </clipPath>
        </defs>

        <g transform="translate(640, 310) scale(0.92) rotate(-3.4)" filter="url(#portrait-card-shadow)">
          {/* Backing archive index sheet slightly skewed underneath */}
          <rect
            x="-238"
            y="-182"
            width="476"
            height="376"
            rx="4"
            fill="#c9beaa"
            transform="rotate(2.6)"
            opacity="0.72"
          />

          {/* Main bright cream archive card */}
          <rect
            x="-232"
            y="-190"
            width="464"
            height="386"
            rx="4"
            fill="url(#portrait-card-paper)"
            stroke="#fff7e6"
            strokeWidth="2"
          />
          {/* Subtle inner archival frame border */}
          <rect x="-214" y="-172" width="428" height="350" fill="none" stroke="rgba(45,42,36,0.22)" strokeWidth="1.5" />

          {/* Photo aperture */}
          <rect x="-192" y="-152" width="384" height="258" fill="url(#portrait-photo-bg)" stroke="#23252a" strokeWidth="3" />

          {/* Generic male silhouette (head + broad shoulders, NO facial features) */}
          <g clipPath="url(#portrait-photo-clip)">
            {/* Subtle backlight halo behind head & shoulders */}
            <ellipse cx="0" cy="-28" rx="145" ry="118" fill="rgba(235,230,216,0.16)" />
            {/* Shoulders & collared jacket silhouette */}
            <path
              d="M -165 112 C -156 54 -122 24 -64 14 L -32 4 L 32 4 L 64 14 C 122 24 156 54 165 112 Z"
              fill="#121418"
              stroke="rgba(226,222,212,0.42)"
              strokeWidth="2"
            />
            {/* Shirt collar notch hint (purely geometric) */}
            <path d="M -30 8 L 0 42 L 30 8" fill="none" stroke="rgba(215,212,202,0.3)" strokeWidth="2.5" />
            {/* Neck */}
            <rect x="-26" y="-26" width="52" height="38" rx="8" fill="#121418" />
            {/* Generic head silhouette (clean, faceless) */}
            <path
              d="M -46 -68 C -48 -108 -26 -130 0 -130 C 26 -130 48 -108 46 -68 C 44 -34 26 -14 0 -14 C -26 -14 -44 -34 -46 -68 Z"
              fill="#111317"
              stroke="rgba(238,232,218,0.48)"
              strokeWidth="2.2"
            />
            {/* Subtle rim highlight on left side of head & shoulder */}
            <path
              d="M -44 -72 C -46 -104 -26 -126 -4 -128"
              fill="none"
              stroke="rgba(246,232,200,0.68)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M -146 92 C -136 48 -108 26 -62 16"
              fill="none"
              stroke="rgba(246,232,200,0.52)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>

          {/* Small vintage photo corner mounts */}
          {[
            [-192, -152, 1, 1],
            [192, -152, -1, 1],
            [-192, 106, 1, -1],
            [192, 106, -1, -1],
          ].map(([cx, cy, sx, sy], idx) => (
            <polygon
              key={idx}
              points={`${cx},${cy} ${cx + 22 * sx},${cy} ${cx},${cy + 22 * sy}`}
              fill="#2c2a26"
              opacity="0.72"
            />
          ))}

          {/* Archival rule line + required small text on card */}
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
            MARTIN &apos;MARTY&apos; DURAM — 45
          </text>

          {/* Metallic binder clip & brass push-pin at top */}
          <g transform="translate(0, -194)">
            {/* Wire handles */}
            <path
              d="M -16 4 C -22 -28 -9 -40 0 -40 C 9 -40 22 -28 16 4"
              fill="none"
              stroke="#d5d2c8"
              strokeWidth="4"
            />
            {/* Clip clamp body */}
            <rect x="-36" y="-8" width="72" height="30" rx="4" fill="url(#portrait-clip-metal)" stroke="#23262d" strokeWidth="2" />
            <line x1="-32" y1="4" x2="32" y2="4" stroke="#2f333c" strokeWidth="2" />
            {/* Brass push-pin head */}
            <circle cx="0" cy="8" r="10" fill="#d79c45" stroke="#f7e0b0" strokeWidth="2" />
            <circle cx="-3" cy="5" r="3" fill="#fff3d6" opacity="0.85" />
          </g>
        </g>
      </ParallaxLayer>

      {/* FOREGROUND 1.7x (blurred): Lamp rim top-left, folder corner bottom-right */}
      <ParallaxLayer camState={camState} factor={PARALLAX.fg} blur={6} zIndex={4}>
        {/* Desk lamp shade edge at upper left */}
        <path d="M -200 -140 L 210 -140 L 145 95 C 45 125 -85 105 -200 45 Z" fill="#07080b" />
        {/* Blurred foreground case folder edge at bottom right */}
        <path d="M 1035 510 L 1480 430 L 1480 860 L 960 860 Z" fill="#090b0f" />
        {/* Blurred pen/clip silhouette at bottom left */}
        <rect x="-120" y="545" width="320" height="34" rx="14" transform="rotate(-18 40 562)" fill="#0a0c10" />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={209} intensity={0.85} tint="amber" />
    </>
  );
};

// ============================================================================
// SCENE 3: HOUSE — Large rural Michigan house at dark dawn, glowing amber windows, path, trees, moon
// ============================================================================
const HouseScene = ({camState, localFrame}) => {
  const stars = React.useMemo(() => generateStars(301, 52, 340), []);
  const windowGlow = 0.92 + 0.08 * Math.sin(localFrame * 0.09);

  return (
    <>
      {/* FAR 0.15x: Pre-dawn rural sky, moon, stars, distant Michigan hills */}
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <linearGradient id="house-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#050608" />
            <stop offset="48%" stopColor="#131720" />
            <stop offset="82%" stopColor="#2b313d" />
            <stop offset="100%" stopColor="#191c24" />
          </linearGradient>
          <radialGradient id="house-moon-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(244,238,224,0.85)" />
            <stop offset="28%" stopColor="rgba(216,222,232,0.32)" />
            <stop offset="70%" stopColor="rgba(160,170,185,0.06)" />
            <stop offset="100%" stopColor="rgba(160,170,185,0)" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#house-sky)" />
        {stars.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill="#ece6d8"
            opacity={s.baseOpacity * (0.65 + 0.35 * Math.sin(localFrame * s.speed + s.phase))}
          />
        ))}
        {/* Moon high left */}
        <circle cx="285" cy="148" r="180" fill="url(#house-moon-glow)" />
        <circle cx="285" cy="148" r="40" fill="#eee8d8" />
        <circle cx="275" cy="140" r="10" fill="rgba(130,136,146,0.22)" />

        {/* Distant rolling rural hills */}
        <path
          d="M -200 415 Q 140 355 460 398 T 1040 375 T 1480 405 L 1480 860 L -200 860 Z"
          fill="#151820"
        />
      </ParallaxLayer>

      {/* MID 0.45x: Tall pine & deciduous trees flanking the yard, wooden rural fence */}
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        {/* Back forest treeline */}
        <path
          d="M -200 455 L -130 330 L -85 375 L -30 275 L 25 360 L 82 250 L 142 355 L 200 285 L 255 370 L 315 315 L 365 405 L 900 405 L 955 295 L 1010 365 L 1075 245 L 1135 350 L 1195 270 L 1260 365 L 1335 280 L 1410 385 L 1480 340 L 1480 860 L -200 860 Z"
          fill="#0f1217"
          stroke="rgba(180,188,200,0.12)"
          strokeWidth="1.5"
        />
        {/* Rural split-rail fence left & right */}
        {[-120, 40, 200, 1020, 1180, 1340].map((fx) => (
          <rect key={fx} x={fx} y="418" width="12" height="58" fill="#232730" />
        ))}
        <rect x="-180" y="432" width="430" height="7" fill="#272c36" />
        <rect x="-180" y="452" width="430" height="7" fill="#21252e" />
        <rect x="980" y="432" width="480" height="7" fill="#272c36" />
        <rect x="980" y="452" width="480" height="7" fill="#21252e" />
        {/* Yard ground plane */}
        <rect x={-BLEED_X} y="445" width={SVG_W} height="415" fill="#101217" />
      </ParallaxLayer>

      {/* MAIN 1.0x: Large rural Michigan house with glowing amber windows & winding footpath */}
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id="house-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#292e38" />
            <stop offset="100%" stopColor="#16191f" />
          </linearGradient>
          <radialGradient id="house-amber-spill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(244,186,90,${(0.75 * windowGlow).toFixed(3)})`} />
            <stop offset="45%" stopColor={`rgba(218,142,48,${(0.28 * windowGlow).toFixed(3)})`} />
            <stop offset="100%" stopColor="rgba(218,142,48,0)" />
          </radialGradient>
          <linearGradient id="house-path" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#656970" />
            <stop offset="45%" stopColor="#42464f" />
            <stop offset="100%" stopColor="#1d2027" />
          </linearGradient>
        </defs>

        {/* Ground mound under house */}
        <ellipse cx="640" cy="462" rx="520" ry="48" fill="#171a21" />

        {/* Winding gravel footpath leading forward from porch steps */}
        <path
          d="M 595 452 L 685 452 C 708 515 745 590 835 760 L 475 760 C 540 595 575 518 595 452 Z"
          fill="url(#house-path)"
          stroke="rgba(210,206,196,0.22)"
          strokeWidth="2"
        />

        {/* MAIN RURAL HOUSE (large & clear, spanning x=320..960, y=135..465) */}
        <g>
          {/* Chimney */}
          <rect x="782" y="136" width="44" height="92" fill="#1e222a" stroke="#575f6d" strokeWidth="2" />
          <rect x="774" y="132" width="60" height="12" fill="#323742" />

          {/* Main house body */}
          <rect x="355" y="255" width="570" height="198" fill="url(#house-wall)" stroke="#5b6372" strokeWidth="2.2" />
          {/* Horizontal clapboard siding lines */}
          {[278, 300, 322, 344, 366, 388, 410, 432].map((sy) => (
            <line key={sy} x1="358" y1={sy} x2="922" y2={sy} stroke="rgba(220,226,236,0.08)" strokeWidth="1.5" />
          ))}

          {/* Pitched main gable roof */}
          <polygon
            points="318,262 640,126 962,262"
            fill="#14171d"
            stroke="#8a92a1"
            strokeWidth="3.5"
          />
          {/* Central upper attic gable */}
          <polygon
            points="515,256 640,162 765,256"
            fill="#232832"
            stroke="#737b8a"
            strokeWidth="2.5"
          />

          {/* Warm amber light halos around glowing windows */}
          <circle cx="445" cy="348" r="95" fill="url(#house-amber-spill)" />
          <circle cx="835" cy="348" r="102" fill="url(#house-amber-spill)" />
          <circle cx="640" cy="222" r="78" fill="url(#house-amber-spill)" />

          {/* Upper attic glowing amber window */}
          <rect x="612" y="192" width="56" height="58" fill="#e9ad52" stroke="#22262e" strokeWidth="4" />
          <line x1="640" y1="192" x2="640" y2="250" stroke="#232730" strokeWidth="3.5" />
          <line x1="612" y1="221" x2="668" y2="221" stroke="#232730" strokeWidth="3.5" />

          {/* Left living room glowing amber window */}
          <rect x="405" y="308" width="82" height="86" fill="#e8a748" stroke="#1f232b" strokeWidth="5" />
          <rect x="411" y="314" width="70" height="74" fill="#f7cf82" opacity={(0.85 * windowGlow).toFixed(2)} />
          <line x1="446" y1="308" x2="446" y2="394" stroke="#232730" strokeWidth="4" />
          <line x1="405" y1="351" x2="487" y2="351" stroke="#232730" strokeWidth="4" />
          {/* Shutters */}
          <rect x="385" y="308" width="18" height="86" fill="#171a20" stroke="#474e5c" strokeWidth="1.5" />
          <rect x="489" y="308" width="18" height="86" fill="#171a20" stroke="#474e5c" strokeWidth="1.5" />

          {/* Right bedroom glowing amber window */}
          <rect x="794" y="308" width="82" height="86" fill="#e8a748" stroke="#1f232b" strokeWidth="5" />
          <rect x="800" y="314" width="70" height="74" fill="#f5c670" opacity={(0.9 * windowGlow).toFixed(2)} />
          <line x1="835" y1="308" x2="835" y2="394" stroke="#232730" strokeWidth="4" />
          <line x1="794" y1="351" x2="876" y2="351" stroke="#232730" strokeWidth="4" />
          <rect x="774" y="308" width="18" height="86" fill="#171a20" stroke="#474e5c" strokeWidth="1.5" />
          <rect x="878" y="308" width="18" height="86" fill="#171a20" stroke="#474e5c" strokeWidth="1.5" />

          {/* Covered front porch */}
          <polygon points="525,310 640,272 755,310" fill="#171a21" stroke="#7d8594" strokeWidth="2.5" />
          <rect x="536" y="310" width="208" height="142" fill="#181b22" />
          {/* Front door + dim porch bulb */}
          <rect x="610" y="336" width="60" height="114" fill="#252932" stroke="#707887" strokeWidth="2.5" />
          <circle cx="640" cy="322" r="6" fill="#f5c56c" />
          {/* Porch columns */}
          <rect x="540" y="310" width="12" height="142" fill="#636b7a" />
          <rect x="728" y="310" width="12" height="142" fill="#636b7a" />
          {/* Porch railings & steps */}
          <rect x="540" y="405" width="58" height="8" fill="#525966" />
          <rect x="682" y="405" width="58" height="8" fill="#525966" />
          <rect x="588" y="446" width="104" height="10" fill="#5b6270" />
          <rect x="578" y="456" width="124" height="11" fill="#464c58" />

          {/* Yard shrubs hugging foundation */}
          <ellipse cx="378" cy="452" rx="48" ry="26" fill="#0d0f14" />
          <ellipse cx="470" cy="455" rx="44" ry="22" fill="#101319" />
          <ellipse cx="810" cy="455" rx="46" ry="24" fill="#101319" />
          <ellipse cx="905" cy="450" rx="52" ry="28" fill="#0d0f14" />
        </g>

        {/* Flanking close yard oak tree silhouette on left */}
        <path
          d="M 175 490 L 195 245 L 130 165 L 155 155 L 200 205 L 210 120 L 235 120 L 230 225 L 295 175 L 308 192 L 232 268 L 245 490 Z"
          fill="#0b0d11"
        />
      </ParallaxLayer>

      {/* FOREGROUND 1.7x (blurred): Overhanging branches & roadside stones/grass */}
      <ParallaxLayer camState={camState} factor={PARALLAX.fg} blur={5.5} zIndex={4}>
        {/* Top-left overhanging branches */}
        <path
          d="M -200 -90 Q 40 -10 245 95 L 235 112 Q 55 32 -200 -40 Z"
          fill="#050608"
        />
        <ellipse cx="135" cy="52" rx="95" ry="44" fill="#06070a" />
        <ellipse cx="240" cy="95" rx="70" ry="30" fill="#06070a" />
        {/* Top-right overhanging pine bough */}
        <path
          d="M 1480 -80 Q 1230 10 1015 108 L 1028 124 Q 1235 45 1480 -30 Z"
          fill="#050608"
        />
        <ellipse cx="1145" cy="58" rx="108" ry="48" fill="#06070a" />
        {/* Lower corner boulders & dark grass silhouettes */}
        <ellipse cx="40" cy="610" rx="170" ry="88" fill="#06070a" />
        <ellipse cx="1265" cy="625" rx="195" ry="95" fill="#06070a" />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={309} intensity={1.15} tint="silver" />
    </>
  );
};

// ============================================================================
// SCENE 4: INTERIOR DARK — Open door/drawers, tilted chair & table, scattered papers, slanted window light beam
// ============================================================================
const InteriorDarkScene = ({camState, localFrame}) => {
  const papers = React.useMemo(() => {
    const rng = createRng(404);
    const list = [];
    for (let i = 0; i < 16; i++) {
      list.push({
        x: 280 + rng() * 680,
        y: 432 + rng() * 76,
        rot: -42 + rng() * 84,
        w: 36 + rng() * 24,
        h: 24 + rng() * 14,
      });
    }
    return list;
  }, []);

  const curtainSway = Math.sin(localFrame * 0.04) * 6;

  return (
    <>
      {/* FAR 0.15x: Night exterior seen through window & dark hallway beyond open door */}
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <linearGradient id="interior-night-out" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090b10" />
            <stop offset="65%" stopColor="#1e2430" />
            <stop offset="100%" stopColor="#0e1015" />
          </linearGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#interior-night-out)" />
        {/* Pale moonlit glow outside left window */}
        <circle cx="240" cy="145" r="145" fill="rgba(220,228,240,0.22)" />
        {/* Exterior bare branches */}
        <path d="M 110 340 L 185 215 L 250 155 M 185 215 L 265 240 M 145 275 L 95 215" stroke="#0d0f14" strokeWidth="8" fill="none" />
      </ParallaxLayer>

      {/* MID 0.45x: Dark interior walls, left window, crooked frame, open doorway on right */}
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <linearGradient id="interior-wall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1c2028" />
            <stop offset="55%" stopColor="#13161c" />
            <stop offset="100%" stopColor="#0b0d11" />
          </linearGradient>
          <linearGradient id="interior-mid-beam" x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="rgba(232,238,248,0.28)" />
            <stop offset="55%" stopColor="rgba(210,218,232,0.11)" />
            <stop offset="100%" stopColor="rgba(210,218,232,0)" />
          </linearGradient>
        </defs>

        {/* Room back wall with window cutout (left) and open doorway cutout (right) */}
        <path
          fillRule="evenodd"
          d={`M ${-BLEED_X} ${-BLEED_Y} H ${STAGE_W + BLEED_X} V 450 H ${-BLEED_X} Z M 165 78 H 355 V 340 H 165 Z`}
          fill="url(#interior-wall)"
        />
        {/* Floorboards */}
        <rect x={-BLEED_X} y="446" width={SVG_W} height="414" fill="#101217" />
        {[468, 496, 530, 570, 620].map((fy) => (
          <line key={fy} x1={-BLEED_X} y1={fy} x2={STAGE_W + BLEED_X} y2={fy} stroke="rgba(200,206,218,0.08)" strokeWidth="2" />
        ))}
        {/* Baseboard */}
        <rect x={-BLEED_X} y="434" width={SVG_W} height="16" fill="#262b34" />

        {/* Left window frame & swaying curtain */}
        <rect x="155" y="68" width="210" height="282" fill="none" stroke="#363c48" strokeWidth="14" />
        <line x1="260" y1="78" x2="260" y2="340" stroke="#2c323d" strokeWidth="8" />
        <line x1="165" y1="208" x2="355" y2="208" stroke="#2c323d" strokeWidth="8" />
        <path
          d={`M 155 68 L 210 68 C ${204 + curtainSway} 175 ${196 + curtainSway * 1.4} 280 ${212 + curtainSway} 375 L 145 375 Z`}
          fill="#222630"
          stroke="rgba(210,216,228,0.22)"
          strokeWidth="2"
        />

        {/* Crooked hanging wall frame */}
        <g transform="translate(650, 178) rotate(11)">
          <rect x="-56" y="-42" width="112" height="84" fill="#171a20" stroke="#5c6372" strokeWidth="6" />
          <rect x="-42" y="-28" width="84" height="56" fill="#282d37" />
        </g>

        {/* Open interior door on the right */}
        <g transform="translate(955, 118)">
          {/* Dark doorway opening */}
          <rect x="0" y="0" width="165" height="328" fill="#050608" stroke="#454c5a" strokeWidth="8" />
          {/* Door swung open inward */}
          <polygon points="165,0 258,28 258,368 165,328" fill="#232731" stroke="#6f7786" strokeWidth="3" />
          <polygon points="180,32 242,50 242,165 180,145" fill="#1a1d25" stroke="#4c5362" strokeWidth="2" />
          <polygon points="180,175 242,195 242,315 180,290" fill="#1a1d25" stroke="#4c5362" strokeWidth="2" />
          <circle cx="182" cy="184" r="6" fill="#d8a24c" />
        </g>

        {/* Window-anchored slanted light shaft */}
        <polygon points="165,78 355,78 900,590 460,590" fill="url(#interior-mid-beam)" />
      </ParallaxLayer>

      {/* MAIN 1.0x: Ransacked dresser with pulled-out drawers, tilted table & overturned chair, scattered papers, diagonal moonlight shaft */}
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id="interior-beam" x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="rgba(232,238,248,0.34)" />
            <stop offset="52%" stopColor="rgba(210,218,232,0.14)" />
            <stop offset="100%" stopColor="rgba(210,218,232,0)" />
          </linearGradient>
          <radialGradient id="interior-lamp-spill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(232,166,68,0.48)" />
            <stop offset="55%" stopColor="rgba(218,144,48,0.14)" />
            <stop offset="100%" stopColor="rgba(218,144,48,0)" />
          </radialGradient>
        </defs>

        {/* CHEST OF DRAWERS (left-center) with drawers pulled wide open */}
        <g transform="translate(365, 248)">
          {/* Dresser carcass */}
          <rect x="0" y="0" width="218" height="206" fill="#1d2129" stroke="#6d7584" strokeWidth="2.5" />
          <rect x="-10" y="-12" width="238" height="16" rx="2" fill="#323844" stroke="#8991a0" strokeWidth="2" />
          {/* Top drawer pulled halfway open */}
          <g transform="translate(18, 22)">
            <rect x="0" y="0" width="186" height="44" fill="#2d333f" stroke="#9098a8" strokeWidth="2" />
            <rect x="14" y="6" width="158" height="16" fill="#12141a" />
            <circle cx="93" cy="30" r="5" fill="#d9c9a8" />
          </g>
          {/* Middle drawer pulled wide open & tilted */}
          <g transform="translate(42, 76) rotate(5)">
            <rect x="0" y="0" width="194" height="50" fill="#343b48" stroke="#a6aebc" strokeWidth="2.2" />
            <polygon points="10,4 184,4 166,22 24,22" fill="#13161d" />
            {/* Spilled fabric/papers hanging over edge */}
            <path d="M 38 14 C 30 34 45 58 26 76 L 62 72 C 74 52 62 32 72 14 Z" fill="#c7c2b6" opacity="0.82" />
            <circle cx="98" cy="34" r="5.5" fill="#d9c9a8" />
          </g>
          {/* Bottom drawer pulled far out to the left */}
          <g transform="translate(-26, 138) rotate(-3)">
            <rect x="0" y="0" width="190" height="48" fill="#282e39" stroke="#8b93a2" strokeWidth="2" />
            <circle cx="95" cy="26" r="5" fill="#d9c9a8" />
          </g>
        </g>

        {/* TILTED SIDE TABLE & FALLEN LAMP (center-right) */}
        <g transform="translate(755, 360) rotate(24)">
          <rect x="-64" y="-56" width="128" height="16" rx="2" fill="#343a46" stroke="#98a0af" strokeWidth="2" />
          <rect x="-54" y="-40" width="12" height="118" fill="#242933" stroke="#6c7484" strokeWidth="1.5" />
          <rect x="42" y="-40" width="12" height="118" fill="#242933" stroke="#6c7484" strokeWidth="1.5" />
          <rect x="-46" y="18" width="92" height="10" fill="#20242e" />
        </g>

        {/* Fallen floor lamp casting muted amber pool */}
        <ellipse cx="890" cy="462" rx="125" ry="42" fill="url(#interior-lamp-spill)" />
        <g transform="translate(842, 444) rotate(72)">
          <path d="M -22 -46 L 22 -46 L 34 4 L -34 4 Z" fill="#cfa25b" stroke="#f5d592" strokeWidth="2" />
          <rect x="-5" y="4" width="10" height="58" fill="#525866" />
          <ellipse cx="0" cy="64" rx="24" ry="8" fill="#363c48" />
        </g>

        {/* OVERTURNED WOODEN CHAIR (center foreground, bold readable silhouette) */}
        <g transform="translate(618, 412) rotate(-56)">
          {/* Chair back posts & slats */}
          <rect x="-46" y="-118" width="12" height="122" fill="#2d333f" stroke="#9aa2b2" strokeWidth="2" />
          <rect x="34" y="-118" width="12" height="122" fill="#2d333f" stroke="#9aa2b2" strokeWidth="2" />
          <rect x="-38" y="-108" width="76" height="16" fill="#3b4250" stroke="#a6aebd" strokeWidth="1.8" />
          <rect x="-38" y="-76" width="76" height="12" fill="#313744" stroke="#8f97a6" strokeWidth="1.5" />
          <rect x="-38" y="-46" width="76" height="12" fill="#313744" stroke="#8f97a6" strokeWidth="1.5" />
          {/* Seat */}
          <rect x="-52" y="-4" width="104" height="18" rx="3" fill="#414858" stroke="#b6becb" strokeWidth="2.2" />
          {/* Chair legs */}
          <rect x="-46" y="14" width="11" height="92" fill="#252a34" stroke="#848c9c" strokeWidth="1.8" />
          <rect x="35" y="14" width="11" height="92" fill="#252a34" stroke="#848c9c" strokeWidth="1.8" />
          <rect x="-36" y="64" width="72" height="8" fill="#2f3542" />
        </g>

        {/* SCATTERED PAPERS ON THE FLOOR */}
        {papers.map((p, idx) => (
          <g key={idx} transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})`}>
            <rect
              x={-p.w / 2}
              y={-p.h / 2}
              width={p.w}
              height={p.h}
              rx="1.5"
              fill={idx % 3 === 0 ? '#e6dfd0' : '#c6c0b2'}
              stroke="#5c5952"
              strokeWidth="1"
            />
            <line x1={-p.w / 2 + 5} y1={-3} x2={p.w / 2 - 6} y2={-3} stroke="rgba(40,42,48,0.42)" strokeWidth="1.5" />
            <line x1={-p.w / 2 + 5} y1={4} x2={p.w / 2 - 11} y2={4} stroke="rgba(40,42,48,0.34)" strokeWidth="1.5" />
          </g>
        ))}

        {/* DRAMATIC SLANTED BEAM OF LIGHT ACROSS FURNITURE & FLOOR */}
        <polygon points="210,120 400,120 920,600 490,600" fill="url(#interior-beam)" opacity="0.65" />
      </ParallaxLayer>

      {/* FOREGROUND 1.7x (blurred): Corner doorframe jamb on left & billowing curtain edge on right */}
      <ParallaxLayer camState={camState} factor={PARALLAX.fg} blur={6} zIndex={4}>
        {/* Left foreground doorframe */}
        <rect x="-200" y="-140" width="320" height="1000" fill="#06070a" />
        <rect x="112" y="-140" width="14" height="1000" fill="#181b22" />
        {/* Right blurred corner drapery / cabinet edge */}
        <path d="M 1180 -140 L 1480 -140 L 1480 860 L 1145 860 C 1185 520 1195 220 1180 -140 Z" fill="#06070a" />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={409} intensity={1.05} tint="silver" />
    </>
  );
};

// ============================================================================
// SCENE 5: DOORSTEP — Large front door + glowing amber porch lamp, generic neighbor silhouette from behind on steps, blurred bushes
// ============================================================================
const DoorstepScene = ({camState, localFrame}) => {
  const lanternPulse = 0.92 + 0.08 * Math.sin(localFrame * 0.11);
  const breathe = Math.sin(localFrame * 0.06) * 2;

  return (
    <>
      {/* FAR 0.15x: Dark early morning sky & distant neighborhood trees */}
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <linearGradient id="doorstep-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#07080c" />
            <stop offset="55%" stopColor="#1b202a" />
            <stop offset="100%" stopColor="#282f3c" />
          </linearGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#doorstep-sky)" />
        {/* Faint pre-dawn cloud streak */}
        <ellipse cx="220" cy="120" rx="280" ry="38" fill="rgba(215,222,235,0.08)" />
        <ellipse cx="1060" cy="145" rx="260" ry="32" fill="rgba(215,222,235,0.07)" />
        {/* Distant tree silhouettes beyond porch */}
        <path
          d="M -200 440 L -110 290 L -40 355 L 40 245 L 125 360 L 210 295 L 265 440 Z M 1020 440 L 1090 280 L 1165 345 L 1255 245 L 1350 350 L 1480 285 L 1480 460 L 1020 460 Z"
          fill="#0e1117"
        />
      </ParallaxLayer>

      {/* MID 0.45x: Clapboard house facade, porch eaves, columns & side window */}
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        {/* House clapboard wall */}
        <rect x="210" y="-120" width="860" height="680" fill="#1c2028" stroke="#424957" strokeWidth="3" />
        {Array.from({length: 22}, (_, i) => -90 + i * 28).map((y) => (
          <line key={y} x1="210" y1={y} x2="1070" y2={y} stroke="rgba(220,226,236,0.07)" strokeWidth="2" />
        ))}
        {/* Porch eaves overhang at top */}
        <polygon points="150,24 1130,24 1085,78 195,78" fill="#0d0f14" stroke="#606878" strokeWidth="2.5" />
        {/* Side porch columns */}
        <rect x="235" y="78" width="28" height="450" fill="#2c313c" stroke="#626a7a" strokeWidth="2" />
        <rect x="1017" y="78" width="28" height="450" fill="#2c313c" stroke="#626a7a" strokeWidth="2" />
        {/* Side porch window reflecting cool dawn */}
        <rect x="308" y="148" width="128" height="172" fill="#141820" stroke="#5c6474" strokeWidth="6" />
        <line x1="372" y1="148" x2="372" y2="320" stroke="#434a58" strokeWidth="4" />
        <line x1="308" y1="234" x2="436" y2="234" stroke="#434a58" strokeWidth="4" />
        <polygon points="314,154 366,154 314,226" fill="rgba(218,226,240,0.09)" />
        {/* Porch deck floor */}
        <rect x="150" y="476" width="980" height="280" fill="#14171d" />
      </ParallaxLayer>

      {/* MAIN 1.0x: Large imposing front door + glowing amber porch lantern + generic neighbor silhouette from behind on steps */}
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <radialGradient id="doorstep-lantern-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(255,222,145,${(0.95 * lanternPulse).toFixed(3)})`} />
            <stop offset="22%" stopColor={`rgba(235,162,62,${(0.55 * lanternPulse).toFixed(3)})`} />
            <stop offset="58%" stopColor={`rgba(212,130,38,${(0.18 * lanternPulse).toFixed(3)})`} />
            <stop offset="100%" stopColor="rgba(212,130,38,0)" />
          </radialGradient>
          <linearGradient id="doorstep-door-wood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#262a33" />
            <stop offset="65%" stopColor="#353b47" />
            <stop offset="100%" stopColor="#4c473e" />
          </linearGradient>
        </defs>

        {/* LARGE FRONT DOOR (centered slightly right around x=678) */}
        <g transform="translate(556, 98)">
          {/* Outer door casing */}
          <rect x="-14" y="-14" width="272" height="394" fill="#3a404d" stroke="#7c8494" strokeWidth="3" />
          {/* Dark interior crack showing door slightly ajar */}
          <rect x="0" y="0" width="244" height="380" fill="#06070a" />
          {/* Paneled front door leaf */}
          <polygon points="18,0 244,0 244,380 18,380" fill="url(#doorstep-door-wood)" stroke="#8e94a0" strokeWidth="2.5" />
          {/* Upper door frosted transom glass */}
          <rect x="44" y="28" width="174" height="96" fill="#232832" stroke="#7b8290" strokeWidth="3" />
          <line x1="102" y1="28" x2="102" y2="124" stroke="#5c6372" strokeWidth="2.5" />
          <line x1="160" y1="28" x2="160" y2="124" stroke="#5c6372" strokeWidth="2.5" />
          {/* Raised lower wood panels */}
          <rect x="44" y="152" width="76" height="86" fill="#272c36" stroke="#646c7a" strokeWidth="2.5" />
          <rect x="142" y="152" width="76" height="86" fill="#272c36" stroke="#646c7a" strokeWidth="2.5" />
          <rect x="44" y="260" width="76" height="92" fill="#252933" stroke="#646c7a" strokeWidth="2.5" />
          <rect x="142" y="260" width="76" height="92" fill="#252933" stroke="#646c7a" strokeWidth="2.5" />
          {/* Brass doorknob */}
          <circle cx="40" cy="212" r="9" fill="#e2ab54" stroke="#fce2a8" strokeWidth="2" />
        </g>

        {/* GLOWING AMBER PORCH WALL LANTERN (right of door) */}
        <g transform="translate(866, 174)">
          <circle cx="0" cy="18" r="240" fill="url(#doorstep-lantern-glow)" />
          {/* Wall bracket */}
          <rect x="-12" y="-22" width="24" height="34" rx="3" fill="#20242c" stroke="#757d8c" strokeWidth="2" />
          {/* Lantern cap */}
          <polygon points="-24,6 0,-18 24,6" fill="#181b22" stroke="#9ea5b2" strokeWidth="2" />
          {/* Glowing amber lantern glass */}
          <polygon points="-18,6 18,6 13,44 -13,44" fill="#f5c060" stroke="#fff0c6" strokeWidth="2" />
          <circle cx="0" cy="24" r="9" fill="#fff7dc" opacity={lanternPulse.toFixed(2)} />
          {/* Lantern bottom finial */}
          <polygon points="-14,44 14,44 0,58" fill="#1b1f27" />
        </g>

        {/* Wooden porch steps leading up to door */}
        <g>
          <rect x="425" y="472" width="465" height="22" fill="#3a404c" stroke="#7d8492" strokeWidth="2" />
          <rect x="385" y="494" width="545" height="26" fill="#2c313b" stroke="#646c7a" strokeWidth="2" />
          <rect x="345" y="520" width="625" height="32" fill="#20242c" stroke="#505664" strokeWidth="2" />
          {/* Warm amber sheen falling on steps */}
          <ellipse cx="735" cy="482" rx="190" ry="26" fill="rgba(235,168,72,0.22)" />
        </g>

        {/* GENERIC NEIGHBOR SILHOUETTE FROM BEHIND ON STEPS (facing door, amber rim light) */}
        <g transform={`translate(562, ${(375 + breathe * 0.4).toFixed(2)})`}>
          {/* Soft shadow cast toward door */}
          <ellipse cx="32" cy="128" rx="76" ry="18" fill="rgba(0,0,0,0.65)" />
          {/* Legs / boots standing on porch steps */}
          <path d="M -34 62 L -38 134 L -12 134 L -8 62 Z" fill="#0d0f14" />
          <path d="M 10 62 L 16 134 L 42 134 L 36 62 Z" fill="#0d0f14" />
          {/* Long coat / jacket torso from behind */}
          <path
            d="M -68 -52 C -62 -86 -34 -102 0 -104 C 34 -102 64 -84 72 -46 L 62 74 L -56 74 Z"
            fill="#101218"
            stroke="rgba(220,224,232,0.22)"
            strokeWidth="2"
          />
          {/* Raised right arm reaching cautiously toward the doorway */}
          <path
            d="M 54 -66 C 84 -74 106 -96 122 -112 L 134 -96 C 112 -72 86 -48 56 -38 Z"
            fill="#101218"
          />
          {/* Left arm resting at side */}
          <path
            d="M -66 -46 C -80 -12 -78 24 -64 56 L -44 50 C -54 22 -54 -6 -48 -36 Z"
            fill="#0d0f14"
          />
          {/* Head & shoulder-length hair silhouette from behind (faceless) */}
          <path
            d="M -34 -138 C -36 -172 -18 -192 2 -192 C 24 -192 40 -172 38 -138 C 37 -116 32 -104 20 -100 L -22 -100 C -32 -106 -34 -118 -34 -138 Z"
            fill="#0f1116"
          />
          {/* Warm amber rim-light tracing the right side facing the porch lantern */}
          <path
            d="M 12 -190 C 32 -186 42 -166 39 -134 C 38 -116 32 -104 24 -98 C 46 -94 64 -80 72 -52 L 63 64"
            fill="none"
            stroke="rgba(246,196,108,0.82)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 70 -62 C 94 -76 112 -96 126 -110"
            fill="none"
            stroke="rgba(246,196,108,0.75)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      </ParallaxLayer>

      {/* FOREGROUND 1.7x (blurred): Dark porch bushes framing bottom corners & top vine */}
      <ParallaxLayer camState={camState} factor={PARALLAX.fg} blur={6} zIndex={4}>
        {/* Left porch evergreen shrub */}
        <path
          d="M -200 320 C -85 335 45 365 148 445 C 215 495 245 570 285 860 L -200 860 Z"
          fill="#06080b"
        />
        <circle cx="90" cy="455" r="78" fill="#080a0e" />
        <circle cx="178" cy="525" r="68" fill="#07090d" />
        {/* Right porch bush */}
        <path
          d="M 1480 295 C 1350 320 1220 365 1125 455 C 1065 510 1035 585 995 860 L 1480 860 Z"
          fill="#06080b"
        />
        <circle cx="1185" cy="450" r="82" fill="#080a0e" />
        <circle cx="1095" cy="535" r="70" fill="#07090d" />
        {/* Upper-left overhanging porch leaf branch */}
        <path d="M -200 -80 Q 15 15 170 72 L 155 96 Q 0 42 -200 -24 Z" fill="#06070a" />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={509} intensity={1.0} tint="amber" />
    </>
  );
};

// ============================================================================
// SCENE 6: PHONE — Large "CALL LOG — SAND LAKE" archive card, clear vector rotary phone, note lines, "MAY 2015" stamp
// ============================================================================
const PhoneScene = ({camState, localFrame}) => {
  const dialSubtle = Math.sin(localFrame * 0.035) * 4;

  // 10 rotary finger holes arranged around the dial wheel
  const dialHoles = Array.from({length: 10}, (_, i) => {
    const angleDeg = -60 + i * 27;
    const rad = (angleDeg * Math.PI) / 180;
    return {
      cx: Math.cos(rad) * 46,
      cy: Math.sin(rad) * 46,
    };
  });

  return (
    <>
      {/* FAR 0.15x: Dark police archive backdrop with frosted night window & blinds */}
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <radialGradient id="phone-bg" cx="55%" cy="35%" r="72%">
            <stop offset="0%" stopColor="#262b35" />
            <stop offset="55%" stopColor="#13161c" />
            <stop offset="100%" stopColor="#060709" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#phone-bg)" />
        {/* Distant archive blinds glow */}
        {[40, 92, 144, 196, 248, 300, 352].map((y) => (
          <rect key={y} x="720" y={y} width="540" height="22" fill="rgba(220,226,238,0.045)" />
        ))}
      </ParallaxLayer>

      {/* MID 0.45x: Dark wooden precinct desk, stacked file binders, muted amber lamp glow */}
      <ParallaxLayer camState={camState} factor={PARALLAX.mid} zIndex={2}>
        <defs>
          <radialGradient id="phone-lamp-glow" cx="72%" cy="22%" r="60%">
            <stop offset="0%" stopColor="rgba(232,168,74,0.28)" />
            <stop offset="52%" stopColor="rgba(215,160,84,0.08)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        {/* Desk plane */}
        <polygon points="-200,115 1480,115 1480,860 -200,860" fill="#15181e" stroke="#2d323e" strokeWidth="4" />
        {/* Subtle wood desk grain lines */}
        {[185, 265, 355, 445, 535].map((y) => (
          <line key={y} x1={-BLEED_X} y1={y} x2={STAGE_W + BLEED_X} y2={y} stroke="rgba(255,255,255,0.03)" strokeWidth="2" />
        ))}
        {/* Faint stacked manila folders at far left */}
        <g transform="translate(80, 175) rotate(-6)" opacity="0.52">
          <rect x="0" y="0" width="240" height="310" rx="4" fill="#272b34" stroke="#4c5362" strokeWidth="2" />
          <rect x="18" y="-18" width="90" height="22" rx="3" fill="#272b34" stroke="#4c5362" strokeWidth="2" />
        </g>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#phone-lamp-glow)" />
      </ParallaxLayer>

      {/* MAIN 1.0x: Large CALL LOG — SAND LAKE archive card + crisp vector rotary phone + MAY 2015 stamp */}
      <ParallaxLayer camState={camState} factor={PARALLAX.main} zIndex={3}>
        <defs>
          <linearGradient id="phone-paper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f4ecd8" />
            <stop offset="60%" stopColor="#e5dbc3" />
            <stop offset="100%" stopColor="#cbc0a4" />
          </linearGradient>
          <linearGradient id="phone-body-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#434955" />
            <stop offset="45%" stopColor="#1e222a" />
            <stop offset="100%" stopColor="#0d0f14" />
          </linearGradient>
          <linearGradient id="phone-chrome" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ece7da" />
            <stop offset="50%" stopColor="#9aa2b0" />
            <stop offset="100%" stopColor="#4d5360" />
          </linearGradient>
          <filter id="phone-shadow" x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="10" dy="16" stdDeviation="12" floodColor="#000000" floodOpacity="0.72" />
          </filter>
        </defs>

        {/* ARCHIVE CARD: CALL LOG — SAND LAKE */}
        <g transform="translate(505, 294) rotate(-2.2)" filter="url(#phone-shadow)">
          {/* Second page underneath */}
          <rect x="-265" y="-176" width="532" height="362" rx="4" fill="#c7bca4" transform="rotate(2.4)" opacity="0.72" />
          {/* Primary call log sheet */}
          <rect x="-270" y="-182" width="540" height="368" rx="4" fill="url(#phone-paper)" stroke="#fff7e6" strokeWidth="2" />
          {/* Header double underline */}
          <line x1="-238" y1="-116" x2="238" y2="-116" stroke="#2c2922" strokeWidth="3" />
          <line x1="-238" y1="-109" x2="238" y2="-109" stroke="#2c2922" strokeWidth="1.2" />

          {/* Exact header text from spec */}
          <text
            x="0"
            y="-134"
            textAnchor="middle"
            fill="#1c1914"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="700"
            fontSize="24"
            letterSpacing="3.4"
          >
            CALL LOG — SAND LAKE
          </text>

          {/* Vertical margin column rule */}
          <line x1="-132" y1="-109" x2="-132" y2="148" stroke="rgba(68,62,52,0.34)" strokeWidth="1.5" />

          {/* Clean horizontal note lines + abstract ink strokes (no fabricated text) */}
          {[-72, -34, 4, 42, 80, 118].map((ly, idx) => (
            <g key={ly}>
              <line x1="-238" y1={ly} x2="238" y2={ly} stroke="rgba(55,50,42,0.32)" strokeWidth="1.4" />
              {/* Left time-column dash mark */}
              <rect x="-226" y={ly - 13} width={54 + (idx % 3) * 14} height="5" rx="2.5" fill="rgba(42,38,32,0.52)" />
              {/* Main note line strokes */}
              <rect x="-116" y={ly - 14} width={165 + ((idx * 37) % 110)} height="5.5" rx="2.5" fill="rgba(36,33,28,0.62)" />
              {idx % 2 === 0 && (
                <rect x="-116" y={ly - 6} width={100 + ((idx * 29) % 85)} height="3.5" rx="2" fill="rgba(36,33,28,0.36)" />
              )}
            </g>
          ))}

          {/* Rubber stamp: MAY 2015 */}
          <g transform="translate(-138, 116) rotate(-11)">
            <rect
              x="-86"
              y="-26"
              width="172"
              height="52"
              rx="4"
              fill="rgba(166, 98, 34, 0.08)"
              stroke="#8c4f1d"
              strokeWidth="3.5"
            />
            <rect x="-80" y="-20" width="160" height="40" rx="2" fill="none" stroke="#8c4f1d" strokeWidth="1.2" opacity="0.7" />
            <text
              x="0"
              y="8"
              textAnchor="middle"
              fill="#8c4f1d"
              fontFamily="Georgia, serif"
              fontWeight="700"
              fontSize="23"
              letterSpacing="3.5"
            >
              MAY 2015
            </text>
          </g>
        </g>

        {/* LARGE CLEAR VECTOR ROTARY TELEPHONE (right foreground on desk) */}
        <g transform="translate(868, 326)" filter="url(#phone-shadow)">
          {/* Coiled phone cord looping cleanly off to the right */}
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

          {/* Sloped trapezoidal phone base body */}
          <path
            d="M -134 92 L -108 -56 C -104 -78 -86 -92 -62 -92 L 62 -92 C 86 -92 104 -78 108 -56 L 134 92 C 138 112 122 126 102 126 L -102 126 C -122 126 -138 112 -134 92 Z"
            fill="url(#phone-body-grad)"
            stroke="#9da5b4"
            strokeWidth="3"
          />
          {/* Base rim highlight */}
          <path d="M -112 108 L 112 108" stroke="rgba(230,234,242,0.28)" strokeWidth="3" strokeLinecap="round" />

          {/* Cradle prongs */}
          <rect x="-76" y="-114" width="22" height="34" rx="4" fill="#2a2f39" stroke="#a6aebc" strokeWidth="2" />
          <rect x="54" y="-114" width="22" height="34" rx="4" fill="#2a2f39" stroke="#a6aebc" strokeWidth="2" />

          {/* Classic heavy curved handset resting in cradle */}
          <g transform="translate(0, -112)">
            {/* Handset bridge */}
            <path
              d="M -144 26 C -132 -24 -64 -44 0 -44 C 64 -44 132 -24 144 26 L 106 34 C 94 2 52 -10 0 -10 C -52 -10 -94 2 -106 34 Z"
              fill="url(#phone-body-grad)"
              stroke="#bcc3d0"
              strokeWidth="2.8"
            />
            {/* Left earpiece cup */}
            <ellipse cx="-126" cy="24" rx="34" ry="26" fill="#242933" stroke="#b5bcc9" strokeWidth="2.5" />
            <ellipse cx="-126" cy="28" rx="22" ry="14" fill="#12151b" />
            {/* Right mouthpiece cup */}
            <ellipse cx="126" cy="24" rx="34" ry="26" fill="#242933" stroke="#b5bcc9" strokeWidth="2.5" />
            <ellipse cx="126" cy="28" rx="22" ry="14" fill="#12151b" />
            {/* Specular highlight along top of handset */}
            <path d="M -92 -18 C -46 -34 46 -34 92 -18" fill="none" stroke="rgba(245,240,228,0.58)" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* ROTARY DIAL WHEEL (clear, iconic, crisp chrome & cream center) */}
          <g transform={`translate(0, 18) rotate(${dialSubtle.toFixed(2)})`}>
            {/* Outer chrome bezel */}
            <circle cx="0" cy="0" r="74" fill="#181c23" stroke="url(#phone-chrome)" strokeWidth="6" />
            {/* Cream backing ring behind finger holes */}
            <circle cx="0" cy="0" r="64" fill="#e8e0cc" />
            {/* Clear/metallic finger wheel overlay */}
            <circle cx="0" cy="0" r="62" fill="rgba(34,38,48,0.82)" stroke="#c8cdd8" strokeWidth="2.2" />
            {/* 10 crisp circular finger holes */}
            {dialHoles.map((h, i) => (
              <circle
                key={i}
                cx={h.cx.toFixed(1)}
                cy={h.cy.toFixed(1)}
                r="9.2"
                fill="#f0e8d4"
                stroke="#2c313c"
                strokeWidth="2"
              />
            ))}
            {/* Center metallic hub */}
            <circle cx="0" cy="0" r="26" fill="#ebe3cf" stroke="#858d9c" strokeWidth="3" />
            <circle cx="0" cy="0" r="19" fill="none" stroke="#484e5c" strokeWidth="1.5" />
          </g>
          {/* Chrome finger stop tab (stationary relative to base) */}
          <path d="M 42 54 L 74 72 L 66 82 L 36 62 Z" fill="url(#phone-chrome)" stroke="#232730" strokeWidth="1.8" />
        </g>
      </ParallaxLayer>

      {/* FOREGROUND 1.7x (blurred): Lamp edge upper-right, dossier tab left, coiled cord corner */}
      <ParallaxLayer camState={camState} factor={PARALLAX.fg} blur={6} zIndex={4}>
        {/* Left blurred folder / desk blotter edge */}
        <path d="M -200 395 L 145 455 L 95 860 L -200 860 Z" fill="#07080b" />
        {/* Upper-right blurred banker's lamp rim */}
        <path d="M 1055 -140 L 1480 -140 L 1480 90 C 1320 115 1170 85 1055 -140 Z" fill="#07080b" />
        {/* Bottom-right dark edge */}
        <ellipse cx="1290" cy="645" rx="180" ry="88" fill="#07080b" />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={609} intensity={0.9} tint="amber" />
    </>
  );
};

// ============================================================================
// TITLE CARD — Gap frames 396..470 ("CHAPTER ONE / THE SHOTS IN SAND LAKE / 2015")
// ============================================================================
const TitleCard = () => {
  const localFrame = useCurrentFrame();
  const progress = localFrame / Math.max(1, TITLE_DURATION - 1);
  const fadeIn = interpolate(localFrame, [0, FADE_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(localFrame, [TITLE_DURATION - FADE_FRAMES, TITLE_DURATION - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(fadeIn, fadeOut);
  const camState = {
    dx: interpolate(progress, [0, 1], [-12, 12]),
    dy: interpolate(progress, [0, 1], [6, -6]),
    zoom: interpolate(progress, [0, 1], [0.0, 0.06]),
  };
  const ruleWidth = interpolate(localFrame, [6, 30], [0, 260], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: '#050608', opacity}}>
      {/* Subtle monochrome atmospheric backdrop */}
      <ParallaxLayer camState={camState} factor={PARALLAX.far} zIndex={1}>
        <defs>
          <radialGradient id="title-bg" cx="50%" cy="46%" r="60%">
            <stop offset="0%" stopColor="#1b1f27" />
            <stop offset="62%" stopColor="#0c0e12" />
            <stop offset="100%" stopColor="#040507" />
          </radialGradient>
        </defs>
        <rect x={-BLEED_X} y={-BLEED_Y} width={SVG_W} height={SVG_H} fill="url(#title-bg)" />
      </ParallaxLayer>

      <AtmosphereLayer camState={camState} localFrame={localFrame} seed={777} intensity={0.85} tint="silver" />

      {/* Crisp centered serif typography */}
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
          CHAPTER ONE
        </div>

        <div
          style={{
            width: ruleWidth,
            height: 1.5,
            background: 'linear-gradient(90deg, rgba(232,223,201,0), rgba(232,223,201,0.75), rgba(232,223,201,0))',
            marginBottom: 26,
          }}
        />

        <div
          style={{
            color: '#f2ead8',
            fontSize: 58,
            fontWeight: 700,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            textAlign: 'center',
            padding: '0 48px',
            textShadow: '0 6px 28px rgba(0,0,0,0.95)',
          }}
        >
          {DATA.title}
        </div>

        <div
          style={{
            width: ruleWidth * 0.6,
            height: 1.5,
            background: 'linear-gradient(90deg, rgba(216,166,86,0), rgba(216,166,86,0.75), rgba(216,166,86,0))',
            marginTop: 26,
            marginBottom: 20,
          }}
        />

        <div
          style={{
            color: '#cbc2ae',
            fontSize: 22,
            letterSpacing: '0.38em',
            textShadow: '0 2px 14px rgba(0,0,0,0.9)',
          }}
        >
          2015
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE WRAPPER — Timing, Camera, 4+1 Parallax Layers, Label, Word-by-Word Caption
// ============================================================================
const SceneBeat = ({scene, sceneIndex}) => {
  const localFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const effectiveFps = fps || DATA.fps || 30;
  const globalFrame = scene.start + localFrame;
  const globalSec = globalFrame / effectiveFps;

  const progress = localFrame / Math.max(1, scene.frames - 1);
  const camState = getCameraState(scene.cam, sceneIndex, progress);

  // Fade max 12 frames (10 frames), strictly inside scene.frames without shifting timing
  const fadeIn = interpolate(localFrame, [0, FADE_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(localFrame, [scene.frames - FADE_FRAMES, scene.frames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(fadeIn, fadeOut);

  const audioBaseSec = scene.audioOffsetMs / 1000;

  let visual = null;
  switch (scene.kind) {
    case 'parrot':
      visual = <ParrotScene camState={camState} localFrame={localFrame} />;
      break;
    case 'portrait':
      visual = <PortraitScene camState={camState} localFrame={localFrame} />;
      break;
    case 'house':
      visual = <HouseScene camState={camState} localFrame={localFrame} />;
      break;
    case 'interiorDark':
      visual = <InteriorDarkScene camState={camState} localFrame={localFrame} />;
      break;
    case 'doorstep':
      visual = <DoorstepScene camState={camState} localFrame={localFrame} />;
      break;
    case 'phone':
      visual = <PhoneScene camState={camState} localFrame={localFrame} />;
      break;
    default:
      visual = null;
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#050608', overflow: 'hidden', opacity}}>
      {visual}

      {/* Top readability scrim + uppercase letter-spaced scene label */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 92,
          zIndex: 8,
          background: 'linear-gradient(180deg, rgba(4,5,7,0.82) 0%, rgba(4,5,7,0.34) 60%, rgba(4,5,7,0) 100%)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 22,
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
            textShadow: '0 2px 10px rgba(0,0,0,0.98), 0 0 18px rgba(0,0,0,0.9)',
          }}
        >
          {scene.label}
        </div>
      </div>

      {/* Bottom dark caption box (~980px wide, serif ~30px), all words visible from scene start */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 22,
          zIndex: 9,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: 980,
            padding: '15px 28px 17px 28px',
            borderRadius: 6,
            background: 'rgba(6, 7, 10, 0.84)',
            border: '1px solid rgba(235, 226, 207, 0.14)',
            boxShadow: '0 10px 34px rgba(0, 0, 0, 0.78)',
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: 29,
            lineHeight: 1.34,
            textAlign: 'center',
            letterSpacing: '0.01em',
          }}
        >
          {scene.words.map((word, idx) => {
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

// Subtle deterministic film grain + vignette overlay
const FilmOverlay = () => {
  const frame = useCurrentFrame();
  // Deterministic frame-indexed micro-shift for subtle organic film grain
  const shiftX = ((frame * 37) % 140) - 70;
  const shiftY = ((frame * 53) % 140) - 70;

  return (
    <AbsoluteFill style={{zIndex: 20, pointerEvents: 'none'}}>
      {/* Monochrome film vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.46) 84%, rgba(0,0,0,0.82) 100%)',
        }}
      />
      {/* Very fine deterministic SVG grain */}
      <svg
        width={STAGE_W}
        height={STAGE_H}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.045,
          mixBlendMode: 'overlay',
        }}
      >
        <defs>
          <filter id="darkcase-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="2"
              seed={(frame % 24) + 1}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect
          x={-80 + shiftX * 0.25}
          y={-80 + shiftY * 0.25}
          width={STAGE_W + 160}
          height={STAGE_H + 160}
          filter="url(#darkcase-grain)"
        />
      </svg>
    </AbsoluteFill>
  );
};

export const DarkCase25D = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#050608', overflow: 'hidden'}}>
      {/* Global narration track */}
      <Audio src={staticFile('narration.mp3')} />

      {/* 6 Documentary scenes at exact start/frames from DATA.scenes */}
      {DATA.scenes.map((scene, idx) => (
        <Sequence key={`${scene.kind}-${scene.start}`} from={scene.start} durationInFrames={scene.frames}>
          <SceneBeat scene={scene} sceneIndex={idx} />
        </Sequence>
      ))}

      {/* Title card in exact gap frames 396..470 */}
      <Sequence from={TITLE_START} durationInFrames={TITLE_DURATION}>
        <TitleCard />
      </Sequence>

      <FilmOverlay />
    </AbsoluteFill>
  );
};
