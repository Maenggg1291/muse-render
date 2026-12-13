import React from 'react';
import {interpolate} from 'remotion';
import {
  CANVAS_W,
  CANVAS_H,
  ParallaxPlane,
  FarSkyLayer,
  MistLayer,
} from './ParallaxLayers';

/**
 * BEAT 3A — WATCHROOM & LANTERN DECK INTERIOR (5-layer 2.5D parallax)
 * Matches script: "The last log entries were dated December thirteenth... weather notes were
 * chalked on a slate. The morning work was done. The lamp was trimmed. The lens was cleaned
 * and ready to light."
 * Strictly NO readable text on logbook or slate (abstract ink/chalk lines & symbols only).
 */
export const WatchroomScene = ({cam, frame, localFrame}) => {
  // Subtle warm shimmer on the cleaned Fresnel glass & trimmed brass lamp
  const lensGleam = 0.65 + 0.35 * Math.sin(frame * 0.08);
  const candleFlicker = 0.85 + 0.15 * Math.sin(frame * 0.31) * Math.cos(frame * 0.19);
  const lampFocus = interpolate(localFrame, [260, 390], [0.4, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      {/* LAYER 1 (0.15x): Night sky & moon seen through the lighthouse arched window */}
      <FarSkyLayer
        cam={cam}
        frame={frame}
        moonX={665}
        moonY={465}
        moonOpacity={0.95}
        stormIntensity={0.45}
      />

      {/* LAYER 2 (0.45x): Dark sea horizon outside + deep circular stone interior wall */}
      <ParallaxPlane cam={cam} depth={0.45} zIndex={2}>
        <svg
          width={CANVAS_W}
          height={CANVAS_H}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          style={{position: 'absolute', inset: 0}}
        >
          <defs>
            <linearGradient id="stoneWallGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1c2b3c" />
              <stop offset="50%" stopColor="#101b29" />
              <stop offset="100%" stopColor="#080e17" />
            </linearGradient>
            <mask id="watchWindowMask">
              <rect width={CANVAS_W} height={CANVAS_H} fill="white" />
              {/* Arched casement window cutout looking out onto moonlit sky & sea */}
              <path d="M 480 735 L 480 495 Q 620 385 760 495 L 760 735 Z" fill="black" />
            </mask>
          </defs>

          {/* Distant sea visible through lower portion of arched window */}
          <rect x="465" y="650" width="315" height="95" fill="#0d1e30" />
          <line x1="470" y1="652" x2="770" y2="652" stroke="#5b7ea1" strokeWidth="2" opacity="0.45" />

          {/* Curved masonry interior watchroom wall with arched window cutout */}
          <rect
            width={CANVAS_W}
            height={CANVAS_H}
            fill="url(#stoneWallGrad)"
            mask="url(#watchWindowMask)"
          />

          {/* Subtle stone block lines */}
          {[320, 420, 520, 620, 720, 820, 920].map((y, i) => (
            <line
              key={i}
              x1="140"
              y1={y}
              x2="1100"
              y2={y}
              stroke="#273a4f"
              strokeWidth="1.5"
              opacity="0.28"
              mask="url(#watchWindowMask)"
            />
          ))}

          {/* Window arch iron mullions & stone reveal */}
          <path
            d="M 480 735 L 480 495 Q 620 385 760 495 L 760 735 Z"
            fill="none"
            stroke="#2a3e54"
            strokeWidth="12"
          />
          <line x1="620" y1="438" x2="620" y2="735" stroke="#182534" strokeWidth="6" />
          <line x1="480" y1="590" x2="760" y2="590" stroke="#182534" strokeWidth="6" />
          {/* Moonbeam slanting in through the window */}
          <polygon
            points="485,590 755,590 890,1040 380,1040"
            fill="#8fb4d8"
            opacity="0.065"
          />
        </svg>
      </ParallaxPlane>

      {/* LAYER 3 (1.0x): Main Subject — Watchroom oak desk, open logbook, weather slate, trimmed brass lamp & Fresnel prism */}
      <ParallaxPlane cam={cam} depth={1.0} zIndex={3}>
        <svg
          width={CANVAS_W}
          height={CANVAS_H}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          style={{position: 'absolute', inset: 0}}
        >
          <defs>
            <linearGradient id="deskWoodGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2b211b" />
              <stop offset="28%" stopColor="#1b1411" />
              <stop offset="100%" stopColor="#0a0808" />
            </linearGradient>
            <linearGradient id="brassGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#78501c" />
              <stop offset="42%" stopColor="#eab308" />
              <stop offset="72%" stopColor="#b4781f" />
              <stop offset="100%" stopColor="#4a3010" />
            </linearGradient>
            <radialGradient id="deskWarmPool" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.34 * lampFocus * candleFlicker} />
              <stop offset="55%" stopColor="#b45309" stopOpacity={0.12 * lampFocus} />
              <stop offset="100%" stopColor="#0c1420" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="fresnelGlass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e2f1ff" stopOpacity="0.6" />
              <stop offset="45%" stopColor="#89b0d4" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0.48" />
            </linearGradient>
          </defs>

          {/* Warm ambient light pool across the oak watchroom table */}
          <ellipse cx="640" cy="915" rx="340" ry="180" fill="url(#deskWarmPool)" />

          {/* Heavy oak watchroom desk */}
          <path
            d="M 210 925 L 1030 925 L 1110 1190 L 130 1190 Z"
            fill="url(#deskWoodGrad)"
            stroke="#3d2e24"
            strokeWidth="2.5"
          />
          <rect x="130" y="1185" width="980" height="45" fill="#0d0a09" />

          {/* OPEN LEATHER-BOUND LOGBOOK (left-center — wavy ink lines ONLY, zero text) */}
          <g transform="translate(465, 978) rotate(-4)">
            {/* Leather cover */}
            <rect x="-118" y="-58" width="236" height="128" rx="6" fill="#2a1912" stroke="#472d20" strokeWidth="2" />
            {/* Left & right parchment pages */}
            <path d="M -108 -50 Q -54 -56 -2 -48 L -2 62 Q -54 56 -108 62 Z" fill="#c7b89d" />
            <path d="M 2 -48 Q 54 -56 108 -50 L 108 62 Q 54 56 2 62 Z" fill="#b9a88c" />
            {/* Center spine crease */}
            <line x1="0" y1="-50" x2="0" y2="62" stroke="#594737" strokeWidth="3" />
            {/* Abstract handwritten squiggly ink lines (no letters/text) */}
            {[-32, -16, 0, 16, 32, 46].map((ly, i) => (
              <path
                key={`l-${i}`}
                d={`M -94 ${ly} Q -74 ${ly - 3} -54 ${ly + 1} T -16 ${ly}`}
                fill="none"
                stroke="#3a2f26"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.72"
              />
            ))}
            {[-32, -16, 0].map((ly, i) => (
              <path
                key={`r-${i}`}
                d={`M 16 ${ly} Q 38 ${ly + 2} 62 ${ly - 2} T 92 ${ly}`}
                fill="none"
                stroke="#3a2f26"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.68"
              />
            ))}
            {/* Brass inkwell & resting quill pen */}
            <ellipse cx="142" cy="-32" rx="14" ry="8" fill="#181210" stroke="#785828" strokeWidth="2" />
            <path d="M 140 -34 Q 168 -78 196 -102" fill="none" stroke="#d9d2c5" strokeWidth="3.5" strokeLinecap="round" />
          </g>

          {/* CHALK WEATHER SLATE (bottom-right — abstract chalk wave/wind marks only, zero text) */}
          <g transform="translate(755, 1020) rotate(7)">
            <rect x="-78" y="-48" width="156" height="96" rx="5" fill="#3a2a1e" stroke="#1e1510" strokeWidth="3" />
            <rect x="-66" y="-36" width="132" height="72" fill="#1b242d" />
            {/* Abstract chalk strokes: wind direction arrow & barometer curve */}
            <path d="M -50 -16 Q -20 -26 10 -12 T 50 -18" fill="none" stroke="#cbd8e6" strokeWidth="2.4" opacity="0.65" />
            <path d="M -46 6 L 22 6 M 12 -2 L 24 6 L 12 14" fill="none" stroke="#cbd8e6" strokeWidth="2.2" opacity="0.6" />
            <path d="M -48 22 Q -25 18 0 24 T 44 20" fill="none" stroke="#cbd8e6" strokeWidth="2" opacity="0.52" />
            {/* Piece of white chalk beside slate */}
            <rect x="-92" y="34" width="26" height="7" rx="2" fill="#dde5ee" transform="rotate(-18 -92 34)" />
          </g>

          {/* TRIMMED BRASS OIL LAMP & CLEANED FRESNEL PRISM LENS (upper-right on table) */}
          <g transform="translate(765, 868)">
            {/* Brass lamp pedestal */}
            <ellipse cx="0" cy="48" rx="44" ry="13" fill="url(#brassGrad)" />
            <path d="M -32 45 Q -24 12 -18 0 L 18 0 Q 24 12 32 45 Z" fill="url(#brassGrad)" />
            <rect x="-24" y="-12" width="48" height="14" rx="3" fill="#9a671a" stroke="#fde047" strokeWidth="1" />
            {/* Trimmed dark wick ready to light */}
            <rect x="-4" y="-22" width="8" height="11" fill="#171412" />
            {/* Subtle ready-to-light warm glint on glass chimney */}
            <path
              d="M -20 -12 Q -28 -54 -14 -105 L 14 -105 Q 28 -54 20 -12 Z"
              fill="url(#fresnelGlass)"
              stroke="#dbeafe"
              strokeWidth="1.5"
              opacity={0.78 + 0.18 * lensGleam}
            />
            <ellipse cx="0" cy="-105" rx="14" ry="4" fill="none" stroke="#e2e8f0" strokeWidth="1.5" />
            {/* Gleaming Fresnel bullseye prism rings suspended right behind */}
            <g transform="translate(-145, -135)" opacity={0.85}>
              <circle cx="0" cy="0" r="82" fill="url(#fresnelGlass)" stroke="#a8c9e8" strokeWidth="2.2" opacity="0.55" />
              <circle cx="0" cy="0" r="58" fill="none" stroke="#dbeafe" strokeWidth="3.5" opacity={0.4 + 0.35 * lensGleam} />
              <circle cx="0" cy="0" r="34" fill="none" stroke="#fef08a" strokeWidth="4" opacity={0.45 + 0.35 * lensGleam} />
              <circle cx="0" cy="0" r="14" fill="#fef3c7" opacity={0.35 + 0.35 * lensGleam} />
              {/* Diagonal glint cross */}
              <line x1="-68" y1="-68" x2="68" y2="68" stroke="#ffffff" strokeWidth="1.4" opacity={0.25 * lensGleam} />
            </g>
          </g>
        </svg>
      </ParallaxPlane>

      {/* LAYER 4 (1.7x, blur): Foreground shadowed timber beams & gallery railing */}
      <ParallaxPlane cam={cam} depth={1.7} blur={6} zIndex={4}>
        <svg
          width={CANVAS_W}
          height={CANVAS_H}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          style={{position: 'absolute', inset: 0}}
        >
          {/* Heavy left & right foreground dark timber/stone arch framing */}
          <rect x="0" y="0" width="245" height={CANVAS_H} fill="#04080f" opacity="0.92" />
          <rect x="995" y="0" width="245" height={CANVAS_H} fill="#04080f" opacity="0.92" />
          <path d="M 0 1245 L 1240 1215 L 1240 1640 L 0 1640 Z" fill="#03070d" opacity="0.95" />
        </svg>
      </ParallaxPlane>

      {/* LAYER 5 (1.9x): Cold sea-air mist drifting across the watchroom in front of subjects */}
      <MistLayer cam={cam} frame={frame} density={0.44} windSpeed={0.65} amberTint={0.45} />
    </div>
  );
};

/**
 * BEAT 4B — EMPTY KEEPER'S QUARTERS (5-layer 2.5D parallax)
 * Matches script: "The beds were empty. The fire was long dead. The clocks had stopped.
 * Two sets of outdoor clothing were missing."
 * Strictly NO text/numerals on the stopped clock face (clean tick marks & frozen hands only).
 */
export const EmptyQuartersScene = ({cam, frame, localFrame}) => {
  // Joseph Moore's handheld lantern beam sweeps smoothly across the empty room
  // following the narration: beds (0..65) -> dead hearth (65..125) -> stopped clock (125..180) -> coat rack (180..250)
  const lanternAimX = interpolate(
    localFrame,
    [0, 55, 115, 175, 240],
    [435, 535, 620, 740, 825],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const lanternAimY = interpolate(
    localFrame,
    [0, 55, 115, 175, 240],
    [880, 910, 755, 765, 845],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const lanternFlicker = 0.9 + 0.1 * Math.sin(frame * 0.42);

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      {/* LAYER 1 (0.15x): Cold December night sky & moon through deep window */}
      <FarSkyLayer
        cam={cam}
        frame={frame}
        moonX={460}
        moonY={490}
        moonOpacity={0.88}
        stormIntensity={0.55}
      />

      {/* LAYER 2 (0.45x): Cold stone interior wall, empty unmade bunks, dead fireplace with cold ashes */}
      <ParallaxPlane cam={cam} depth={0.45} zIndex={2}>
        <svg
          width={CANVAS_W}
          height={CANVAS_H}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          style={{position: 'absolute', inset: 0}}
        >
          <defs>
            <linearGradient id="quartersWall" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#172332" />
              <stop offset="65%" stopColor="#0e1722" />
              <stop offset="100%" stopColor="#070c13" />
            </linearGradient>
            <mask id="quartersWindowMask">
              <rect width={CANVAS_W} height={CANVAS_H} fill="white" />
              <rect x="370" y="475" width="155" height="205" rx="6" fill="black" />
            </mask>
          </defs>

          {/* Back stone wall with window cutout */}
          <rect
            width={CANVAS_W}
            height={CANVAS_H}
            fill="url(#quartersWall)"
            mask="url(#quartersWindowMask)"
          />
          {/* Window frame & mullions */}
          <rect x="370" y="475" width="155" height="205" rx="6" fill="none" stroke="#223244" strokeWidth="10" />
          <line x1="447" y1="475" x2="447" y2="680" stroke="#182534" strokeWidth="5" />
          <line x1="370" y1="578" x2="525" y2="578" stroke="#182534" strokeWidth="5" />

          {/* Wooden floorboards */}
          <path d="M 140 1050 L 1120 1050 L 1220 1380 L 40 1380 Z" fill="#0d1118" />
          {[1090, 1140, 1200, 1270].map((fy, i) => (
            <line key={i} x1="80" y1={fy} x2="1160" y2={fy} stroke="#1a222e" strokeWidth="2" />
          ))}

          {/* EMPTY UNMADE WOODEN BUNKS (left side of room) */}
          <g transform="translate(310, 745)">
            {/* Bunk frame */}
            <rect x="0" y="0" width="14" height="310" fill="#1e1918" />
            <rect x="208" y="0" width="14" height="310" fill="#1e1918" />
            <rect x="0" y="138" width="222" height="16" fill="#251e1c" />
            <rect x="0" y="272" width="222" height="16" fill="#251e1c" />
            {/* Rumpled empty upper blanket & pillow */}
            <path d="M 14 138 Q 62 110 112 128 Q 162 118 208 138 Z" fill="#2c3948" />
            <ellipse cx="42" cy="126" rx="22" ry="10" fill="#526478" opacity="0.65" />
            {/* Rumpled empty lower blanket hanging off edge */}
            <path d="M 14 272 Q 70 245 135 262 Q 178 248 208 272 L 208 302 Q 165 292 125 304 L 14 282 Z" fill="#24313f" />
            <ellipse cx="44" cy="260" rx="24" ry="11" fill="#4b5d70" opacity="0.62" />
          </g>

          {/* COLD DEAD STONE HEARTH / FIREPLACE (center) */}
          <g transform="translate(565, 815)">
            {/* Chimney breast & stone mantel */}
            <rect x="0" y="-120" width="150" height="360" fill="#15202d" stroke="#223244" strokeWidth="2" />
            <rect x="-12" y="18" width="174" height="18" rx="2" fill="#223142" />
            {/* Dark arched firebox */}
            <path d="M 24 235 L 24 105 Q 75 68 126 105 L 126 235 Z" fill="#05080e" />
            {/* Dead cold grey ashes & unlit charred logs (zero ember/flame) */}
            <ellipse cx="75" cy="226" rx="44" ry="11" fill="#3a4552" opacity="0.72" />
            <line x1="42" y1="224" x2="98" y2="212" stroke="#181c22" strokeWidth="10" strokeLinecap="round" />
            <line x1="56" y1="212" x2="108" y2="225" stroke="#12161c" strokeWidth="9" strokeLinecap="round" />
          </g>
        </svg>
      </ParallaxPlane>

      {/* LAYER 3 (1.0x): STOPPED PENDULUM CLOCK + OVERTURNED CHAIR + COAT RACK (2 missing coats, 1 hanging) */}
      <ParallaxPlane cam={cam} depth={1.0} zIndex={3}>
        <svg
          width={CANVAS_W}
          height={CANVAS_H}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          style={{position: 'absolute', inset: 0}}
        >
          <defs>
            <radialGradient id="mooreLanternPool" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.34 * lanternFlicker} />
              <stop offset="48%" stopColor="#d97706" stopOpacity={0.14 * lanternFlicker} />
              <stop offset="100%" stopColor="#070c14" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Sweeping warm amber lantern illumination pool from Joseph Moore */}
          <circle cx={lanternAimX} cy={lanternAimY} r={265} fill="url(#mooreLanternPool)" />

          {/* STOPPED WALL PENDULUM CLOCK (prominent center-right, hands FROZEN DEAD STILL, ZERO text/numerals) */}
          <g transform="translate(640, 695)">
            {/* Dark mahogany clock case */}
            <path
              d="M -46 -68 Q 0 -92 46 -68 L 42 88 L -42 88 Z"
              fill="#1c1411"
              stroke="#3b2c23"
              strokeWidth="2.5"
            />
            {/* Pale ivory dial */}
            <circle cx="0" cy="-22" r="34" fill="#c9c2b2" stroke="#594635" strokeWidth="3.5" />
            {/* 12 clean radial tick marks (NO numbers/text) */}
            {Array.from({length: 12}).map((_, idx) => {
              const a = (idx * Math.PI) / 6;
              const r1 = idx % 3 === 0 ? 22 : 25;
              const r2 = 30;
              return (
                <line
                  key={idx}
                  x1={(Math.sin(a) * r1).toFixed(1)}
                  y1={(-22 - Math.cos(a) * r1).toFixed(1)}
                  x2={(Math.sin(a) * r2).toFixed(1)}
                  y2={(-22 - Math.cos(a) * r2).toFixed(1)}
                  stroke="#1c1917"
                  strokeWidth={idx % 3 === 0 ? 2.6 : 1.5}
                />
              );
            })}
            {/* FROZEN CLOCK HANDS — completely motionless (stopped!) */}
            <line x1="0" y1="-22" x2="-15" y2="-11" stroke="#0c0a09" strokeWidth="3.6" strokeLinecap="round" />
            <line x1="0" y1="-22" x2="12" y2="-43" stroke="#0c0a09" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="0" cy="-22" r="3.5" fill="#78511e" />
            {/* Pendulum glass box — pendulum frozen dead still, slightly off-vertical */}
            <rect x="-26" y="22" width="52" height="56" fill="#0a0e14" stroke="#36281f" strokeWidth="2" />
            <line x1="0" y1="24" x2="3" y2="62" stroke="#9e7b3c" strokeWidth="2.2" />
            <circle cx="3" cy="64" r="9" fill="#b88c3e" stroke="#694d1e" strokeWidth="1.5" />
          </g>

          {/* COAT RACK WITH 3 HOOKS: 2 HOOKS EMPTY, 1 LONE OILSKIN COAT HANGING */}
          <g transform="translate(805, 765)">
            {/* Oak wall rail */}
            <rect x="-78" y="-12" width="156" height="20" rx="3" fill="#231a15" stroke="#423228" strokeWidth="2" />
            {/* Hook 1 — EMPTY */}
            <path d="M -52 6 L -52 22 Q -52 30 -44 26" fill="none" stroke="#b58d3d" strokeWidth="3.5" strokeLinecap="round" />
            {/* Hook 2 — EMPTY */}
            <path d="M 0 6 L 0 22 Q 0 30 8 26" fill="none" stroke="#b58d3d" strokeWidth="3.5" strokeLinecap="round" />
            {/* Hook 3 — ONE LONE OILSKIN COAT & SOU'WESTER STILL HANGING */}
            <path d="M 52 6 L 52 22" fill="none" stroke="#b58d3d" strokeWidth="3.5" strokeLinecap="round" />
            <g transform="translate(52, 20)">
              {/* Heavy dark oilskin coat */}
              <path
                d="M -16 4 Q 0 -4 16 4 L 28 118 Q 0 128 -26 118 Z"
                fill="#141c24"
                stroke="#364a5e"
                strokeWidth="1.8"
              />
              {/* Hanging sleeve folds */}
              <path d="M -14 14 L -28 84 L -16 86 L -8 24 Z" fill="#0f161d" />
              <path d="M 14 14 L 26 84 L 15 86 L 8 24 Z" fill="#0f161d" />
              {/* Sou'wester hat hanging on peg above */}
              <path d="M -18 -4 Q 0 -22 18 -4 Z" fill="#1b2630" stroke="#455c73" strokeWidth="1.2" />
            </g>
          </g>

          {/* ABANDONED WOODEN TABLE & TIPPED CHAIR (lower foreground-mid) */}
          <g transform="translate(565, 1020)">
            {/* Table */}
            <rect x="-110" y="0" width="220" height="16" fill="#261c16" stroke="#3f2f24" strokeWidth="1.5" />
            <rect x="-92" y="16" width="14" height="96" fill="#18120e" />
            <rect x="78" y="16" width="14" height="96" fill="#18120e" />
            {/* Untouched tin plate & mug */}
            <ellipse cx="-38" cy="-3" rx="22" ry="5" fill="#64748b" />
            <rect x="28" y="-18" width="14" height="17" rx="2" fill="#475569" />
            {/* Tipped-over wooden chair on the floor */}
            <g transform="translate(-158, 72) rotate(68)">
              <rect x="-24" y="-6" width="48" height="10" fill="#1f1713" />
              <rect x="-22" y="-58" width="8" height="54" fill="#1a1310" />
              <rect x="14" y="-58" width="8" height="54" fill="#1a1310" />
              <rect x="-22" y="4" width="8" height="44" fill="#16100d" />
              <rect x="14" y="4" width="8" height="44" fill="#16100d" />
            </g>
          </g>
        </svg>
      </ParallaxPlane>

      {/* LAYER 4 (1.7x, blur): Foreground dark doorway jamb & Joseph Moore's blurred lantern silhouette */}
      <ParallaxPlane cam={cam} depth={1.7} blur={6} zIndex={4}>
        <svg
          width={CANVAS_W}
          height={CANVAS_H}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          style={{position: 'absolute', inset: 0}}
        >
          {/* Heavy stone doorway arch frame */}
          <rect x="0" y="0" width="225" height={CANVAS_H} fill="#03060c" opacity="0.94" />
          <rect x="1015" y="0" width="225" height={CANVAS_H} fill="#03060c" opacity="0.94" />
          <rect x="0" y="1225" width={CANVAS_W} height="415" fill="#03060c" opacity="0.96" />
          {/* Joseph Moore's blurred shoulder + raised lantern at lower-left doorway */}
          <path
            d="M 180 1320 Q 250 1110 345 1135 Q 400 1160 415 1320 Z"
            fill="#04080f"
          />
          <circle cx="388" cy="1128" r="55" fill="#fbbf24" opacity={0.22 * lanternFlicker} />
          <circle cx="388" cy="1128" r="14" fill="#fef3c7" opacity={0.78 * lanternFlicker} />
        </svg>
      </ParallaxPlane>

      {/* LAYER 5 (1.9x): Cold sea-mist draft drifting in through open station door */}
      <MistLayer cam={cam} frame={frame} density={0.5} windSpeed={0.55} amberTint={0.25} />
    </div>
  );
};
