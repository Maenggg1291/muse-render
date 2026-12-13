import React from 'react';
import {Img, staticFile, interpolate} from 'remotion';
import {getParallaxTransform} from './sceneConfig';

/**
 * Oversized bleed dimensions so even 1.9x parallax + camera pan/rotation
 * NEVER exposes a border or black gap.
 * Viewport (720x1280) sits at x: [260..980], y: [180..1460] inside 1240x1640.
 */
export const CANVAS_W = 1240;
export const CANVAS_H = 1640;
export const VIEW_OFFSET_X = 260;
export const VIEW_OFFSET_Y = 180;

export const ParallaxPlane = ({
  cam,
  depth,
  extraX = 0,
  extraY = 0,
  blur = 0,
  opacity = 1,
  zIndex = 1,
  mixBlendMode,
  children,
}) => {
  const transform = getParallaxTransform(cam, depth, extraX, extraY);
  return (
    <div
      style={{
        position: 'absolute',
        left: -VIEW_OFFSET_X,
        top: -VIEW_OFFSET_Y,
        width: CANVAS_W,
        height: CANVAS_H,
        transformOrigin: '620px 820px',
        transform,
        filter: blur > 0 ? `blur(${blur}px)` : undefined,
        opacity,
        zIndex,
        mixBlendMode,
        willChange: 'transform',
        pointerEvents: 'none',
      }}
    >
      {children}
    </div>
  );
};

// Deterministic stars for the far Scottish night sky
const STARS = [
  [310, 240, 1.4, 0.55],
  [375, 290, 1.1, 0.45],
  [445, 225, 1.6, 0.65],
  [512, 265, 1.0, 0.4],
  [605, 218, 1.5, 0.6],
  [688, 250, 1.2, 0.5],
  [760, 210, 1.7, 0.7],
  [840, 270, 1.1, 0.42],
  [915, 232, 1.4, 0.55],
  [410, 355, 1.1, 0.38],
  [540, 330, 1.3, 0.48],
  [725, 340, 1.2, 0.44],
  [875, 345, 1.5, 0.52],
  [345, 405, 1.0, 0.32],
  [648, 395, 1.2, 0.35],
];

/**
 * LAYER 1 — FAR SKY (depth ~0.15x)
 * Night sky gradient, subtle painterly cloud texture from lighthouse-sim.jpg
 * (cropped purely to upper-left storm clouds), moon + halo, drifting clouds.
 */
export const FarSkyLayer = ({
  cam,
  frame,
  moonX = 480,
  moonY = 395,
  moonOpacity = 0.92,
  stormIntensity = 0.4,
  lightningFlash = 0,
  skyTop = '#050b16',
  skyMid = '#0e1d33',
  skyHorizon = '#1c3148',
}) => {
  const cloudDrift1 = ((frame * 0.42) % 480) - 240;
  const cloudDrift2 = ((frame * 0.24) % 520) - 260;

  return (
    <ParallaxPlane cam={cam} depth={0.15} zIndex={1}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(180deg, ${skyTop} 0%, ${skyMid} 42%, ${skyHorizon} 66%, #0c1826 100%)`,
        }}
      />

      {/* Painterly storm-cloud oil texture from public/lighthouse-sim.jpg (left cloud region only) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: CANVAS_W,
          height: 1020,
          overflow: 'hidden',
          opacity: 0.22 + stormIntensity * 0.14,
          mixBlendMode: 'screen',
        }}
      >
        <Img
          src={staticFile('lighthouse-sim.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '12% 14%',
            transform: 'scale(1.85)',
            filter: 'blur(6px) brightness(0.62) contrast(1.25) saturate(0.55)',
          }}
        />
      </div>

      {/* Subtle distant sheet-lightning glow behind storm clouds (Beat 5) */}
      {lightningFlash > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse 68% 45% at 55% 32%, rgba(186, 220, 255, ${(lightningFlash * 0.34).toFixed(3)}) 0%, rgba(72, 118, 168, ${(lightningFlash * 0.12).toFixed(3)}) 48%, rgba(5, 11, 22, 0) 80%)`,
          }}
        />
      )}

      <svg
        width={CANVAS_W}
        height={CANVAS_H}
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <radialGradient id="moonHaloGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e2edf8" stopOpacity="0.95" />
            <stop offset="18%" stopColor="#bdd4ec" stopOpacity="0.45" />
            <stop offset="48%" stopColor="#6a8db3" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0d1b2d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="moonDiscGrad" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#f5f9ff" />
            <stop offset="70%" stopColor="#d4e3f3" />
            <stop offset="100%" stopColor="#9db7d1" />
          </radialGradient>
          <linearGradient id="cloudDark1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1f344d" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#101d2e" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#08101c" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="cloudDark2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2c4460" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#0c1726" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Faint stars */}
        {STARS.map(([sx, sy, sr, so], i) => {
          const twinkle = 0.72 + 0.28 * Math.sin(frame * 0.06 + i * 1.9);
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={sr}
              fill="#d8e7f8"
              opacity={so * twinkle * (1 - stormIntensity * 0.55)}
            />
          );
        })}

        {/* Moon + atmospheric halo */}
        <g opacity={moonOpacity}>
          <circle cx={moonX} cy={moonY} r={220} fill="url(#moonHaloGrad)" />
          <circle cx={moonX} cy={moonY} r={42} fill="url(#moonDiscGrad)" />
          {/* Subtle lunar maria */}
          <circle cx={moonX - 11} cy={moonY - 6} r={11} fill="#8ea7c2" opacity="0.26" />
          <circle cx={moonX + 10} cy={moonY + 8} r={14} fill="#8ea7c2" opacity="0.22" />
          <circle cx={moonX + 4} cy={moonY - 14} r={7} fill="#8ea7c2" opacity="0.2" />
        </g>

        {/* High drifting cloud bank */}
        <g transform={`translate(${cloudDrift2.toFixed(1)}, 0)`} opacity={0.78 + stormIntensity * 0.2}>
          <path
            d="M -120 340 Q 40 265 210 305 Q 370 250 530 295 Q 690 245 860 300 Q 1040 260 1240 310 Q 1400 280 1560 330 L 1560 520 L -120 520 Z"
            fill="url(#cloudDark2)"
          />
          <path
            d="M -80 435 Q 110 375 290 412 Q 490 360 675 410 Q 860 355 1075 405 Q 1270 370 1480 420 L 1480 610 L -80 610 Z"
            fill="url(#cloudDark1)"
            opacity="0.72"
          />
        </g>

        {/* Lower faster storm cloud shelf partially veiling moon */}
        <g transform={`translate(${cloudDrift1.toFixed(1)}, 0)`} opacity={0.68 + stormIntensity * 0.25}>
          <path
            d="M -240 490 Q -40 430 140 468 Q 330 412 520 462 Q 710 420 910 468 Q 1120 425 1340 470 Q 1500 445 1660 490 L 1660 710 L -240 710 Z"
            fill="url(#cloudDark1)"
          />
        </g>
      </svg>
    </ParallaxPlane>
  );
};

/**
 * LAYER 2 — MID SEA & DISTANT ISLANDS (depth ~0.45x)
 * Distant Flannan Isles crags, shimmering moonlit North Atlantic ocean swells,
 * plus optional vessels: passing 1900 steamer (Beat 3B) or relief tender Hesperus (Beat 4A).
 */
export const MidSeaLayer = ({
  cam,
  frame,
  horizonY = 890,
  roughness = 1.0,
  moonReflectionX = 480,
  steamerProgress = null, // 0..1 when Beat 3B steamer crosses
  showHesperus = false, // true in Beat 4A
  hesperusProgress = 0,
}) => {
  const waveShiftA = Math.sin(frame * 0.045) * 32 * roughness;
  const waveShiftB = Math.cos(frame * 0.062) * 44 * roughness;
  const waveShiftC = Math.sin(frame * 0.08 + 1.4) * 52 * roughness;

  return (
    <ParallaxPlane cam={cam} depth={0.45} zIndex={2}>
      <svg
        width={CANVAS_W}
        height={CANVAS_H}
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <linearGradient id="seaBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#182d44" />
            <stop offset="16%" stopColor="#102134" />
            <stop offset="52%" stopColor="#091523" />
            <stop offset="100%" stopColor="#040a13" />
          </linearGradient>
          <linearGradient id="distantIsleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#16273c" />
            <stop offset="100%" stopColor="#0b1625" />
          </linearGradient>
          <linearGradient id="moonPathGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cfe2f5" stopOpacity="0.46" />
            <stop offset="45%" stopColor="#8db2d6" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#2a4665" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Distant Flannan Isles craggy horizon silhouettes */}
        <path
          d={`M 0 ${horizonY + 8} L 120 ${horizonY - 24} L 205 ${horizonY - 58} L 265 ${horizonY - 46} L 340 ${horizonY - 18} L 420 ${horizonY + 4} L 540 ${horizonY + 6} L 615 ${horizonY - 32} L 668 ${horizonY - 64} L 732 ${horizonY - 22} L 835 ${horizonY + 4} L 950 ${horizonY - 36} L 1055 ${horizonY - 72} L 1140 ${horizonY - 42} L 1240 ${horizonY + 6} L 1240 ${horizonY + 80} L 0 ${horizonY + 80} Z`}
          fill="url(#distantIsleGrad)"
          opacity="0.88"
        />

        {/* Subtle sea-horizon mist glow */}
        <rect
          x="0"
          y={horizonY - 12}
          width={CANVAS_W}
          height="38"
          fill="#6387ab"
          opacity="0.16"
        />

        {/* Deep ocean plane */}
        <rect
          x="0"
          y={horizonY}
          width={CANVAS_W}
          height={CANVAS_H - horizonY}
          fill="url(#seaBodyGrad)"
        />

        {/* Shimmering moonlit water column */}
        <g opacity="0.85">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
            const ry = horizonY + 14 + i * 32;
            const rw = 42 + i * 18 + Math.sin(frame * 0.09 + i * 1.3) * 14;
            const rx =
              moonReflectionX - rw / 2 + Math.cos(frame * 0.07 + i) * 10;
            return (
              <ellipse
                key={i}
                cx={rx + rw / 2}
                cy={ry}
                rx={rw / 2}
                ry={3.2 + i * 0.45}
                fill="url(#moonPathGrad)"
                opacity={0.78 - i * 0.06}
              />
            );
          })}
        </g>

        {/* Passing 1900 Steamship Archtor (Beat 3B) */}
        {steamerProgress !== null && (
          <g
            transform={`translate(${interpolate(steamerProgress, [0, 1], [310, 810]).toFixed(1)}, ${(horizonY - 8 + Math.sin(frame * 0.14) * 3.5).toFixed(1)}) rotate(${(Math.sin(frame * 0.11) * 1.4).toFixed(2)})`}
          >
            {/* Trailing funnel coal smoke */}
            <path
              d="M -6 -48 Q -42 -66 -88 -58 Q -130 -52 -175 -64"
              fill="none"
              stroke="#1f3147"
              strokeWidth="16"
              strokeLinecap="round"
              opacity="0.58"
            />
            <path
              d="M -14 -48 Q -55 -60 -110 -50"
              fill="none"
              stroke="#0c1522"
              strokeWidth="10"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Hull & superstructure */}
            <path
              d="M -78 2 L 74 2 L 88 -12 L 52 -12 L 42 -24 L -32 -24 L -48 -14 L -84 -10 Z"
              fill="#070e18"
              stroke="#2a435e"
              strokeWidth="1"
            />
            {/* Funnel */}
            <rect x="-12" y="-50" width="14" height="28" fill="#0b1420" />
            {/* Masts */}
            <line x1="-46" y1="-14" x2="-46" y2="-56" stroke="#182a3e" strokeWidth="2" />
            <line x1="46" y1="-14" x2="46" y2="-54" stroke="#182a3e" strokeWidth="2" />
            {/* Tiny warm portholes & bow lantern */}
            {[-38, -24, -10, 4, 18, 32].map((px, idx) => (
              <circle
                key={idx}
                cx={px}
                cy={-9}
                r={1.7}
                fill="#fbbf24"
                opacity={0.85}
              />
            ))}
            <circle cx="76" cy="-12" r="2.6" fill="#fde68a" opacity="0.95" />
            {/* Wake foam */}
            <path
              d="M -82 4 Q -120 7 -165 4"
              stroke="#9ec0df"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.38"
            />
          </g>
        )}

        {/* Relief Tender Hesperus anchored off Eilean Mor (Beat 4A) */}
        {showHesperus && (
          <g
            transform={`translate(${interpolate(hesperusProgress, [0, 1], [355, 445]).toFixed(1)}, ${(horizonY + 14 + Math.sin(frame * 0.12) * 4).toFixed(1)}) rotate(${(Math.sin(frame * 0.09) * 1.8).toFixed(2)})`}
          >
            {/* Smoke plume */}
            <path
              d="M 4 -62 Q -38 -82 -95 -74"
              fill="none"
              stroke="#283f58"
              strokeWidth="14"
              strokeLinecap="round"
              opacity="0.45"
            />
            {/* Tender hull */}
            <path
              d="M -92 6 L 94 6 L 112 -14 L 64 -15 L 48 -32 L -38 -32 L -56 -16 L -102 -12 Z"
              fill="#07101b"
              stroke="#33506d"
              strokeWidth="1.2"
            />
            {/* Tall steamer funnel & masts */}
            <rect x="-4" y="-64" width="16" height="34" fill="#0d1928" />
            <line x1="-54" y1="-16" x2="-54" y2="-74" stroke="#223850" strokeWidth="2.4" />
            <line x1="56" y1="-16" x2="56" y2="-70" stroke="#223850" strokeWidth="2.4" />
            {/* Warm cabin lights */}
            {[-42, -26, -10, 6, 22, 38].map((px, idx) => (
              <circle key={idx} cx={px} cy={-11} r={2} fill="#f59e0b" opacity="0.9" />
            ))}
            {/* Small approaching rowboat ahead of Hesperus */}
            <g
              transform={`translate(${interpolate(hesperusProgress, [0, 1], [115, 195]).toFixed(1)}, ${(22 + Math.cos(frame * 0.16) * 3).toFixed(1)})`}
            >
              <path d="M -22 0 L 22 0 L 16 7 L -16 7 Z" fill="#070e18" />
              <circle cx="8" cy="-4" r="3" fill="#fbbf24" opacity="0.9" />
              <circle cx="8" cy="-4" r="10" fill="#fbbf24" opacity="0.22" />
            </g>
          </g>
        )}

        {/* Animated multi-tier North Atlantic ocean swells */}
        <g transform={`translate(${waveShiftA.toFixed(1)}, 0)`}>
          <path
            d={`M -160 ${horizonY + 65} Q 20 ${horizonY + 45} 200 ${horizonY + 68} T 560 ${horizonY + 62} T 920 ${horizonY + 70} T 1400 ${horizonY + 60} L 1400 ${CANVAS_H} L -160 ${CANVAS_H} Z`}
            fill="#0d1e31"
            opacity="0.88"
          />
          <path
            d={`M -160 ${horizonY + 65} Q 20 ${horizonY + 45} 200 ${horizonY + 68} T 560 ${horizonY + 62} T 920 ${horizonY + 70} T 1400 ${horizonY + 60}`}
            fill="none"
            stroke="#597da1"
            strokeWidth="2.2"
            opacity="0.34"
          />
        </g>

        <g transform={`translate(${waveShiftB.toFixed(1)}, 0)`}>
          <path
            d={`M -180 ${horizonY + 135} Q 40 ${horizonY + 102} 250 ${horizonY + 138} T 680 ${horizonY + 126} T 1120 ${horizonY + 142} T 1460 ${horizonY + 125} L 1460 ${CANVAS_H} L -180 ${CANVAS_H} Z`}
            fill="#081422"
            opacity="0.92"
          />
          <path
            d={`M -180 ${horizonY + 135} Q 40 ${horizonY + 102} 250 ${horizonY + 138} T 680 ${horizonY + 126} T 1120 ${horizonY + 142} T 1460 ${horizonY + 125}`}
            fill="none"
            stroke="#7ca2c7"
            strokeWidth="3"
            opacity="0.28"
          />
        </g>

        <g transform={`translate(${waveShiftC.toFixed(1)}, 0)`}>
          <path
            d={`M -200 ${horizonY + 230} Q 30 ${horizonY + 188} 270 ${horizonY + 232} T 740 ${horizonY + 216} T 1220 ${horizonY + 236} T 1500 ${horizonY + 215} L 1500 ${CANVAS_H} L -200 ${CANVAS_H} Z`}
            fill="#050d17"
            opacity="0.96"
          />
        </g>
      </svg>
    </ParallaxPlane>
  );
};

/**
 * Detailed silhouetted keeper figure in 1900 oilskin coat & sou'wester hat.
 */
const KeeperSilhouette = ({
  x,
  y,
  scale = 1,
  opacity = 1,
  lanternGlow = 0,
  lean = 0,
}) => (
  <g
    transform={`translate(${x}, ${y}) scale(${scale}) rotate(${lean})`}
    opacity={opacity}
  >
    {/* Ground shadow */}
    <ellipse cx="0" cy="4" rx="18" ry="4" fill="#02050a" opacity="0.7" />
    {/* Legs / boots */}
    <path d="M -8 -22 L -11 2 L -4 2 L -2 -20 Z" fill="#060c14" />
    <path d="M 3 -22 L 5 2 L 12 2 L 9 -22 Z" fill="#060c14" />
    {/* Heavy oilskin greatcoat */}
    <path
      d="M -13 -54 Q -18 -34 -16 -14 L 16 -14 Q 18 -34 12 -54 Q 0 -58 -13 -54 Z"
      fill="#08101b"
      stroke="#2c445c"
      strokeWidth="0.9"
    />
    {/* Raised shoulder / arm */}
    <path
      d="M 10 -50 L 22 -36 L 17 -32 L 7 -44 Z"
      fill="#08101b"
    />
    {/* Head & sou'wester oilskin hat */}
    <circle cx="0" cy="-62" r="7.5" fill="#08101b" />
    <path
      d="M -13 -65 Q 0 -76 12 -65 L 15 -62 Q 0 -64 -15 -61 Z"
      fill="#0a1320"
      stroke="#36516d"
      strokeWidth="0.8"
    />
    {/* Optional handheld storm lantern */}
    {lanternGlow > 0.02 && (
      <g transform="translate(21, -28)">
        <circle cx="0" cy="0" r={36 * lanternGlow} fill="#f59e0b" opacity={0.22 * lanternGlow} />
        <circle cx="0" cy="0" r={15 * lanternGlow} fill="#fbbf24" opacity={0.45 * lanternGlow} />
        <rect x="-3" y="-5" width="6" height="9" rx="1.5" fill="#fef3c7" opacity={0.95 * lanternGlow} />
        <path d="M -3 -5 Q 0 -9 3 -5" fill="none" stroke="#1e293b" strokeWidth="1.2" />
      </g>
    )}
  </g>
);

/**
 * LAYER 3 — MAIN SUBJECT: EILEAN MOR LIGHTHOUSE + ISLAND + KEEPERS + ROTATING BEAM (depth 1.0x)
 */
export const MainLighthouseLayer = ({
  cam,
  frame,
  towerX = 670,
  towerBaseY = 935,
  towerScale = 1.0,
  beamIntensity = 0.9, // 0 = tower completely dark, 1 = full rotating Fresnel beam
  beamSpeed = 0.042,
  beamPhase = 0,
  keepersMode = 'none', // 'none' | 'vanishing' | 'trio' | 'moore'
  keepersOpacity = 1,
  activeKeeperIndex = -1, // 0, 1, 2 to glow individual keeper during Beat 2 naming
  mooreProgress = 0, // 0..1 climb animation in Beat 4A
}) => {
  // Smooth 3D-feel rotating beam sweep (rotates continuously across 360 deg:
  // sweeps left, flares toward viewer, sweeps right, dims slightly when behind tower)
  const angle = frame * beamSpeed + beamPhase;
  const sinA = Math.sin(angle); // -1 (left) .. +1 (right)
  const cosA = Math.cos(angle); // +1 (facing camera) .. -1 (behind tower)

  // Beam cone spread & length driven by 3D projection
  const beamSideX = sinA * 680;
  const beamEndY = -95 + cosA * 110;
  const frontFlare = Math.max(0, cosA); // brightens as beam sweeps past lens toward viewer
  const lanternLit = beamIntensity > 0.05;

  const lanternX = towerX;
  const lanternY = towerBaseY - 368 * towerScale;

  return (
    <ParallaxPlane cam={cam} depth={1.0} zIndex={3}>
      <svg
        width={CANVAS_W}
        height={CANVAS_H}
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <linearGradient id="towerWhiteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6c8299" />
            <stop offset="28%" stopColor="#b9c8d8" />
            <stop offset="62%" stopColor="#8fa2b7" />
            <stop offset="100%" stopColor="#26384d" />
          </linearGradient>
          <linearGradient id="cliffDarkGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#263647" />
            <stop offset="30%" stopColor="#14202d" />
            <stop offset="72%" stopColor="#0b131c" />
            <stop offset="100%" stopColor="#04080e" />
          </linearGradient>
          <linearGradient id="cliffHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f6c8a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0a121c" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beamConeGrad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.72" />
            <stop offset="25%" stopColor="#fbbf24" stopOpacity="0.42" />
            <stop offset="68%" stopColor="#d97706" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="lanternGlowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="1" />
            <stop offset="24%" stopColor="#fbbf24" stopOpacity="0.75" />
            <stop offset="58%" stopColor="#d97706" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#b45309" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* VOLUMETRIC ROTATING LIGHTHOUSE BEAM (behind cupola frame, sweeps both directions) */}
        {lanternLit && (
          <g opacity={beamIntensity}>
            {/* Primary rotating cone */}
            <polygon
              points={`${lanternX},${lanternY} ${lanternX + beamSideX},${lanternY + beamEndY - 125} ${lanternX + beamSideX},${lanternY + beamEndY + 125}`}
              fill="url(#beamConeGrad)"
              opacity={0.48 + 0.32 * (1 - Math.abs(cosA) * 0.4)}
            />
            {/* Secondary opposite lens beam (Fresnel double-sided optic) */}
            <polygon
              points={`${lanternX},${lanternY} ${lanternX - beamSideX * 0.85},${lanternY - beamEndY * 0.5 - 95} ${lanternX - beamSideX * 0.85},${lanternY - beamEndY * 0.5 + 95}`}
              fill="url(#beamConeGrad)"
              opacity={0.28 + 0.2 * Math.abs(sinA)}
            />
            {/* Volumetric bloom flare when beam faces camera */}
            <circle
              cx={lanternX}
              cy={lanternY}
              r={85 + frontFlare * 135}
              fill="url(#lanternGlowGrad)"
              opacity={0.35 + frontFlare * 0.55}
            />
          </g>
        )}

        {/* EILEAN MOR CRAGGY ROCKY ISLAND */}
        <g>
          {/* Main rocky headland mass */}
          <path
            d={`M 160 ${towerBaseY + 260} L 235 ${towerBaseY + 115} L 315 ${towerBaseY + 55} L 390 ${towerBaseY + 24} L 475 ${towerBaseY + 6} L 570 ${towerBaseY - 10} L 760 ${towerBaseY - 8} L 855 ${towerBaseY + 16} L 945 ${towerBaseY + 58} L 1060 ${towerBaseY + 150} L 1160 ${towerBaseY + 310} L 1160 ${CANVAS_H} L 120 ${CANVAS_H} Z`}
            fill="url(#cliffDarkGrad)"
          />
          {/* Moonlit basalt facet highlights */}
          <path
            d={`M 315 ${towerBaseY + 55} L 390 ${towerBaseY + 24} L 475 ${towerBaseY + 6} L 570 ${towerBaseY - 10} L 595 ${towerBaseY + 34} L 460 ${towerBaseY + 56} L 365 ${towerBaseY + 95} Z`}
            fill="url(#cliffHighlight)"
          />
          {/* Sharp rock strata ridges */}
          <path
            d={`M 410 ${towerBaseY + 68} L 535 ${towerBaseY + 32} L 650 ${towerBaseY + 52} L 790 ${towerBaseY + 38} L 910 ${towerBaseY + 86} L 960 ${towerBaseY + 190} L 340 ${towerBaseY + 190} Z`}
            fill="#0c1520"
            opacity="0.85"
          />
          {/* Stone cliff stairs winding up from the landing */}
          <path
            d={`M 418 ${towerBaseY + 130} L 456 ${towerBaseY + 95} L 496 ${towerBaseY + 66} L 542 ${towerBaseY + 32} L 592 ${towerBaseY + 8}`}
            fill="none"
            stroke="#364f69"
            strokeWidth="5"
            strokeDasharray="10 6"
            opacity="0.72"
          />
          {/* Crashing white surf foam at cliff base */}
          <path
            d={`M 185 ${towerBaseY + 185} Q 260 ${towerBaseY + 150 + Math.sin(frame * 0.14) * 8} 340 ${towerBaseY + 182} Q 420 ${towerBaseY + 160 + Math.cos(frame * 0.16) * 7} 505 ${towerBaseY + 195}`}
            fill="none"
            stroke="#c5dcf0"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.45"
          />
        </g>

        {/* KEEPER COTTAGE & STONE COMPOUND WALL beside the tower */}
        <g transform={`translate(${towerX}, ${towerBaseY}) scale(${towerScale})`}>
          {/* Stone courtyard wall */}
          <path
            d="M -150 4 L -150 -24 L 92 -24 L 92 4 Z"
            fill="#1f3042"
            stroke="#3e5975"
            strokeWidth="1.5"
          />
          {/* Whitewashed keeper cottage attached left of tower */}
          <rect x="-136" y="-66" width="96" height="58" fill="#5e7389" stroke="#1e2f42" strokeWidth="1.5" />
          <polygon points="-142,-66 -88,-92 -34,-66" fill="#182534" />
          {/* Chimney */}
          <rect x="-124" y="-104" width="12" height="26" fill="#1b2b3d" />
          {/* Cottage windows (lit softly only when active in Beat 2) */}
          <rect
            x="-118"
            y="-48"
            width="16"
            height="20"
            rx="1"
            fill={beamIntensity > 0.55 ? '#f59e0b' : '#09111b'}
            opacity={beamIntensity > 0.55 ? 0.65 : 0.95}
          />
          <rect
            x="-82"
            y="-48"
            width="16"
            height="20"
            rx="1"
            fill={beamIntensity > 0.55 ? '#f59e0b' : '#09111b'}
            opacity={beamIntensity > 0.55 ? 0.5 : 0.95}
          />

          {/* MAIN LIGHTHOUSE TOWER — tapered weathered white stone */}
          <path
            d="M -46 6 L -31 -320 L 31 -320 L 46 6 Z"
            fill="url(#towerWhiteGrad)"
            stroke="#1a2a3b"
            strokeWidth="2"
          />
          {/* Subtle masonry course lines & weathering */}
          {[-45, -95, -145, -195, -245, -290].map((ly, i) => {
            const halfW = 45 - ((0 - ly) / 320) * 14;
            return (
              <line
                key={i}
                x1={-halfW}
                y1={ly}
                x2={halfW}
                y2={ly}
                stroke="#30465e"
                strokeWidth="1.1"
                opacity="0.35"
              />
            );
          })}

          {/* Arched dark oak entrance door */}
          <path
            d="M -13 6 L -13 -34 Q 0 -46 13 -34 L 13 6 Z"
            fill="#070e17"
            stroke="#2a3f55"
            strokeWidth="1.5"
          />

          {/* Vertical tower slit windows */}
          <rect x="-5" y="-110" width="10" height="22" rx="2" fill="#08111c" stroke="#364f68" strokeWidth="1" />
          <rect x="-5" y="-190" width="10" height="22" rx="2" fill="#08111c" stroke="#364f68" strokeWidth="1" />
          <rect x="-5" y="-265" width="10" height="20" rx="2" fill="#08111c" stroke="#364f68" strokeWidth="1" />

          {/* Stone corbel gallery deck */}
          <path
            d="M -45 -320 L 45 -320 L 40 -334 L -40 -334 Z"
            fill="#1f3144"
            stroke="#4c6987"
            strokeWidth="1.2"
          />
          {/* Iron gallery railing */}
          <line x1="-44" y1="-348" x2="44" y2="-348" stroke="#101c2a" strokeWidth="2.5" />
          {[-42, -28, -14, 0, 14, 28, 42].map((rx, i) => (
            <line key={i} x1={rx} y1="-334" x2={rx} y2="-348" stroke="#101c2a" strokeWidth="2" />
          ))}

          {/* Glass Lantern Room */}
          <rect
            x="-26"
            y="-394"
            width="52"
            height="60"
            fill={lanternLit ? '#fbbf24' : '#0b1624'}
            opacity={lanternLit ? 0.25 + beamIntensity * 0.72 : 0.92}
            stroke="#162434"
            strokeWidth="2.4"
          />
          {/* Bright Fresnel optic core when lit */}
          {lanternLit && (
            <ellipse
              cx={sinA * 8}
              cy="-366"
              rx="14"
              ry="19"
              fill="#fffbeb"
              opacity={0.7 + beamIntensity * 0.3}
            />
          )}
          {/* Diagonal Astragal glass mullions */}
          <line x1="-26" y1="-394" x2="26" y2="-334" stroke="#0d1724" strokeWidth="2" />
          <line x1="26" y1="-394" x2="-26" y2="-334" stroke="#0d1724" strokeWidth="2" />
          <line x1="0" y1="-394" x2="0" y2="-334" stroke="#0d1724" strokeWidth="2" />
          <line x1="-26" y1="-364" x2="26" y2="-364" stroke="#0d1724" strokeWidth="1.8" />

          {/* Dark iron dome cupola + weathervane finial */}
          <path
            d="M -32 -394 Q 0 -430 32 -394 Z"
            fill="#0d1724"
            stroke="#324b65"
            strokeWidth="1.4"
          />
          <circle cx="0" cy="-422" r="5" fill="#182a3d" />
          <line x1="0" y1="-427" x2="0" y2="-452" stroke="#3c5875" strokeWidth="2.2" />
        </g>

        {/* SILHOUETTED KEEPERS ON THE ROCKY RIDGE */}
        {keepersMode === 'vanishing' && (
          <g>
            <KeeperSilhouette
              x={towerX - 185}
              y={towerBaseY + 26}
              scale={1.08}
              opacity={keepersOpacity * 0.92}
              lanternGlow={keepersOpacity * 0.6}
            />
            <KeeperSilhouette
              x={towerX - 130}
              y={towerBaseY + 12}
              scale={1.02}
              opacity={keepersOpacity * 0.85}
              lanternGlow={0}
            />
            <KeeperSilhouette
              x={towerX - 235}
              y={towerBaseY + 48}
              scale={1.12}
              opacity={keepersOpacity * 0.78}
              lanternGlow={0}
            />
          </g>
        )}

        {keepersMode === 'trio' && (
          <g>
            {/* James Ducat — principal keeper */}
            <KeeperSilhouette
              x={towerX - 195}
              y={towerBaseY + 26}
              scale={1.12}
              opacity={keepersOpacity}
              lanternGlow={activeKeeperIndex === 0 ? 1.0 : 0.35}
            />
            {/* Thomas Marshall */}
            <KeeperSilhouette
              x={towerX - 135}
              y={towerBaseY + 14}
              scale={1.05}
              opacity={keepersOpacity}
              lanternGlow={activeKeeperIndex === 1 ? 1.0 : 0.15}
            />
            {/* Donald McArthur */}
            <KeeperSilhouette
              x={towerX - 252}
              y={towerBaseY + 46}
              scale={1.16}
              opacity={keepersOpacity}
              lanternGlow={activeKeeperIndex === 2 ? 1.0 : 0.15}
            />
          </g>
        )}

        {keepersMode === 'moore' && (
          <KeeperSilhouette
            x={interpolate(mooreProgress, [0, 1], [440, 588])}
            y={interpolate(mooreProgress, [0, 1], [towerBaseY + 108, towerBaseY + 12])}
            scale={1.15}
            opacity={keepersOpacity}
            lanternGlow={1.0}
            lean={-4}
          />
        )}
      </svg>
    </ParallaxPlane>
  );
};

/**
 * BEAT 5 MAIN LAYER — WEST LANDING & MASSIVE ROGUE WAVE (depth 1.0x)
 * Steep cliff wall, distant dark tower high above, wooden landing gear,
 * three keepers bracing against gale, and a towering curling rogue wave engulfing them.
 */
export const WestLandingWaveLayer = ({cam, frame, localFrame}) => {
  // Wave builds from localFrame 60..145, crests & crashes 145..235
  const waveRise = interpolate(localFrame, [40, 155], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const waveCrash = interpolate(localFrame, [135, 225], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Keepers fade as the massive wave engulfs the landing
  const keepersAlpha = interpolate(localFrame, [145, 200], [1, 0.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const waveX = interpolate(waveCrash, [0, 1], [-180, 380]);
  const waveHeight = interpolate(waveRise, [0, 1], [120, 490]);

  return (
    <ParallaxPlane cam={cam} depth={1.0} zIndex={3}>
      <svg
        width={CANVAS_W}
        height={CANVAS_H}
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <linearGradient id="westCliffGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e2f42" />
            <stop offset="45%" stopColor="#0f1b28" />
            <stop offset="100%" stopColor="#050b12" />
          </linearGradient>
          <linearGradient id="rogueWaveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8eb5d6" stopOpacity="0.9" />
            <stop offset="18%" stopColor="#2c4e6e" stopOpacity="0.96" />
            <stop offset="58%" stopColor="#0e2236" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#040c16" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Towering dark cliff wall on the right with dark lighthouse high on ridge */}
        <path
          d="M 670 610 L 790 565 L 920 555 L 1240 580 L 1240 1640 L 420 1640 L 445 1060 L 535 965 L 620 945 L 670 860 Z"
          fill="url(#westCliffGrad)"
        />
        {/* Distant dark lighthouse perched far above on the cliff */}
        <g transform="translate(865, 562) scale(0.46)">
          <path d="M -38 0 L -25 -270 L 25 -270 L 38 0 Z" fill="#5e748b" />
          <rect x="-24" y="-325" width="48" height="50" fill="#09131f" stroke="#22364c" strokeWidth="3" />
          <path d="M -30 -325 Q 0 -358 30 -325 Z" fill="#0b1522" />
        </g>

        {/* West Landing rock shelf, iron derrick crane & wooden supply crates */}
        <g transform="translate(0, 0)">
          {/* Derrick crane arm */}
          <line x1="725" y1="955" x2="725" y2="770" stroke="#182738" strokeWidth="9" />
          <line x1="725" y1="815" x2="550" y2="750" stroke="#182738" strokeWidth="7" />
          <line x1="550" y1="750" x2="550" y2="950" stroke="#476582" strokeWidth="2" strokeDasharray="4 4" />
          {/* Wooden supply crate & coiled ropes being secured */}
          <rect x="572" y="924" width="44" height="34" fill="#1e2b38" stroke="#455f78" strokeWidth="2" />
          <line x1="572" y1="924" x2="616" y2="958" stroke="#0b121c" strokeWidth="2" />
          <rect x="624" y="936" width="34" height="24" fill="#16222e" stroke="#3c546d" strokeWidth="2" />
        </g>

        {/* Three keepers bracing against the storm at the West Landing */}
        <g opacity={keepersAlpha}>
          <KeeperSilhouette x={548} y={962} scale={1.22} lean={-12} lanternGlow={0.85} />
          <KeeperSilhouette x={604} y={956} scale={1.16} lean={-10} lanternGlow={0.2} />
          <KeeperSilhouette x={662} y={952} scale={1.18} lean={-8} lanternGlow={0.45} />
        </g>

        {/* MASSIVE TOWERING CURLING ROGUE WAVE sweeping across the West Landing */}
        <g transform={`translate(${waveX.toFixed(1)}, 0)`}>
          <path
            d={`M -220 1580 L -220 ${1080 - waveHeight * 0.4} Q 140 ${1050 - waveHeight} 420 ${1010 - waveHeight * 0.92} Q 545 ${995 - waveHeight * 0.72} 475 ${1050 - waveHeight * 0.45} Q 395 ${1085 - waveHeight * 0.25} 590 1120 L 740 1580 Z`}
            fill="url(#rogueWaveGrad)"
          />
          {/* Luminous churning white foam crest */}
          <path
            d={`M 45 ${1035 - waveHeight * 0.76} Q 250 ${995 - waveHeight} 420 ${1010 - waveHeight * 0.92} Q 525 ${1005 - waveHeight * 0.76} 495 ${1040 - waveHeight * 0.56}`}
            fill="none"
            stroke="#dcebf8"
            strokeWidth={14 + waveRise * 10}
            strokeLinecap="round"
            opacity="0.82"
          />
          {/* Flying storm spray arcs */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const sx = 370 + i * 32 + Math.sin(frame * 0.3 + i) * 18;
            const sy = 1005 - waveHeight * 0.85 + i * 16 + Math.cos(frame * 0.25 + i) * 14;
            return (
              <circle
                key={i}
                cx={sx}
                cy={sy}
                r={5 + (i % 3) * 4}
                fill="#dbeaf7"
                opacity={0.45 + waveCrash * 0.35}
              />
            );
          })}
        </g>
      </svg>
    </ParallaxPlane>
  );
};

/**
 * LAYER 4 — FOREGROUND BLURRED ROCKS & CRASHING WAVES (depth ~1.7x, blur)
 * Heavy dark blurred basalt rocks & surging sea spray framing the lower viewport.
 */
export const ForegroundLayer = ({
  cam,
  frame,
  waveViolence = 1.0,
}) => {
  const surgeX = Math.sin(frame * 0.075) * 42 * waveViolence;
  const surgeY = Math.cos(frame * 0.09) * 16 * waveViolence;

  return (
    <ParallaxPlane cam={cam} depth={1.7} blur={5.5} zIndex={4}>
      <svg
        width={CANVAS_W}
        height={CANVAS_H}
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <linearGradient id="fgRockGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#13202e" />
            <stop offset="40%" stopColor="#070e17" />
            <stop offset="100%" stopColor="#02050a" />
          </linearGradient>
          <linearGradient id="fgWaveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#486b8c" stopOpacity="0.65" />
            <stop offset="35%" stopColor="#102133" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#03080f" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Blurred crashing foreground ocean wave along bottom */}
        <g transform={`translate(${surgeX.toFixed(1)}, ${surgeY.toFixed(1)})`}>
          <path
            d="M -120 1320 Q 150 1210 380 1285 Q 640 1190 920 1295 Q 1120 1220 1360 1280 L 1360 1640 L -120 1640 Z"
            fill="url(#fgWaveGrad)"
          />
          <path
            d="M -80 1315 Q 150 1210 380 1285 Q 640 1190 920 1295 Q 1120 1220 1360 1280"
            fill="none"
            stroke="#b5d3ed"
            strokeWidth="12"
            opacity={0.34 * Math.min(1.6, waveViolence)}
          />
        </g>

        {/* Left & right blurred basalt foreground boulders */}
        <path
          d="M -40 1640 L -40 1120 L 140 1195 L 285 1295 L 435 1390 L 520 1640 Z"
          fill="url(#fgRockGrad)"
        />
        <path
          d="M 1280 1640 L 1280 1140 L 1110 1220 L 955 1315 L 820 1405 L 740 1640 Z"
          fill="url(#fgRockGrad)"
        />
      </svg>
    </ParallaxPlane>
  );
};

/**
 * LAYER 5 — DRIFTING SEA MIST IN FRONT OF SUBJECT (depth ~1.9x)
 * Multi-ribbon translucent fog banks gliding continuously IN FRONT of the
 * lighthouse, keepers, and interior subjects.
 */
export const MistLayer = ({
  cam,
  frame,
  density = 0.72,
  windSpeed = 1.0,
  amberTint = 0,
}) => {
  // Continuous seamless wrap drift across oversized canvas
  const driftA = ((frame * 1.45 * windSpeed) % 900) - 450;
  const driftB = -(((frame * 1.05 * windSpeed) % 860) - 430);
  const driftC = ((frame * 2.1 * windSpeed) % 980) - 490;

  return (
    <ParallaxPlane cam={cam} depth={1.9} blur={16} zIndex={6} opacity={density}>
      <svg
        width={CANVAS_W}
        height={CANVAS_H}
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <radialGradient id="mistRibbonCold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#bcd5ec" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#6c8fb0" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#1b2d42" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="mistRibbonWarm" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f8d28c" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#9dbad6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#1b2d42" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Mid-height fog ribbon sweeping directly in front of lighthouse tower / interior */}
        <g transform={`translate(${driftA.toFixed(1)}, 0)`}>
          <ellipse cx="420" cy="845" rx="410" ry="95" fill="url(#mistRibbonCold)" />
          <ellipse cx="960" cy="790" rx="380" ry="88" fill={amberTint > 0.2 ? 'url(#mistRibbonWarm)' : 'url(#mistRibbonCold)'} />
          <ellipse cx="-140" cy="825" rx="360" ry="85" fill="url(#mistRibbonCold)" />
        </g>

        {/* Lower dense coastal sea-fog drifting opposite/slower */}
        <g transform={`translate(${driftB.toFixed(1)}, 0)`}>
          <ellipse cx="520" cy="1095" rx="460" ry="125" fill="url(#mistRibbonCold)" opacity="0.9" />
          <ellipse cx="1080" cy="1130" rx="420" ry="115" fill="url(#mistRibbonCold)" opacity="0.8" />
          <ellipse cx="20" cy="1120" rx="400" ry="110" fill="url(#mistRibbonCold)" opacity="0.8" />
        </g>

        {/* Fast wispy foreground mist streaking across upper/mid frame */}
        <g transform={`translate(${driftC.toFixed(1)}, 0)`}>
          <ellipse cx="620" cy="640" rx="340" ry="58" fill={amberTint > 0.3 ? 'url(#mistRibbonWarm)' : 'url(#mistRibbonCold)'} opacity="0.58" />
          <ellipse cx="140" cy="960" rx="360" ry="70" fill="url(#mistRibbonCold)" opacity="0.65" />
        </g>
      </svg>
    </ParallaxPlane>
  );
};
