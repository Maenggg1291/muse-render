import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sound } from './Sound.jsx';
import { Captions } from './Captions.jsx';
import { useFontsReady } from './useFontsReady.js';
import sentenceData from '../sentence_times.json';
import './fonts.css';

const CUTS = sentenceData.cuts;

// Mandatory palette
const BG = '#F7E8D0';
const DESK = '#E8C39A';
const DESK_SHADE = '#D4A878';
const WARM_DOT = '#E4CFAF';
const SKIN = '#E8B89A';
const SKIN_SHADE = '#CFA082';
const PEN_BLUE = '#2563EB';
const PEN_DARK = '#1D4ED8';
const PEN_LIGHT = '#60A5FA';
const WATER_BLUE = '#93C5FD';
const CYAN = '#4FD1E8';
const XRAY_BG = '#0B2A3A';
const XRAY_MID = '#123B50';
const XRAY_GRID = '#194E66';
const MUSCLE_RED = '#B8283A';
const MUSCLE_DARK = '#6E1423';
const MUSCLE_DEEP = '#4A0C16';
const PINK = '#E57A8A';
const PINK_LIGHT = '#F3A4B0';
const YELLOW = '#FFD43B';
const RED = '#D62839';
const INK = '#1A1A1E';
const CARD = '#FFFFFF';
const PAPER_LINE = '#CBD5E1';
const SHADOW = 'rgba(26,26,30,0.22)';

const FONT = "'Baloo 2','Trebuchet MS',sans-serif";
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const ip = (p, a, b, x, y) => interpolate(p, [a, b], [x, y], CLAMP);

const SHOT_THEMES = ['warm', 'xray', 'xray', 'warm', 'muscle', 'warm', 'xray', 'warm', 'warm'];

function getActiveShot(t) {
  for (let i = 0; i < CUTS.length - 1; i++) {
    if (t < CUTS[i + 1]) return i;
  }
  return CUTS.length - 2;
}

function getDipOpacity(t) {
  for (let i = 1; i < CUTS.length - 1; i++) {
    const d = Math.abs(t - CUTS[i]);
    if (d < 0.18) return 1 - d / 0.18;
  }
  return 0;
}

// Camera plan for 9 shots (max scale 1.18, focus near center)
const CAM_KEYS = [
  // 1: push-in menyelam ke tangan (s 0.96 -> 1.16, fy 600 -> 560)
  [
    { p: 0, s: 0.96, fx: 360, fy: 600, r: 0 },
    { p: 1, s: 1.16, fx: 360, fy: 560, r: 0 },
  ],
  // 2: orbit searah jarum jam (r -4 -> 4)
  [
    { p: 0, s: 1.04, fx: 360, fy: 585, r: -4 },
    { p: 1, s: 1.04, fx: 360, fy: 585, r: 4 },
  ],
  // 3: crane turun menekan (fy 520 -> 640, s 1.05 -> 1.14)
  [
    { p: 0, s: 1.05, fx: 360, fy: 520, r: 0 },
    { p: 1, s: 1.14, fx: 360, fy: 640, r: 0 },
  ],
  // 4: dolly menyamping kanan (fx 300 -> 420)
  [
    { p: 0, s: 1.0, fx: 300, fy: 600, r: 0 },
    { p: 1, s: 1.0, fx: 420, fy: 600, r: 0 },
  ],
  // 5: dive dalam: push-in kuat bertahap ke simpul otot (s 0.94 -> 1.18)
  [
    { p: 0, s: 0.94, fx: 360, fy: 590, r: 0 },
    { p: 0.5, s: 1.07, fx: 360, fy: 575, r: 0 },
    { p: 1, s: 1.18, fx: 360, fy: 565, r: 0 },
  ],
  // 6: pull-back melebar lega (s 1.16 -> 0.97)
  [
    { p: 0, s: 1.16, fx: 360, fy: 575, r: 0 },
    { p: 1, s: 0.97, fx: 360, fy: 595, r: 0 },
  ],
  // 7: tracking menyamping kiri mengikuti sinyal (fx 430 -> 300)
  [
    { p: 0, s: 1.0, fx: 430, fy: 595, r: 0 },
    { p: 1, s: 1.0, fx: 300, fy: 595, r: 0 },
  ],
  // 8: crane naik (fy 640 -> 520)
  [
    { p: 0, s: 1.03, fx: 360, fy: 640, r: 0 },
    { p: 1, s: 1.03, fx: 360, fy: 520, r: 0 },
  ],
  // 9: orbit berlawanan + pull-back ringan (r 4 -> -4, s 1.08 -> 0.98)
  [
    { p: 0, s: 1.08, fx: 360, fy: 585, r: 4 },
    { p: 1, s: 0.98, fx: 360, fy: 600, r: -4 },
  ],
];

function camParams(shot, p) {
  const k = CAM_KEYS[shot];
  const f = (field) => interpolate(p, k.map((x) => x.p), k.map((x) => x[field]), CLAMP);
  return { s: f('s'), fx: f('fx'), fy: f('fy'), r: f('r') };
}

const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

// Depth parallax helper: depth < 0 moves like far background, depth > 0 moves like foreground
function parallaxShift(cam, depth) {
  const dx = ((cam.fx - 360) * 0.16 + cam.r * 2.2) * depth;
  const dy = ((cam.fy - 590) * 0.16 + (cam.s - 1) * 26) * depth;
  return `translate(${dx.toFixed(1)}, ${dy.toFixed(1)})`;
}

const Hud = ({ cam, children }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      transformOrigin: '0 0',
      transform: `translate(${cam.fx}px,${cam.fy}px) scale(${1 / cam.s}) rotate(${-cam.r}deg) translate(-360px,-640px)`,
    }}
  >
    {children}
  </div>
);

const Bg = ({ theme = 'warm', cam }) => {
  const backShift = parallaxShift(cam, -0.55);

  if (theme === 'xray') {
    return (
      <div style={{ position: 'absolute', top: -420, left: -420, right: -420, bottom: -420, background: XRAY_BG }}>
        <svg width="1560" height="2120" viewBox="0 0 1560 2120" style={{ display: 'block', position: 'absolute', inset: 0 }}>
          <g transform={backShift}>
            {Array.from({ length: 18 }).map((_, i) => (
              <line key={`h-${i}`} x1="0" y1={i * 120} x2="1560" y2={i * 120} stroke={XRAY_GRID} strokeWidth="2" opacity="0.65" />
            ))}
            {Array.from({ length: 14 }).map((_, i) => (
              <line key={`v-${i}`} x1={i * 120} y1="0" x2={i * 120} y2="2120" stroke={XRAY_GRID} strokeWidth="2" opacity="0.65" />
            ))}
            <circle cx="780" cy="980" r="340" fill="none" stroke={CYAN} strokeWidth="2.5" strokeDasharray="16 14" opacity="0.22" />
            <circle cx="780" cy="980" r="510" fill="none" stroke={CYAN} strokeWidth="2" strokeDasharray="10 18" opacity="0.14" />
          </g>
        </svg>
      </div>
    );
  }

  if (theme === 'muscle') {
    return (
      <div style={{ position: 'absolute', top: -420, left: -420, right: -420, bottom: -420, background: MUSCLE_DEEP }}>
        <svg width="1560" height="2120" viewBox="0 0 1560 2120" style={{ display: 'block', position: 'absolute', inset: 0 }}>
          <g transform={backShift}>
            {/* Far organic muscle cavity bands */}
            <path d="M0 520 Q380 440 780 510 T1560 470 L1560 660 Q1160 610 780 650 T0 640 Z" fill={MUSCLE_DARK} opacity="0.85" />
            <path d="M0 1280 Q420 1210 780 1290 T1560 1240 L1560 1520 Q1160 1460 780 1500 T0 1480 Z" fill={MUSCLE_DARK} opacity="0.85" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path
                key={i}
                d={`M0 ${720 + i * 95} Q390 ${690 + i * 95 + (i % 2 ? 24 : -24)} 780 ${720 + i * 95} T1560 ${720 + i * 95}`}
                fill="none"
                stroke={MUSCLE_RED}
                strokeWidth="10"
                opacity="0.28"
              />
            ))}
          </g>
        </svg>
      </div>
    );
  }

  // Warm real-world desk environment
  return (
    <div style={{ position: 'absolute', top: -420, left: -420, right: -420, bottom: -420, background: BG }}>
      <svg width="1560" height="2120" viewBox="0 0 1560 2120" style={{ display: 'block', position: 'absolute', inset: 0 }}>
        <g transform={backShift}>
          {/* Subtle warm polka dots on upper wall */}
          {Array.from({ length: 30 }).map((_, i) => (
            <circle
              key={i}
              cx={110 + (i % 6) * 260}
              cy={120 + Math.floor(i / 6) * 180}
              r={i % 3 === 0 ? 10 : 6}
              fill={WARM_DOT}
            />
          ))}
          {/* Warm wooden desk surface in mid-lower depth plane */}
          <rect x="0" y="900" width="1560" height="1220" fill={DESK} />
          <rect x="0" y="900" width="1560" height="18" fill={DESK_SHADE} />
          <line x1="0" y1="900" x2="1560" y2="900" stroke={INK} strokeWidth="5" opacity="0.22" />
          {/* Subtle wood grain lines */}
          {[980, 1085, 1210, 1340, 1485].map((gy, idx) => (
            <path
              key={gy}
              d={`M0 ${gy} Q440 ${gy + (idx % 2 === 0 ? 14 : -14)} 920 ${gy} T1560 ${gy}`}
              fill="none"
              stroke={DESK_SHADE}
              strokeWidth="4"
              opacity="0.55"
            />
          ))}
        </g>
      </svg>
    </div>
  );
};

const Title = ({ children, fs = 38, accent = YELLOW }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 52, display: 'flex', justifyContent: 'center' }}>
    <div
      style={{
        maxWidth: 644,
        textAlign: 'center',
        background: INK,
        color: '#FFFFFF',
        border: `4px solid ${accent}`,
        borderRadius: 18,
        padding: '11px 22px',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: fs,
        lineHeight: 1.08,
        boxShadow: '0 6px 0 rgba(26,26,30,0.28)',
      }}
    >
      {children}
    </div>
  </div>
);

const Chip = ({ p, children, bg = YELLOW, fg = INK, start = 0.16, end = 0.36 }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: 855,
      display: 'flex',
      justifyContent: 'center',
      opacity: ip(p, start, end, 0, 1),
    }}
  >
    <div
      style={{
        background: bg,
        color: fg,
        border: `4px solid ${INK}`,
        borderRadius: 14,
        padding: '8px 20px',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 25,
        lineHeight: 1.1,
        textAlign: 'center',
        maxWidth: 644,
        boxShadow: '0 5px 0 rgba(26,26,30,0.25)',
      }}
    >
      {children}
    </div>
  </div>
);

const Pill = ({ x, y, children, bg = YELLOW, fg = INK, fs = 20, rot = 0, scale = 1, opacity = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      background: bg,
      color: fg,
      border: `4px solid ${INK}`,
      borderRadius: 999,
      padding: '4px 14px',
      fontFamily: FONT,
      fontWeight: 800,
      fontSize: fs,
      lineHeight: 1.1,
      whiteSpace: 'nowrap',
      transform: `rotate(${rot}deg) scale(${scale})`,
      opacity,
      boxShadow: '0 4px 0 rgba(26,26,30,0.22)',
    }}
  >
    {children}
  </div>
);

// Reusable clean SVG mini pen icon (relaxed vs bent/stressed)
const MiniPenSvg = ({ stressed = false, shake = 0 }) => (
  <svg width="150" height="84" viewBox="0 0 150 84" style={{ overflow: 'visible' }}>
    <g transform={`translate(${stressed ? shake : 0}, 0)`}>
      {/* Drop shadow */}
      <ellipse cx="75" cy="70" rx="54" ry="8" fill={SHADOW} />
      {stressed ? (
        <>
          {/* Bent stressed blue pen */}
          <path
            d="M22 48 Q75 26 128 48"
            fill="none"
            stroke={INK}
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M22 48 Q75 26 128 48"
            fill="none"
            stroke={PEN_BLUE}
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Grip band in middle */}
          <path d="M58 39 Q75 35 92 39" fill="none" stroke={PEN_DARK} strokeWidth="15" strokeLinecap="round" />
          {/* Tip on left */}
          <polygon points="8,53 26,41 28,55" fill={CARD} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
          {/* Red stress sparks */}
          <path d="M62 12 L68 24 M76 7 L76 21 M90 12 L84 24" stroke={RED} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M66 64 L71 53 M84 64 L79 53" stroke={RED} strokeWidth="4.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* Relaxed straight blue pen */}
          <g transform="rotate(-10 75 42)">
            <rect x="28" y="32" width="96" height="18" rx="9" fill={PEN_BLUE} stroke={INK} strokeWidth="4" />
            <rect x="36" y="34" width="24" height="14" rx="4" fill={PEN_DARK} />
            <rect x="86" y="27" width="28" height="6" rx="3" fill={PEN_LIGHT} stroke={INK} strokeWidth="3" />
            <polygon points="10,41 29,33 29,49" fill={CARD} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="11" cy="41" r="2.5" fill={INK} />
          </g>
          {/* Soft calm waves */}
          <path d="M26 16 Q42 10 58 16" fill="none" stroke={PEN_BLUE} strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          <path d="M92 64 Q108 58 124 64" fill="none" stroke={PEN_BLUE} strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
        </>
      )}
    </g>
  </svg>
);

// Shot 1: HOOK dunia nyata - kertas + tangan besar memegang pena menulis garis, lalu tiba-tiba mengejang + kilat kuning KRAM! + garis getar merah
function Shot1({ p, cam }) {
  const crampStart = 0.48;
  const writeProg = ip(p, 0.04, crampStart, 0, 1);
  const crampPop = ip(p, crampStart, crampStart + 0.14, 0, 1);
  const isCramp = p >= crampStart;

  // Deterministic hand writing oscillation then sudden sharp lock + red tremor
  const writeX = ip(writeProg, 0, 1, -78, 52);
  const writeY = Math.sin(writeProg * Math.PI * 6) * 9 + Math.floor(writeProg * 2.2) * 18;
  const tremorX = isCramp ? Math.sin((p - crampStart) * Math.PI * 38) * 5.5 : 0;
  const tremorY = isCramp ? Math.cos((p - crampStart) * Math.PI * 32) * 4 : 0;
  const clench = ip(p, crampStart, crampStart + 0.1, 0, 1);

  const handX = writeX + tremorX;
  const handY = writeY + tremorY;

  const backShift = parallaxShift(cam, -0.35);
  const frontShift = parallaxShift(cam, 0.25);

  const line1Dash = ip(writeProg, 0, 0.45, 220, 0);
  const line2Dash = ip(writeProg, 0.45, 0.92, 220, 0);
  const line3Dash = ip(writeProg, 0.85, 1, 90, 0);

  const burstScale = crampPop < 0.7 ? ip(crampPop, 0, 0.7, 0.35, 1.14) : ip(crampPop, 0.7, 1, 1.14, 1);

  return (
    <>
      {/* Safe box Shot 1: x=90..630, y=205..725 */}
      <svg width="540" height="520" viewBox="0 0 540 520" style={{ position: 'absolute', left: 90, top: 205, overflow: 'visible' }}>
        {/* BACK DEPTH: Desk pad shadow & notebook base */}
        <g transform={backShift}>
          <rect x="24" y="92" width="446" height="370" rx="22" fill={DESK_SHADE} opacity="0.7" transform="rotate(-4 247 277)" />
          <rect x="18" y="80" width="446" height="370" rx="22" fill={SHADOW} transform="rotate(-3 241 265)" />
        </g>

        {/* MID DEPTH: Lined notebook paper */}
        <g transform="rotate(-3 240 260)">
          <rect x="16" y="72" width="440" height="362" rx="18" fill={CARD} stroke={INK} strokeWidth="6" />
          {/* Paper spiral holes */}
          {[112, 168, 224, 280, 336, 392].map((py) => (
            <circle key={py} cx="42" cy={py} r="8" fill={DESK} stroke={INK} strokeWidth="3.5" />
          ))}
          {/* Red vertical margin line */}
          <line x1="74" y1="78" x2="74" y2="428" stroke={PINK} strokeWidth="3.5" />
          {/* Ruled lines */}
          {[132, 178, 224, 270, 316, 362, 404].map((ly) => (
            <line key={ly} x1="74" y1={ly} x2="436" y2={ly} stroke={PAPER_LINE} strokeWidth="3" />
          ))}
          {/* Animated written ink strokes */}
          <path
            d="M94 166 Q116 146 138 166 T182 164 T226 168 T270 162 T314 166"
            fill="none"
            stroke={PEN_BLUE}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="220"
            strokeDashoffset={line1Dash}
          />
          <path
            d="M94 212 Q120 192 146 212 T198 210 T250 214 T302 208"
            fill="none"
            stroke={PEN_BLUE}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="220"
            strokeDashoffset={line2Dash}
          />
          <path
            d="M94 258 Q116 242 138 258 T182 256"
            fill="none"
            stroke={PEN_BLUE}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="90"
            strokeDashoffset={line3Dash}
          />
          {/* Sudden jagged ink scribble slip when cramp hits */}
          {isCramp && (
            <path
              d="M184 256 L196 240 L204 270 L218 244 L228 262"
              fill="none"
              stroke={RED}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>

        {/* MID-FRONT DEPTH: Large hand holding blue pen (with cast separation shadow on paper) */}
        <g transform={`translate(${handX.toFixed(1)}, ${handY.toFixed(1)})`}>
          {/* Cast shadow on paper */}
          <path
            d="M196 292 L372 222 Q458 214 495 304 L452 442 Q358 432 252 384 Z"
            fill={SHADOW}
            transform="translate(10, 18)"
          />

          {/* Forearm & sleeve */}
          <path
            d="M366 312 L528 368 L508 486 L328 408 Z"
            fill={SKIN_SHADE}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M446 338 L534 368 L512 490 L416 452 Z"
            fill={INK}
            stroke={INK}
            strokeWidth="5"
          />
          <line x1="448" y1="348" x2="424" y2="444" stroke={YELLOW} strokeWidth="7" strokeLinecap="round" />

          {/* Palm & curled pinky/ring fingers behind pen */}
          <path
            d="M254 278 Q298 206 382 248 Q438 278 424 358 Q402 412 318 402 Q256 392 246 336 Z"
            fill={SKIN}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M286 350 Q332 346 356 376 Q336 400 288 392 Z"
            fill={SKIN_SHADE}
            stroke={INK}
            strokeWidth="5"
          />

          {/* Middle finger supporting pen underneath */}
          <path
            d={`M222 ${296 - clench * 6} Q262 ${278 - clench * 10} 308 ${304 - clench * 6} Q314 334 278 344 Q234 342 222 ${296 - clench * 6} Z`}
            fill={SKIN_SHADE}
            stroke={INK}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />

          {/* Blue pen angled from tip (176,266) up-right to (396,126) */}
          <g transform={`rotate(${(clench * -3.5).toFixed(1)} 230 245)`}>
            {/* Pen body */}
            <path
              d="M198 242 L382 122 Q396 113 406 127 Q416 141 402 150 L218 270 Z"
              fill={PEN_BLUE}
              stroke={INK}
              strokeWidth="6"
              strokeLinejoin="round"
            />
            {/* Pen highlight stripe */}
            <line x1="234" y1="236" x2="386" y2="136" stroke={PEN_LIGHT} strokeWidth="6" strokeLinecap="round" />
            {/* Dark rubber grip section */}
            <path d="M214 232 L268 197 L286 225 L232 260 Z" fill={PEN_DARK} stroke={INK} strokeWidth="4.5" />
            {/* Pen clip */}
            <path d="M332 146 L378 116 L385 126 L342 154 Z" fill={CARD} stroke={INK} strokeWidth="4" />
            {/* Pen cone & nib */}
            <polygon points="175,276 202,240 220,268" fill={CARD} stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <circle cx="176" cy="276" r="4.5" fill={INK} />
          </g>

          {/* Index finger pressing down on top of pen (arches sharply on cramp) */}
          <path
            d={`M226 ${236 + clench * 12} Q276 ${176 - clench * 24} 348 ${218 - clench * 6} Q364 252 332 268 Q284 242 246 ${262 + clench * 6} Q218 264 226 ${236 + clench * 12} Z`}
            fill={SKIN}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />

          {/* Thumb clamping across front of pen */}
          <path
            d={`M228 ${288 - clench * 8} Q264 ${250 - clench * 14} 326 ${272 - clench * 8} Q354 294 342 334 Q314 358 266 336 Q224 322 228 ${288 - clench * 8} Z`}
            fill={SKIN}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {/* Knuckle tension creases when cramped */}
          {isCramp && (
            <g stroke={RED} strokeWidth="4.5" strokeLinecap="round">
              <path d="M286 196 Q296 208 286 220" fill="none" />
              <path d="M276 276 Q288 288 278 302" fill="none" />
            </g>
          )}
        </g>

        {/* FRONT DEPTH: Red vibration lines around cramped fingers + Yellow lightning "KRAM!" burst */}
        {isCramp && (
          <g transform={frontShift}>
            {/* Red shake arcs around gripping fingers */}
            <g transform={`translate(${handX.toFixed(1)}, ${handY.toFixed(1)})`}>
              <path d="M196 192 Q216 158 258 152" fill="none" stroke={RED} strokeWidth="7" strokeLinecap="round" />
              <path d="M180 212 Q196 184 224 174" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
              <path d="M196 338 Q226 374 274 382" fill="none" stroke={RED} strokeWidth="7" strokeLinecap="round" />
              <path d="M184 316 Q204 344 236 356" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
              {/* Sharp red tension rays */}
              <line x1="286" y1="146" x2="294" y2="120" stroke={RED} strokeWidth="6" strokeLinecap="round" />
              <line x1="326" y1="158" x2="346" y2="138" stroke={RED} strokeWidth="6" strokeLinecap="round" />
            </g>

            {/* Yellow lightning bolt */}
            <g transform={`translate(245, 110) scale(${burstScale.toFixed(3)})`} opacity={crampPop}>
              <polygon
                points="14,-72 -26,-2 4,-2 -20,66 44,-14 12,-14"
                fill={YELLOW}
                stroke={INK}
                strokeWidth="6"
                strokeLinejoin="round"
                transform="translate(110, 6)"
              />
              {/* KRAM! comic badge */}
              <g transform="rotate(-7)">
                <rect x="-132" y="-50" width="212" height="82" rx="20" fill={SHADOW} transform="translate(7, 8)" />
                <rect x="-132" y="-50" width="212" height="82" rx="20" fill={YELLOW} stroke={INK} strokeWidth="6" />
                <text x="-26" y="10" textAnchor="middle" fill={RED} fontFamily={FONT} fontWeight="800" fontSize="52">
                  KRAM!
                </text>
              </g>
            </g>
          </g>
        )}
      </svg>

      <Hud cam={cam}>
        <Title>JARI KRAM MENULIS?</Title>
        <Chip p={p} bg={YELLOW}>
          BUKAN JARIMU LEMAH!
        </Chip>
      </Hud>
    </>
  );
}

// Shot 2: MENYELAM X-RAY - panel x-ray cyan gelap, tangan x-ray tembus pandang memegang pena, 3 jari menyala kuning bergantian + otot lengan bawah menyala
function Shot2({ p, cam }) {
  const backShift = parallaxShift(cam, -0.35);
  const frontShift = parallaxShift(cam, 0.22);

  // Sequential glow for Thumb -> Index -> Middle -> Forearm muscle
  const gThumb = ip(p, 0.08, 0.24, 0, 1);
  const gIndex = ip(p, 0.28, 0.44, 0, 1);
  const gMiddle = ip(p, 0.48, 0.64, 0, 1);
  const gForearm = ip(p, 0.62, 0.84, 0, 1);

  const pulse = 0.72 + 0.28 * Math.sin(p * Math.PI * 10);
  const activeThumb = p >= 0.08 && p < 0.34 ? 1 : gThumb * 0.65;
  const activeIndex = p >= 0.28 && p < 0.54 ? 1 : gIndex * 0.65;
  const activeMiddle = p >= 0.48 && p < 0.74 ? 1 : gMiddle * 0.65;

  return (
    <>
      {/* Safe box Shot 2: x=96..624, y=215..750 */}
      <svg width="528" height="535" viewBox="0 0 528 535" style={{ position: 'absolute', left: 96, top: 215, overflow: 'visible' }}>
        <defs>
          <clipPath id="s2panel">
            <rect x="10" y="10" width="508" height="515" rx="28" />
          </clipPath>
        </defs>

        {/* Outer panel depth shadow & dark x-ray frame */}
        <rect x="14" y="16" width="508" height="515" rx="30" fill="rgba(0,0,0,0.45)" />
        <rect x="6" y="6" width="516" height="523" rx="30" fill={XRAY_BG} stroke={CYAN} strokeWidth="6" />
        <rect x="2" y="2" width="524" height="531" rx="33" fill="none" stroke={INK} strokeWidth="4" />

        <g clipPath="url(#s2panel)">
          {/* BACK DEPTH: Parallax x-ray scanner grid */}
          <g transform={backShift}>
            {[86, 172, 258, 344, 430].map((gy) => (
              <line key={gy} x1="-20" y1={gy} x2="548" y2={gy} stroke={XRAY_GRID} strokeWidth="2" />
            ))}
            {[105, 210, 315, 420].map((gx) => (
              <line key={gx} x1={gx} y1="-20" x2={gx} y2="555" stroke={XRAY_GRID} strokeWidth="2" />
            ))}
            {/* Horizontal scan line sweeping down */}
            <line
              x1="10"
              y1={ip(p, 0, 1, 40, 495)}
              x2="518"
              y2={ip(p, 0, 1, 40, 495)}
              stroke={CYAN}
              strokeWidth="3"
              opacity="0.35"
            />
          </g>

          {/* MID DEPTH: X-ray translucent forearm & hand holding pen */}
          <g>
            {/* Forearm outer x-ray silhouette extending to bottom-right */}
            <path
              d="M320 326 L530 412 L486 532 L274 420 Q232 394 236 338 Z"
              fill={XRAY_MID}
              stroke={CYAN}
              strokeWidth="5"
              strokeLinejoin="round"
            />

            {/* Forearm muscle pathway lighting up (pink/red + yellow pulse) */}
            <g opacity={0.32 + gForearm * 0.68}>
              <path
                d="M292 362 Q368 378 498 446 L478 496 Q362 430 278 396 Z"
                fill={MUSCLE_RED}
                stroke={PINK}
                strokeWidth="4"
              />
              {/* Striated muscle tendons running from forearm to wrist */}
              <path
                d="M270 364 Q356 392 486 462"
                fill="none"
                stroke={YELLOW}
                strokeWidth={4 + gForearm * 3}
                strokeLinecap="round"
                strokeDasharray="14 10"
                strokeDashoffset={-p * 130}
                opacity={gForearm * pulse}
              />
              <path
                d="M284 386 Q366 416 474 480"
                fill="none"
                stroke={PINK_LIGHT}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>

            {/* Translucent palm silhouette */}
            <path
              d="M214 252 Q264 190 342 230 Q390 256 382 328 Q366 386 286 382 Q220 374 206 312 Z"
              fill={XRAY_MID}
              stroke={CYAN}
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            {/* Metacarpal bone outlines inside palm */}
            <g stroke={CYAN} strokeWidth="4" strokeLinecap="round" opacity="0.55">
              <line x1="292" y1="336" x2="246" y2="274" />
              <line x1="312" y1="322" x2="268" y2="254" />
              <line x1="330" y1="314" x2="296" y2="246" />
            </g>

            {/* 3. JARI TENGAH (Middle finger visibly supporting underneath pen) */}
            <g>
              <path
                d="M168 302 Q212 292 264 314 Q274 342 238 354 Q188 354 168 302 Z"
                fill={activeMiddle > 0.2 ? YELLOW : XRAY_MID}
                fillOpacity={activeMiddle > 0.2 ? 0.26 + activeMiddle * 0.45 : 0.9}
                stroke={activeMiddle > 0.2 ? YELLOW : CYAN}
                strokeWidth={activeMiddle > 0.2 ? 6 : 5}
                strokeLinejoin="round"
              />
              {/* Phalanx bone inside middle finger */}
              <line
                x1="188"
                y1="322"
                x2="244"
                y2="332"
                stroke={activeMiddle > 0.2 ? YELLOW : CYAN}
                strokeWidth="7"
                strokeLinecap="round"
              />
            </g>

            {/* Blue X-ray pen */}
            <g>
              <path
                d="M150 232 L348 104 Q362 96 372 110 Q380 124 366 132 L168 260 Z"
                fill={PEN_BLUE}
                fillOpacity="0.88"
                stroke={CYAN}
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <polygon points="122,268 152,232 170,260" fill={XRAY_MID} stroke={CYAN} strokeWidth="4" strokeLinejoin="round" />
              <circle cx="122" cy="268" r="4.5" fill={YELLOW} />
            </g>

            {/* 2. TELUNJUK (Index finger on top of pen) */}
            <g>
              <path
                d="M182 222 Q232 162 308 202 Q326 232 294 252 Q246 226 206 248 Q176 250 182 222 Z"
                fill={activeIndex > 0.2 ? YELLOW : XRAY_MID}
                fillOpacity={activeIndex > 0.2 ? 0.26 + activeIndex * 0.48 : 0.9}
                stroke={activeIndex > 0.2 ? YELLOW : CYAN}
                strokeWidth={activeIndex > 0.2 ? 6 : 5}
                strokeLinejoin="round"
              />
              {/* Phalanx bones inside index */}
              <polyline
                points="200,232 246,204 294,224"
                fill="none"
                stroke={activeIndex > 0.2 ? YELLOW : CYAN}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* 1. IBU JARI (Thumb clamping across pen) */}
            <g>
              <path
                d="M188 276 Q222 238 286 258 Q314 278 302 316 Q272 338 228 318 Q186 306 188 276 Z"
                fill={activeThumb > 0.2 ? YELLOW : XRAY_MID}
                fillOpacity={activeThumb > 0.2 ? 0.26 + activeThumb * 0.5 : 0.9}
                stroke={activeThumb > 0.2 ? YELLOW : CYAN}
                strokeWidth={activeThumb > 0.2 ? 6 : 5}
                strokeLinejoin="round"
              />
              {/* Phalanx bones inside thumb */}
              <polyline
                points="206,288 248,274 286,294"
                fill="none"
                stroke={activeThumb > 0.2 ? YELLOW : CYAN}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>

        {/* Top X-RAY tag */}
        <rect x="22" y="22" width="166" height="32" rx="10" fill={CYAN} />
        <text x="105" y="44" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="18">
          X-RAY TANGAN
        </text>

        {/* FRONT DEPTH: Pointer labels (never covering fingers) */}
        <g transform={frontShift}>
          {/* Label 1: IBU JARI (bottom-left pointing cleanly to thumb) */}
          <g opacity={gThumb}>
            <polyline points="140,390 198,390 250,294" fill="none" stroke={YELLOW} strokeWidth="4" />
            <circle cx="250" cy="294" r="6" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
            <rect x="24" y="370" width="128" height="38" rx="12" fill={YELLOW} stroke={INK} strokeWidth="4" />
            <text x="88" y="396" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
              IBU JARI
            </text>
          </g>

          {/* Label 2: TELUNJUK (top-left) */}
          <g opacity={gIndex}>
            <polyline points="144,124 218,124 246,188" fill="none" stroke={YELLOW} strokeWidth="4" />
            <circle cx="246" cy="188" r="6" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
            <rect x="24" y="104" width="136" height="38" rx="12" fill={YELLOW} stroke={INK} strokeWidth="4" />
            <text x="92" y="130" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
              TELUNJUK
            </text>
          </g>

          {/* Label 3: JARI TENGAH (bottom-left pointing cleanly to lower middle finger) */}
          <g opacity={gMiddle}>
            <polyline points="154,468 206,468 214,352" fill="none" stroke={CYAN} strokeWidth="4" />
            <circle cx="214" cy="352" r="6" fill={CYAN} stroke={INK} strokeWidth="2.5" />
            <rect x="24" y="448" width="154" height="38" rx="12" fill={CARD} stroke={INK} strokeWidth="4" />
            <text x="101" y="474" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="19">
              JARI TENGAH
            </text>
          </g>

          {/* Label 4: LENGAN BAWAH (right) */}
          <g opacity={gForearm}>
            <polyline points="370,350 370,392" fill="none" stroke={PINK} strokeWidth="4" />
            <circle cx="370" cy="392" r="6" fill={PINK} stroke={INK} strokeWidth="2.5" />
            <rect x="330" y="314" width="176" height="38" rx="12" fill={PINK} stroke={INK} strokeWidth="4" />
            <text x="418" y="340" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="19">
              OTOT LENGAN
            </text>
          </g>
        </g>
      </svg>

      <Hud cam={cam}>
        <Title accent={CYAN}>3 JARI MENCENGKERAM</Title>
        <Chip p={p} bg={CYAN}>
          LENGAN BAWAH MENGARAHKAN
        </Chip>
      </Hud>
    </>
  );
}

// Shot 3: CENGKERAMAN MENGERAS - close-up jari x-ray menekan pena makin keras (pena menekuk, meter tekanan TANPA angka, otot pink menegang, jam TANPA angka berputar)
function Shot3({ p, cam }) {
  const press = ip(p, 0.04, 0.88, 0, 1);
  const squeeze = press * 18;
  const bend = press * 24;
  const jitter = press > 0.5 ? Math.sin(p * Math.PI * 30) * (press - 0.5) * 6 : 0;
  const muscleSwell = press * 16;
  const clockAngle = p * 540; // continuous rotation, NO numbers
  const hourAngle = p * 90;
  const meterFill = ip(p, 0.04, 0.9, 0.14, 0.96);
  const meterColor = press < 0.5 ? YELLOW : RED;

  const backShift = parallaxShift(cam, -0.35);
  const frontShift = parallaxShift(cam, 0.2);

  return (
    <>
      {/* Safe box Shot 3 (crane down fy 520->640, s 1.05->1.14): x=95..625, y=238..704 */}
      <svg width="530" height="466" viewBox="0 0 530 466" style={{ position: 'absolute', left: 95, top: 238, overflow: 'visible' }}>
        <defs>
          <clipPath id="s3panel">
            <rect x="10" y="10" width="510" height="446" rx="26" />
          </clipPath>
        </defs>

        <rect x="14" y="14" width="510" height="446" rx="28" fill="rgba(0,0,0,0.42)" />
        <rect x="6" y="6" width="518" height="454" rx="28" fill={XRAY_BG} stroke={CYAN} strokeWidth="6" />
        <rect x="2" y="2" width="526" height="462" rx="31" fill="none" stroke={INK} strokeWidth="4" />

        <g clipPath="url(#s3panel)">
          {/* BACK DEPTH: X-ray grid */}
          <g transform={backShift}>
            {[95, 190, 285, 380].map((gy) => (
              <line key={gy} x1="-20" y1={gy} x2="550" y2={gy} stroke={XRAY_GRID} strokeWidth="2" />
            ))}
            {[110, 220, 330, 440].map((gx) => (
              <line key={gx} x1={gx} y1="-20" x2={gx} y2="486" stroke={XRAY_GRID} strokeWidth="2" />
            ))}
          </g>

          {/* MID DEPTH: Close-up X-ray fingers crushing blue pen + tensing pink muscle */}
          <g transform={`translate(${jitter.toFixed(1)}, 0)`}>
            {/* Tensing pink muscle belly at right base of hand */}
            <path
              d={`M356 ${152 - muscleSwell * 0.5} Q436 ${126 - muscleSwell} 496 184 L496 346 Q424 ${366 + muscleSwell * 0.7} 348 ${320 + muscleSwell * 0.4} Q318 242 356 ${152 - muscleSwell * 0.5} Z`}
              fill={PINK}
              stroke={MUSCLE_RED}
              strokeWidth="6"
            />
            {/* Tense muscle striation lines turning red */}
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={`M360 ${186 + i * 34} Q426 ${174 + i * 34 + (i % 2 ? 10 : -10)} 488 ${196 + i * 34}`}
                fill="none"
                stroke={press > 0.55 ? RED : MUSCLE_RED}
                strokeWidth="5"
                strokeLinecap="round"
              />
            ))}

            {/* Bending blue pen across center */}
            <path
              d={`M124 ${268 + bend * 0.35} Q264 ${252 - bend} 418 ${268 + bend * 0.35}`}
              fill="none"
              stroke={INK}
              strokeWidth="36"
              strokeLinecap="round"
            />
            <path
              d={`M124 ${268 + bend * 0.35} Q264 ${252 - bend} 418 ${268 + bend * 0.35}`}
              fill="none"
              stroke={PEN_BLUE}
              strokeWidth="26"
              strokeLinecap="round"
            />
            <path
              d={`M142 ${262 + bend * 0.3} Q264 ${246 - bend} 398 ${262 + bend * 0.3}`}
              fill="none"
              stroke={PEN_LIGHT}
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Pen tip left */}
            <polygon
              points={`96,${272 + bend * 0.4} 130,${254 + bend * 0.3} 130,${284 + bend * 0.3}`}
              fill={CARD}
              stroke={INK}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />

            {/* Upper X-ray index finger pressing DOWN hard */}
            <g transform={`translate(0, ${squeeze.toFixed(1)})`}>
              <path
                d="M178 192 Q232 128 352 146 Q388 158 386 196 Q372 222 308 214 Q248 206 206 226 Q172 226 178 192 Z"
                fill={XRAY_MID}
                stroke={CYAN}
                strokeWidth="6"
                strokeLinejoin="round"
              />
              {/* X-ray bone inside upper finger */}
              <polyline points="204,200 264,174 348,180" fill="none" stroke={CYAN} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              {/* Downward force arrow */}
              <line x1="264" y1="100" x2="264" y2="142" stroke={RED} strokeWidth="7" strokeLinecap="round" />
              <polygon points="264,154 250,134 278,134" fill={RED} />
            </g>

            {/* Lower X-ray thumb pressing UP hard */}
            <g transform={`translate(0, ${(-squeeze).toFixed(1)})`}>
              <path
                d="M188 320 Q232 292 346 312 Q382 326 376 364 Q356 392 284 382 Q216 372 184 348 Q174 332 188 320 Z"
                fill={XRAY_MID}
                stroke={CYAN}
                strokeWidth="6"
                strokeLinejoin="round"
              />
              {/* X-ray bone inside thumb */}
              <polyline points="210,338 274,344 342,350" fill="none" stroke={CYAN} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              {/* Upward force arrow */}
              <line x1="264" y1="422" x2="264" y2="384" stroke={RED} strokeWidth="7" strokeLinecap="round" />
              <polygon points="264,370 250,390 278,390" fill={RED} />
            </g>

            {/* Red pinch compression rings where fingers crush pen */}
            <circle
              cx="264"
              cy={256 - bend * 0.4}
              r={18 + press * 18}
              fill="none"
              stroke={RED}
              strokeWidth="5"
              strokeDasharray="10 8"
              opacity={press}
            />
            <circle cx="264" cy={256 - bend * 0.4} r={10 + press * 8} fill={RED} opacity={press * 0.45} />
          </g>
        </g>

        {/* FRONT DEPTH: Pressure meter (NO NUMBERS) + Spinning Clock (NO NUMBERS) */}
        <g transform={frontShift}>
          {/* Left vertical pressure gauge — NO NUMBERS */}
          <g transform="translate(26, 76)">
            <rect x="0" y="0" width="44" height="260" rx="22" fill={XRAY_MID} stroke={CYAN} strokeWidth="4.5" />
            {/* Animated rising fill */}
            <rect
              x="7"
              y={252 - meterFill * 244}
              width="30"
              height={meterFill * 244}
              rx="15"
              fill={meterColor}
            />
            {/* Tick notches only (no digits!) */}
            {[60, 120, 180].map((ty) => (
              <line key={ty} x1="8" y1={ty} x2="22" y2={ty} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            ))}
            {/* Up arrow badge above meter */}
            <polygon points="22,-32 6,-8 38,-8" fill={meterColor} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
          </g>

          {/* Label: TEKANAN NAIK */}
          <rect x="20" y="362" width="166" height="38" rx="12" fill={meterColor} stroke={INK} strokeWidth="4" />
          <text
            x="103"
            y="388"
            textAnchor="middle"
            fill={meterColor === RED ? '#FFFFFF' : INK}
            fontFamily={FONT}
            fontWeight="800"
            fontSize="19"
          >
            TEKANAN NAIK
          </text>

          {/* Top-right spinning clock icon — STRICTLY NO NUMBERS */}
          <g transform="translate(454, 72)">
            <circle cx="0" cy="0" r="44" fill={CARD} stroke={INK} strokeWidth="5" />
            <circle cx="0" cy="0" r="36" fill={BG} stroke={CYAN} strokeWidth="3" />
            {/* 12 non-numeric tick marks */}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1="0"
                y1="-31"
                x2="0"
                y2={deg % 90 === 0 ? -22 : -26}
                stroke={INK}
                strokeWidth={deg % 90 === 0 ? 4 : 2.5}
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            ))}
            {/* Hour hand */}
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="-17"
              stroke={INK}
              strokeWidth="5"
              strokeLinecap="round"
              transform={`rotate(${hourAngle.toFixed(1)})`}
            />
            {/* Spinning minute hand */}
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="-27"
              stroke={RED}
              strokeWidth="4.5"
              strokeLinecap="round"
              transform={`rotate(${clockAngle.toFixed(1)})`}
            />
            <circle cx="0" cy="0" r="5" fill={INK} />
          </g>

          {/* Label: OTOT TEGANG pointing to pink muscle */}
          <g opacity={ip(p, 0.25, 0.5, 0, 1)}>
            <polyline points="424,382 424,344" fill="none" stroke={PINK} strokeWidth="4" />
            <rect x="344" y="382" width="160" height="36" rx="12" fill={PINK} stroke={INK} strokeWidth="4" />
            <text x="424" y="407" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="19">
              OTOT TEGANG
            </text>
          </g>
        </g>
      </svg>

      <Hud cam={cam}>
        <Title accent={CYAN} fs={36}>
          MAKIN KERAS, TANPA JEDA
        </Title>
        <Chip p={p} bg={YELLOW}>
          OTOT SULIT RILEKS
        </Chip>
      </Hud>
    </>
  );
}

// Shot 4: CTA biner - kiri putih TIM MENULIS SANTAI + pena rileks, kanan kuning TIM SEKUAT TENAGA + pena tertekan, lingkaran VS merah, chip subscribe p>0.6
function Shot4({ p, cam }) {
  const vsScale = 1 + 0.08 * Math.sin(p * Math.PI * 5);
  const leftPop = ip(p, 0.04, 0.22, 0.88, 1);
  const rightPop = ip(p, 0.14, 0.34, 0.88, 1);
  const subOp = ip(p, 0.6, 0.78, 0, 1);
  const penShake = Math.sin(p * Math.PI * 28) * 3.5;

  return (
    <>
      {/* Safe box Shot 4 (dolly right fx 300->420): x=106..614 */}
      {/* Left card shadow + card: TIM MENULIS SANTAI */}
      <div
        style={{
          position: 'absolute',
          left: 114,
          top: 308,
          width: 242,
          height: 368,
          background: SHADOW,
          borderRadius: 24,
          transform: `rotate(-2deg) scale(${leftPop})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 106,
          top: 298,
          width: 242,
          height: 368,
          background: CARD,
          border: `5px solid ${INK}`,
          borderRadius: 24,
          transform: `rotate(-2deg) scale(${leftPop})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: '18px 12px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            background: BG,
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '4px 16px',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 20,
            color: PEN_BLUE,
          }}
        >
          RILEKS
        </div>
        <MiniPenSvg stressed={false} />
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 27, color: INK, lineHeight: 1.12 }}>
          TIM MENULIS
          <br />
          SANTAI
        </div>
      </div>

      {/* Right card shadow + card: TIM SEKUAT TENAGA */}
      <div
        style={{
          position: 'absolute',
          left: 380,
          top: 308,
          width: 242,
          height: 368,
          background: SHADOW,
          borderRadius: 24,
          transform: `rotate(2deg) scale(${rightPop})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 372,
          top: 298,
          width: 242,
          height: 368,
          background: YELLOW,
          border: `5px solid ${INK}`,
          borderRadius: 24,
          transform: `rotate(2deg) scale(${rightPop})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: '18px 12px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            background: RED,
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '4px 16px',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 20,
            color: '#FFFFFF',
          }}
        >
          TEGANG!
        </div>
        <MiniPenSvg stressed={true} shake={penShake} />
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 27, color: INK, lineHeight: 1.12 }}>
          TIM SEKUAT
          <br />
          TENAGA
        </div>
      </div>

      {/* Center VS red circle */}
      <div
        style={{
          position: 'absolute',
          left: 322,
          top: 444,
          width: 76,
          height: 76,
          borderRadius: 38,
          background: RED,
          border: `5px solid ${INK}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 30,
          color: '#FFFFFF',
          transform: `scale(${vsScale})`,
          boxShadow: '0 6px 0 rgba(26,26,30,0.28)',
        }}
      >
        VS
      </div>

      <Hud cam={cam}>
        <Title>KAMU TIM YANG MANA?</Title>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 855,
            display: 'flex',
            justifyContent: 'center',
            opacity: subOp,
          }}
        >
          <div
            style={{
              background: RED,
              color: '#FFFFFF',
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: '9px 20px',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 23,
              textAlign: 'center',
              maxWidth: 644,
              boxShadow: '0 5px 0 rgba(26,26,30,0.28)',
            }}
          >
            YANG TIM SEKUAT TENAGA, SUBSCRIBE YA!
          </div>
        </div>
      </Hud>
    </>
  );
}

// Shot 5: DI DALAM OTOT - latar merah gelap, serat otot pink/merah berlapis berkontraksi tiba-tiba dan mengunci (simpul)
function Shot5({ p, cam }) {
  // Sudden contraction snapping between p=0.28..0.52, then locked vibrating knot
  const contract = ip(p, 0.28, 0.5, 0, 1);
  const locked = p >= 0.48;
  const tremor = locked ? Math.sin((p - 0.48) * Math.PI * 34) * 3.5 : Math.sin(p * Math.PI * 8) * 1.5;
  const pinch = contract * 54;
  const knotScale = ip(p, 0.36, 0.58, 0.2, 1);

  const backShift = parallaxShift(cam, -0.45);
  const frontShift = parallaxShift(cam, 0.3);

  const label1Op = ip(p, 0.34, 0.52, 0, 1);
  const label2Op = ip(p, 0.54, 0.72, 0, 1);

  return (
    <>
      {/* Safe box Shot 5 (push-in s 0.94->1.18): x=95..625, y=215..725 */}
      <svg width="530" height="510" viewBox="0 0 530 510" style={{ position: 'absolute', left: 95, top: 215, overflow: 'visible' }}>
        <defs>
          <clipPath id="s5frame">
            <rect x="8" y="8" width="514" height="494" rx="28" />
          </clipPath>
        </defs>

        {/* Deep muscle viewport frame */}
        <rect x="12" y="14" width="514" height="494" rx="30" fill="rgba(0,0,0,0.45)" />
        <rect x="6" y="6" width="518" height="498" rx="28" fill={MUSCLE_DARK} stroke={PINK} strokeWidth="5" />

        <g clipPath="url(#s5frame)">
          {/* BACK LAYER: Deep dark red muscle fibers */}
          <g transform={backShift}>
            {[78, 152, 226, 300, 374, 448].map((fy, i) => {
              const pullY = (255 - fy) * contract * 0.28;
              return (
                <path
                  key={`b-${i}`}
                  d={`M-20 ${fy} Q140 ${fy + pullY * 0.4} 265 ${fy + pullY} T550 ${fy}`}
                  fill="none"
                  stroke={MUSCLE_RED}
                  strokeWidth="34"
                  opacity="0.72"
                />
              );
            })}
          </g>

          {/* MID LAYER: Main layered pink/red striated muscle bundles pulling inward into central knot */}
          <g transform={`translate(${tremor.toFixed(1)}, 0)`}>
            {[-112, -56, 0, 56, 112].map((off, idx) => {
              const y0 = 255 + off;
              const yMid = 255 + off * (1 - contract * 0.68);
              const isPink = idx % 2 === 1;
              return (
                <g key={idx}>
                  {/* Separation shadow under fiber bundle */}
                  <path
                    d={`M-10 ${y0 + 10} C110 ${y0 + 10}, 185 ${yMid + 10}, 265 ${yMid + 10} C345 ${yMid + 10}, 420 ${y0 + 10}, 540 ${y0 + 10}`}
                    fill="none"
                    stroke="rgba(30,4,10,0.55)"
                    strokeWidth="44"
                  />
                  {/* Fiber body */}
                  <path
                    d={`M-10 ${y0} C110 ${y0}, 185 ${yMid}, 265 ${yMid} C345 ${yMid}, 420 ${y0}, 540 ${y0}`}
                    fill="none"
                    stroke={INK}
                    strokeWidth="42"
                  />
                  <path
                    d={`M-10 ${y0} C110 ${y0}, 185 ${yMid}, 265 ${yMid} C345 ${yMid}, 420 ${y0}, 540 ${y0}`}
                    fill="none"
                    stroke={isPink ? PINK : MUSCLE_RED}
                    strokeWidth="32"
                  />
                  {/* Striation highlight line */}
                  <path
                    d={`M-10 ${y0 - 6} C110 ${y0 - 6}, 185 ${yMid - 6}, 265 ${yMid - 6} C345 ${yMid - 6}, 420 ${y0 - 6}, 540 ${y0 - 6}`}
                    fill="none"
                    stroke={isPink ? PINK_LIGHT : PINK}
                    strokeWidth="6"
                    strokeDasharray="24 16"
                    opacity="0.7"
                  />
                </g>
              );
            })}

            {/* Inward contraction arrows */}
            <g opacity={ip(p, 0.2, 0.48, 0, 1)}>
              <line x1={38 + pinch * 0.6} y1="255" x2={112 + pinch * 0.6} y2="255" stroke={YELLOW} strokeWidth="9" strokeLinecap="round" />
              <polygon points={`${128 + pinch * 0.6},255 ${104 + pinch * 0.6},238 ${104 + pinch * 0.6},272`} fill={YELLOW} />
              <line x1={492 - pinch * 0.6} y1="255" x2={418 - pinch * 0.6} y2="255" stroke={YELLOW} strokeWidth="9" strokeLinecap="round" />
              <polygon points={`${402 - pinch * 0.6},255 ${426 - pinch * 0.6},238 ${426 - pinch * 0.6},272`} fill={YELLOW} />
            </g>

            {/* Locked muscle KNOT (simpul) in center */}
            <g transform={`translate(265, 255) scale(${knotScale.toFixed(3)})`} opacity={ip(p, 0.34, 0.46, 0, 1)}>
              <ellipse cx="4" cy="10" rx="84" ry="70" fill="rgba(26,4,10,0.55)" />
              {/* Twisted coiled knot rings */}
              <ellipse cx="0" cy="0" rx="76" ry="62" fill={RED} stroke={INK} strokeWidth="6" />
              <path
                d="M-58 -20 C-24 -64, 34 -64, 58 -16 C74 18, 42 58, -6 56 C-48 54, -68 18, -32 -14 C-4 -38, 38 -20, 26 14 C16 38, -24 34, -18 4"
                fill="none"
                stroke={PINK_LIGHT}
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M-46 28 C-14 48, 42 36, 52 -6"
                fill="none"
                stroke={MUSCLE_DARK}
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Clamping danger ring */}
              <circle cx="0" cy="0" r={88 + (locked ? Math.sin(p * Math.PI * 16) * 5 : 0)} fill="none" stroke={YELLOW} strokeWidth="6" strokeDasharray="16 10" />
              {/* Electric cramp sparks */}
              <polygon points="-86,-66 -66,-36 -76,-34 -56,-6 -92,-38 -80,-42" fill={YELLOW} stroke={INK} strokeWidth="3" />
              <polygon points="86,-62 66,-34 78,-30 56,-2 94,-34 80,-38" fill={YELLOW} stroke={INK} strokeWidth="3" />
            </g>
          </g>
        </g>

        {/* FRONT LAYER: Clean callout labels with leader lines */}
        <g transform={frontShift}>
          {/* Top-left label: KONTRAKSI TIBA-TIBA */}
          <g opacity={label1Op}>
            <polyline points="200,82 232,146" fill="none" stroke={YELLOW} strokeWidth="4.5" />
            <circle cx="232" cy="146" r="6" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
            <rect x="26" y="34" width="248" height="44" rx="14" fill={YELLOW} stroke={INK} strokeWidth="4" />
            <text x="150" y="63" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
              KONTRAKSI TIBA-TIBA
            </text>
          </g>

          {/* Bottom-right label: TIDAK DISENGAJA */}
          <g opacity={label2Op}>
            <polyline points="326,418 296,348" fill="none" stroke={RED} strokeWidth="4.5" />
            <circle cx="296" cy="348" r="6" fill={RED} stroke={INK} strokeWidth="2.5" />
            <rect x="272" y="418" width="228" height="44" rx="14" fill={RED} stroke={INK} strokeWidth="4" />
            <text x="386" y="447" textAnchor="middle" fill="#FFFFFF" fontFamily={FONT} fontWeight="800" fontSize="20">
              TIDAK DISENGAJA
            </text>
          </g>
        </g>
      </svg>

      <Hud cam={cam}>
        <Title accent={YELLOW}>ITULAH KRAM</Title>
        <Chip p={p} bg={YELLOW}>
          POSISI SAMA TERLALU LAMA
        </Chip>
      </Hud>
    </>
  );
}

// Shot 6: RELIEF - keluar ke dunia nyata terang; gelas air, jari diregangkan terbuka, genggaman melonggar, centang kuning, 3 label kecil
function Shot6({ p, cam }) {
  const stretch = easeInOut(ip(p, 0.08, 0.62, 0, 1));
  const waterWave = Math.sin(p * Math.PI * 6) * 4;
  const checkPop = ip(p, 0.45, 0.68, 0, 1);
  const penLoosen = ip(p, 0.12, 0.65, 0, 18);

  const l1 = ip(p, 0.14, 0.34, 0, 1);
  const l2 = ip(p, 0.3, 0.5, 0, 1);
  const l3 = ip(p, 0.46, 0.66, 0, 1);

  const backShift = parallaxShift(cam, -0.32);
  const frontShift = parallaxShift(cam, 0.22);

  // Finger fan angles opening smoothly from curled (-10..+10) to stretched wide (-34..+32)
  const fAngles = [
    ip(stretch, 0, 1, -26, -54), // thumb
    ip(stretch, 0, 1, -10, -24), // index
    ip(stretch, 0, 1, 0, -2),    // middle
    ip(stretch, 0, 1, 10, 20),   // ring
    ip(stretch, 0, 1, 18, 40),   // pinky
  ];
  const fLens = [92, 134, 146, 132, 108];

  return (
    <>
      {/* Safe box Shot 6 (pull-back s 1.16->0.97): x=92..628, y=210..735 */}
      <svg width="536" height="525" viewBox="0 0 536 525" style={{ position: 'absolute', left: 92, top: 210, overflow: 'visible' }}>
        {/* BACK DEPTH: Warm circular spotlight backdrop & desk shadows */}
        <g transform={backShift}>
          <circle cx="292" cy="246" r="186" fill="#EFE0C6" />
          <ellipse cx="114" cy="404" rx="76" ry="18" fill={SHADOW} />
          <ellipse cx="322" cy="426" rx="146" ry="22" fill={SHADOW} />
        </g>

        {/* MID DEPTH LEFT: Glass of water (NO x-ray cyan — uses soft sky water blue) */}
        <g transform="translate(46, 198)">
          {/* Glass back rim */}
          <ellipse cx="68" cy="18" rx="54" ry="14" fill={CARD} stroke={INK} strokeWidth="5" />
          {/* Water liquid inside */}
          <path
            d={`M22 68 Q45 ${62 + waterWave} 68 68 T114 68 L104 188 Q68 202 32 188 Z`}
            fill={WATER_BLUE}
            stroke={PEN_BLUE}
            strokeWidth="4"
          />
          {/* Water top surface */}
          <ellipse cx="68" cy="68" rx="46" ry="10" fill={PEN_LIGHT} opacity="0.65" />
          {/* Rising hydration bubbles */}
          <circle cx="52" cy={156 - p * 34} r="6" fill={CARD} opacity="0.85" />
          <circle cx="82" cy={138 - p * 26} r="4.5" fill={CARD} opacity="0.85" />
          {/* Glass body front outline */}
          <path
            d="M14 18 L30 192 Q68 210 106 192 L122 18"
            fill="none"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {/* Glass specular reflection */}
          <line x1="30" y1="42" x2="38" y2="168" stroke={CARD} strokeWidth="7" strokeLinecap="round" opacity="0.75" />
        </g>

        {/* MID DEPTH RIGHT: Hand stretching open into relief */}
        <g transform="translate(324, 306)">
          {/* Relief golden stretch aura rays */}
          <g opacity={stretch}>
            {[-54, -22, 6, 34].map((ang, i) => (
              <line
                key={i}
                x1="0"
                y1="-156"
                x2="0"
                y2="-182"
                stroke={YELLOW}
                strokeWidth="7"
                strokeLinecap="round"
                transform={`rotate(${ang})`}
              />
            ))}
          </g>

          {/* 5 animated fingers spreading open */}
          {fAngles.map((ang, idx) => {
            const len = fLens[idx] * ip(stretch, 0, 1, 0.84, 1);
            const baseX = idx === 0 ? -52 : (idx - 2.5) * 28;
            const baseY = idx === 0 ? 18 : -28;
            return (
              <g key={idx} transform={`translate(${baseX}, ${baseY}) rotate(${ang.toFixed(1)})`}>
                <rect
                  x="-15"
                  y={-len}
                  width="30"
                  height={len + 16}
                  rx="15"
                  fill={idx === 0 ? SKIN_SHADE : SKIN}
                  stroke={INK}
                  strokeWidth="5.5"
                />
                {/* Subtle knuckle mark */}
                <line x1="-6" y1={-len * 0.55} x2="6" y2={-len * 0.55} stroke={SKIN_SHADE} strokeWidth="3.5" strokeLinecap="round" />
              </g>
            );
          })}

          {/* Palm & wrist */}
          <path
            d="M-58 -24 Q-64 56 -38 82 L-34 128 L38 128 L42 82 Q68 54 62 -24 Q2 -42 -58 -24 Z"
            fill={SKIN}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path d="M-24 22 Q2 44 26 22" fill="none" stroke={SKIN_SHADE} strokeWidth="5" strokeLinecap="round" />
        </g>

        {/* Loosened blue pen resting calmly below with widening gap */}
        <g transform={`translate(${(256 + penLoosen).toFixed(1)}, ${(448 + penLoosen * 0.35).toFixed(1)}) rotate(-4)`}>
          <rect x="0" y="0" width="166" height="22" rx="11" fill={PEN_BLUE} stroke={INK} strokeWidth="5" />
          <rect x="18" y="3" width="38" height="16" rx="5" fill={PEN_DARK} />
          <polygon points="-24,11 2,1 2,21" fill={CARD} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <circle cx="-22" cy="11" r="3" fill={INK} />
          {/* Gentle double-arrow showing loosened grip */}
          <path d="M52 -16 Q84 -28 116 -16" fill="none" stroke={PEN_BLUE} strokeWidth="4.5" strokeLinecap="round" strokeDasharray="8 6" />
        </g>

        {/* FRONT DEPTH: Big Yellow Checkmark badge + pointer leader lines for the 3 labels */}
        <g transform={frontShift}>
          <g transform={`translate(476, 126) scale(${(0.35 + checkPop * 0.65).toFixed(3)})`} opacity={checkPop}>
            <circle cx="4" cy="6" r="42" fill={SHADOW} />
            <circle cx="0" cy="0" r="42" fill={YELLOW} stroke={INK} strokeWidth="6" />
            <path d="M-18 2 L-4 16 L20 -14" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          </g>

          {/* Leader line 1: ISTIRAHAT -> water glass */}
          <g opacity={l1}>
            <line x1="94" y1="86" x2="108" y2="188" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <circle cx="108" cy="188" r="5.5" fill={CARD} stroke={INK} strokeWidth="3" />
          </g>
          {/* Leader line 2: REGANGKAN -> stretching fingers */}
          <g opacity={l2}>
            <line x1="278" y1="68" x2="306" y2="118" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <circle cx="306" cy="118" r="5.5" fill={YELLOW} stroke={INK} strokeWidth="3" />
          </g>
          {/* Leader line 3: LONGGARKAN -> resting blue pen */}
          <g opacity={l3}>
            <line x1="186" y1="484" x2="246" y2="466" stroke={PEN_BLUE} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="246" cy="466" r="5.5" fill={PEN_BLUE} stroke={INK} strokeWidth="3" />
          </g>
        </g>
      </svg>

      {/* Three crisp small Pills for ISTIRAHAT, REGANGKAN, LONGGARKAN (non-overlapping) */}
      <Pill x={102} y={248} bg={CARD} fg={INK} fs={20} opacity={l1} scale={0.85 + l1 * 0.15}>
        ISTIRAHAT
      </Pill>
      <Pill x={286} y={230} bg={YELLOW} fg={INK} fs={20} opacity={l2} scale={0.85 + l2 * 0.15}>
        REGANGKAN
      </Pill>
      <Pill x={118} y={672} bg={PEN_BLUE} fg="#FFFFFF" fs={20} opacity={l3} scale={0.85 + l3 * 0.15}>
        LONGGARKAN
      </Pill>

      <Hud cam={cam}>
        <Title fs={33}>KURANG CAIRAN MEMPERMUDAH</Title>
        <Chip p={p} bg={YELLOW}>
          ISTIRAHAT + REGANGKAN JARI
        </Chip>
      </Hud>
    </>
  );
}

// Shot 7: WRITER'S CRAMP - siluet kepala profil x-ray cyan (TANPA WAJAH), sinyal otak kuning kacau turun ke tangan yang langsung mengejang saat menyentuh pena (loop cepat 2x)
function Shot7({ p, cam }) {
  // Fast deterministic 2x loop across p in [0, 1]
  const cyc = (p * 2) % 1;
  const approach = ip(cyc, 0.0, 0.26, 0, 1);
  const sigTravel = ip(cyc, 0.22, 0.56, 0, 1);
  const spasm = cyc >= 0.34 && cyc < 0.84 ? ip(cyc, 0.34, 0.44, 0, 1) * ip(cyc, 0.74, 0.84, 1, 0) : 0;
  const handTremor = spasm * Math.sin(cyc * Math.PI * 26) * 5;
  const handOffsetX = ip(approach, 0, 1, 24, 0) + handTremor;
  const brainPulse = 1 + 0.14 * Math.abs(Math.sin(p * Math.PI * 10));

  const backShift = parallaxShift(cam, -0.35);
  const frontShift = parallaxShift(cam, 0.22);

  // Chaotic zigzag nerve pathway from brain (166,184) down to hand (356,374)
  const pts = [
    { x: 164, y: 184 },
    { x: 196, y: 240 },
    { x: 162, y: 274 },
    { x: 238, y: 304 },
    { x: 214, y: 344 },
    { x: 294, y: 356 },
    { x: 342, y: 376 },
  ];
  const polyStr = pts.map((pt) => `${pt.x},${pt.y}`).join(' ');
  const samplePath = (u) => {
    const c = Math.max(0, Math.min(1, u));
    const idx = c * (pts.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(pts.length - 1, i0 + 1);
    const f = idx - i0;
    return {
      x: pts[i0].x + (pts[i1].x - pts[i0].x) * f,
      y: pts[i0].y + (pts[i1].y - pts[i0].y) * f,
    };
  };

  return (
    <>
      {/* Safe box Shot 7 (tracking left fx 430->300): x=110..616, y=210..760 */}
      <svg width="506" height="546" viewBox="0 0 506 546" style={{ position: 'absolute', left: 110, top: 212, overflow: 'visible' }}>
        <defs>
          <clipPath id="s7panel">
            <rect x="10" y="10" width="486" height="526" rx="28" />
          </clipPath>
        </defs>

        <rect x="14" y="16" width="486" height="526" rx="30" fill="rgba(0,0,0,0.45)" />
        <rect x="6" y="6" width="494" height="534" rx="28" fill={XRAY_BG} stroke={CYAN} strokeWidth="6" />
        <rect x="2" y="2" width="502" height="542" rx="31" fill="none" stroke={INK} strokeWidth="4" />

        <g clipPath="url(#s7panel)">
          {/* BACK DEPTH: X-ray grid */}
          <g transform={backShift}>
            {[95, 190, 285, 380, 475].map((gy) => (
              <line key={gy} x1="-20" y1={gy} x2="526" y2={gy} stroke={XRAY_GRID} strokeWidth="2" />
            ))}
            {[100, 200, 300, 400].map((gx) => (
              <line key={gx} x1={gx} y1="-20" x2={gx} y2="566" stroke={XRAY_GRID} strokeWidth="2" />
            ))}
          </g>

          {/* MID DEPTH: Faceless X-ray side-profile head (top-left) */}
          <g>
            {/* Strictly faceless profile silhouette (NO eyes, NO nose detail, NO mouth) */}
            <path
              d="M98 312 L98 258 Q60 228 58 164 Q58 68 152 54 Q236 46 254 128 Q264 176 244 218 Q228 248 188 260 L188 312 Z"
              fill={XRAY_MID}
              stroke={CYAN}
              strokeWidth="6"
              strokeLinejoin="round"
            />
            {/* Pink brain inside x-ray head */}
            <path
              d="M96 168 Q88 106 150 92 Q216 84 228 138 Q232 178 192 192 Q170 200 162 214 L140 214 Q112 204 96 168 Z"
              fill={PINK}
              stroke={INK}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Brain folds */}
            <path d="M122 134 Q146 116 172 134 M142 162 Q172 146 198 164" fill="none" stroke={MUSCLE_RED} strokeWidth="4" strokeLinecap="round" />

            {/* Chaotic misfiring yellow sparks inside brain */}
            <g transform={`translate(164, 152) scale(${brainPulse.toFixed(2)})`}>
              <circle cx="0" cy="0" r="24" fill="none" stroke={YELLOW} strokeWidth="4.5" strokeDasharray="8 6" />
              <polygon points="-10,-22 6,-4 -4,-2 12,22 -8,2 2,0" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
            </g>

            {/* Chaotic zigzag yellow signal traveling from brain down to hand */}
            <polyline
              points={polyStr}
              fill="none"
              stroke={YELLOW}
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="16 10"
              strokeDashoffset={-p * 260}
            />

            {/* Fast traveling signal pulses along zigzag */}
            {[0, 0.14, 0.28].map((off, i) => {
              const u = sigTravel - off;
              if (u < 0 || u > 1) return null;
              const pt = samplePath(u);
              return <circle key={i} cx={pt.x} cy={pt.y} r={10 - i * 2} fill={YELLOW} stroke={INK} strokeWidth="3" />;
            })}

            {/* Target blue pen waiting at bottom-right */}
            <g transform="translate(308, 396) rotate(-26)">
              <rect x="0" y="0" width="154" height="22" rx="11" fill={PEN_BLUE} stroke={CYAN} strokeWidth="4" />
              <polygon points="-24,11 2,1 2,21" fill={CARD} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            </g>

            {/* X-ray hand snapping immediately into cramp upon touching pen */}
            <g transform={`translate(${(344 + handOffsetX).toFixed(1)}, ${(388 + spasm * -6).toFixed(1)})`}>
              {/* Palm */}
              <path
                d="M12 -18 Q56 -36 96 -4 Q120 26 98 72 Q62 96 18 76 Q-6 44 12 -18 Z"
                fill={XRAY_MID}
                stroke={spasm > 0.3 ? RED : CYAN}
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Clenching index finger */}
              <path
                d={`M-24 ${-26 + spasm * 22} Q6 ${-56 - spasm * 16} 56 ${-26 + spasm * 8} Q64 2 34 8 Q4 -10 -14 ${2 + spasm * 14} Z`}
                fill={XRAY_MID}
                stroke={spasm > 0.3 ? YELLOW : CYAN}
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Clenching thumb */}
              <path
                d={`M-22 ${26 - spasm * 14} Q10 ${4 - spasm * 12} 48 ${22 - spasm * 6} Q62 44 46 64 Q14 68 -18 46 Z`}
                fill={XRAY_MID}
                stroke={spasm > 0.3 ? YELLOW : CYAN}
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Sudden red cramp shockwave on pen contact */}
              {spasm > 0.15 && (
                <g opacity={spasm}>
                  <circle cx="-10" cy="8" r={28 + spasm * 16} fill="none" stroke={RED} strokeWidth="5" strokeDasharray="10 8" />
                  <line x1="-42" y1="-24" x2="-60" y2="-40" stroke={RED} strokeWidth="6" strokeLinecap="round" />
                  <line x1="-44" y1="36" x2="-64" y2="48" stroke={RED} strokeWidth="6" strokeLinecap="round" />
                  <line x1="16" y1="-58" x2="22" y2="-80" stroke={YELLOW} strokeWidth="6" strokeLinecap="round" />
                </g>
              )}
            </g>
          </g>
        </g>

        {/* FRONT DEPTH: Label WRITER'S CRAMP + SINYAL KACAU */}
        <g transform={frontShift}>
          {/* Top-right main label: WRITER'S CRAMP */}
          <rect x="258" y="34" width="222" height="46" rx="14" fill={RED} stroke={INK} strokeWidth="4" />
          <text x="369" y="65" textAnchor="middle" fill="#FFFFFF" fontFamily={FONT} fontWeight="800" fontSize="22">
            WRITER&apos;S CRAMP
          </text>
          <polyline points="258,58 232,102" fill="none" stroke={RED} strokeWidth="4" />

          {/* Bottom-left tag showing erratic brain signal */}
          <g opacity={ip(p, 0.14, 0.34, 0, 1)}>
            <rect x="24" y="454" width="194" height="40" rx="12" fill={YELLOW} stroke={INK} strokeWidth="4" />
            <text x="121" y="481" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
              SINYAL KACAU
            </text>
            <polyline points="164,454 206,368" fill="none" stroke={YELLOW} strokeWidth="4" />
          </g>
        </g>
      </svg>

      <Hud cam={cam}>
        <Title accent={CYAN} fs={32}>
          BEDA CERITA: LANGSUNG MENGEJANG
        </Title>
        <Chip p={p} bg={CYAN}>
          GANGGUAN GERAKAN DARI OTAK
        </Chip>
      </Hud>
    </>
  );
}

// Shot 8: KESIMPULAN - tangan rileks di atas kertas, baterai otot mengisi ulang kuning, coretan merah kartu RUSAK PERMANEN, kartu SINYAL LELAH centang
function Shot8({ p, cam }) {
  const chargeBars = ip(p, 0.06, 0.72, 0.5, 4);
  const card1Op = ip(p, 0.12, 0.3, 0, 1);
  const strikeProg = ip(p, 0.28, 0.56, 0, 1);
  const card2Op = ip(p, 0.42, 0.62, 0, 1);
  const handFloat = Math.sin(p * Math.PI * 4) * 3;

  const backShift = parallaxShift(cam, -0.3);

  return (
    <>
      {/* Safe box Shot 8 (crane up fy 640->520, s 1.03): x=90..630, y=205..708 */}
      {/* Top hero area (y=198..442): Relaxed hand on paper + Muscle battery recharging yellow */}
      <svg width="540" height="244" viewBox="0 0 540 244" style={{ position: 'absolute', left: 90, top: 198, overflow: 'visible' }}>
        <g transform={backShift}>
          <rect x="18" y="28" width="276" height="196" rx="18" fill={SHADOW} transform="rotate(-2 156 126)" />
        </g>

        {/* Left: Crisp white paper + relaxed resting hand + resting pen */}
        <g transform="rotate(-2 152 120)">
          <rect x="14" y="20" width="272" height="192" rx="18" fill={CARD} stroke={INK} strokeWidth="5.5" />
          {[62, 96, 130, 164].map((ly) => (
            <line key={ly} x1="36" y1={ly} x2="262" y2={ly} stroke={PAPER_LINE} strokeWidth="3" />
          ))}
          {/* Resting blue pen */}
          <g transform="translate(48, 170) rotate(-3)">
            <rect x="0" y="0" width="128" height="16" rx="8" fill={PEN_BLUE} stroke={INK} strokeWidth="4" />
            <polygon points="-18,8 2,1 2,15" fill={CARD} stroke={INK} strokeWidth="3.5" />
          </g>
        </g>

        {/* Relaxed open hand resting gently above paper */}
        <g transform={`translate(0, ${handFloat.toFixed(1)})`}>
          <ellipse cx="164" cy="138" rx="76" ry="20" fill={SHADOW} />
          {/* Gentle relaxed thumb */}
          <path
            d="M194 96 Q162 66 130 78 Q120 86 130 98 Q156 96 184 110 Z"
            fill={SKIN_SHADE}
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Relaxed fingers & palm */}
          <path
            d="M262 104 L196 96 Q156 90 120 102 Q108 110 118 122 L166 118 L112 128 Q102 136 114 146 L168 136 L124 150 Q116 158 128 164 L196 146 L260 152 Z"
            fill={SKIN}
            stroke={INK}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          {/* Sleeve cuff echoing Shot 1 */}
          <rect x="248" y="96" width="32" height="62" rx="6" fill={INK} stroke={INK} strokeWidth="4" />
          <line x1="254" y1="102" x2="254" y2="152" stroke={YELLOW} strokeWidth="4.5" strokeLinecap="round" />
        </g>

        {/* Right: Recharging muscle battery (yellow bars filling up, NO numbers) */}
        <g transform="translate(322, 14)">
          {/* Battery shadow */}
          <rect x="8" y="30" width="184" height="156" rx="22" fill={SHADOW} />
          {/* Battery terminal cap */}
          <rect x="66" y="6" width="60" height="22" rx="8" fill={INK} />
          {/* Battery shell */}
          <rect x="4" y="24" width="184" height="158" rx="22" fill={CARD} stroke={INK} strokeWidth="6" />

          {/* 4 yellow charging bars from bottom to top */}
          {[0, 1, 2, 3].map((bi) => {
            const fillOp = ip(chargeBars, bi, bi + 0.8, 0.14, 1);
            return (
              <rect
                key={bi}
                x="22"
                y={140 - bi * 32}
                width="148"
                height="24"
                rx="8"
                fill={YELLOW}
                stroke={INK}
                strokeWidth="3.5"
                opacity={fillOp}
              />
            );
          })}

          {/* Red muscle + yellow lightning badge on top-right of battery */}
          <circle cx="176" cy="34" r="27" fill={MUSCLE_RED} stroke={INK} strokeWidth="5" />
          <polygon points="178,16 164,36 175,36 168,52 188,30 177,30" fill={YELLOW} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />

          {/* Small label below battery with clear gap above cards */}
          <rect x="16" y="190" width="160" height="32" rx="10" fill={YELLOW} stroke={INK} strokeWidth="3.5" />
          <text x="96" y="212" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="18">
            PULIH KEMBALI
          </text>
        </g>
      </svg>

      {/* Card 1: RUSAK PERMANEN crossed out in red (y=466..556) */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 466,
          width: 528,
          height: 90,
          background: CARD,
          border: `5px solid ${INK}`,
          borderRadius: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          opacity: card1Op,
          boxShadow: '0 6px 0 rgba(26,26,30,0.2)',
        }}
      >
        <div
          style={{
            width: 50,
            height: 50,
            borderRadius: 25,
            background: RED,
            border: `4px solid ${INK}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 30,
            color: '#FFFFFF',
          }}
        >
          X
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 32, color: INK }}>RUSAK PERMANEN</div>

        {/* Animated red strikethrough strictly across the text + red X on right */}
        <svg width="528" height="90" viewBox="0 0 528 90" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <line
            x1="154"
            y1="44"
            x2={154 + strikeProg * 282}
            y2="44"
            stroke={RED}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1="454"
            y1="22"
            x2={454 + strikeProg * 40}
            y2={22 + strikeProg * 46}
            stroke={RED}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <line
            x1="494"
            y1="22"
            x2={494 - strikeProg * 40}
            y2={22 + strikeProg * 46}
            stroke={RED}
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Card 2: SINYAL LELAH with checkmark (y=576..672 — safely <= 708 at crane up!) */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 576,
          width: 528,
          height: 94,
          background: YELLOW,
          border: `5px solid ${INK}`,
          borderRadius: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          opacity: card2Op,
          transform: `scale(${0.92 + card2Op * 0.08})`,
          boxShadow: '0 6px 0 rgba(26,26,30,0.2)',
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            background: PEN_BLUE,
            border: `4px solid ${INK}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="30" height="30" viewBox="0 0 30 30">
            <path d="M6 16 L13 22 L24 8" fill="none" stroke={YELLOW} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 34, color: INK }}>SINYAL LELAH</div>
      </div>

      <Hud cam={cam}>
        <Title accent={YELLOW}>UMUMNYA SINYAL LELAH</Title>
        <Chip p={p} bg={YELLOW}>
          BUKAN RUSAK PERMANEN
        </Chip>
      </Hud>
    </>
  );
}

// Shot 9: Penutup biner - TIM MENULIS SANTAI vs TIM SEKUAT TENAGA + chip merah TULIS DI KOMENTAR! (p>0.45) + kertas & pena kecil di bawah agar loop mulus ke Shot 1
function Shot9({ p, cam }) {
  const pulse = 1 + 0.07 * Math.sin(p * Math.PI * 5);
  const ctaOp = ip(p, 0.45, 0.65, 0, 1);
  const penShake = Math.sin(p * Math.PI * 24) * 3;
  const loopGlide = ip(p, 0.55, 1, 0, 1);

  return (
    <>
      {/* Safe box Shot 9 (r 4->-4, s 1.08->0.98): x=95..625, y=215..755 */}
      {/* Left card: TIM MENULIS SANTAI */}
      <div
        style={{
          position: 'absolute',
          left: 100,
          top: 248,
          width: 246,
          height: 292,
          background: CARD,
          border: `5px solid ${INK}`,
          borderRadius: 22,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: 14,
          boxSizing: 'border-box',
          transform: 'rotate(-2deg)',
          boxShadow: '0 7px 0 rgba(26,26,30,0.2)',
        }}
      >
        <MiniPenSvg stressed={false} />
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 27, color: INK, lineHeight: 1.12 }}>
          TIM MENULIS
          <br />
          SANTAI
        </div>
      </div>

      {/* Right card: TIM SEKUAT TENAGA */}
      <div
        style={{
          position: 'absolute',
          left: 374,
          top: 248,
          width: 246,
          height: 292,
          background: YELLOW,
          border: `5px solid ${INK}`,
          borderRadius: 22,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: 14,
          boxSizing: 'border-box',
          transform: 'rotate(2deg)',
          boxShadow: '0 7px 0 rgba(26,26,30,0.2)',
        }}
      >
        <MiniPenSvg stressed={true} shake={penShake} />
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 27, color: INK, lineHeight: 1.12 }}>
          TIM SEKUAT
          <br />
          TENAGA
        </div>
      </div>

      {/* Center VS red badge */}
      <div
        style={{
          position: 'absolute',
          left: 322,
          top: 356,
          width: 76,
          height: 76,
          borderRadius: 38,
          background: RED,
          border: `5px solid ${INK}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 30,
          color: '#FFFFFF',
          transform: `scale(${pulse})`,
          boxShadow: '0 6px 0 rgba(26,26,30,0.26)',
        }}
      >
        VS
      </div>

      {/* Bottom Hook-echo composition: Small lined paper + blue pen for seamless loop back to Shot 1 */}
      <svg width="420" height="175" viewBox="0 0 420 175" style={{ position: 'absolute', left: 150, top: 568, overflow: 'visible' }}>
        <g transform={`translate(0, ${ip(loopGlide, 0, 1, 6, 0).toFixed(1)})`}>
          {/* Paper cast shadow */}
          <rect x="44" y="24" width="332" height="136" rx="16" fill={SHADOW} transform="rotate(-2 210 92)" />
          {/* Mini lined paper matching Shot 1 */}
          <g transform="rotate(-2 210 86)">
            <rect x="38" y="16" width="332" height="136" rx="16" fill={CARD} stroke={INK} strokeWidth="5" />
            <line x1="78" y1="21" x2="78" y2="147" stroke={PINK} strokeWidth="3" />
            {[50, 78, 106, 134].map((ly) => (
              <line key={ly} x1="78" y1={ly} x2="352" y2={ly} stroke={PAPER_LINE} strokeWidth="2.5" />
            ))}
            {/* Soft blue writing wave leading back to start */}
            <path
              d="M96 72 Q124 58 152 72 T208 70"
              fill="none"
              stroke={PEN_BLUE}
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
          {/* Small blue pen poised on paper */}
          <g transform={`translate(${(212 - loopGlide * 10).toFixed(1)}, 82) rotate(-26)`}>
            <ellipse cx="64" cy="24" rx="56" ry="7" fill={SHADOW} />
            <rect x="20" y="0" width="118" height="20" rx="10" fill={PEN_BLUE} stroke={INK} strokeWidth="4.5" />
            <rect x="32" y="3" width="30" height="14" rx="4" fill={PEN_DARK} />
            <polygon points="-2,10 22,1 22,19" fill={CARD} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <circle cx="0" cy="10" r="3" fill={INK} />
          </g>
        </g>
      </svg>

      <Hud cam={cam}>
        <Title>KAMU TIM YANG MANA?</Title>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 855,
            display: 'flex',
            justifyContent: 'center',
            opacity: ctaOp,
          }}
        >
          <div
            style={{
              background: RED,
              color: '#FFFFFF',
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: '9px 26px',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 28,
              boxShadow: '0 5px 0 rgba(26,26,30,0.28)',
            }}
          >
            TULIS DI KOMENTAR!
          </div>
        </div>
      </Hud>
    </>
  );
}

const SHOTS = [Shot1, Shot2, Shot3, Shot4, Shot5, Shot6, Shot7, Shot8, Shot9];

export const Full = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fontsReady = useFontsReady();
  const t = frame / fps;
  const dip = getDipOpacity(t);
  const shot = getActiveShot(t);
  const p = Math.min(1, Math.max(0, (t - CUTS[shot]) / (CUTS[shot + 1] - CUTS[shot])));
  const cam = camParams(shot, easeInOut(p));
  const Shot = SHOTS[shot];
  const theme = SHOT_THEMES[shot];
  const baseBg = theme === 'xray' ? XRAY_BG : theme === 'muscle' ? MUSCLE_DEEP : BG;

  if (!fontsReady) return <AbsoluteFill style={{ backgroundColor: BG }} />;

  return (
    <AbsoluteFill style={{ backgroundColor: baseBg }}>
      <Sound />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '0 0',
          transform: `translate(360px,640px) rotate(${cam.r}deg) scale(${cam.s}) translate(${-cam.fx}px,${-cam.fy}px)`,
        }}
      >
        <Bg theme={theme} cam={cam} />
        <Shot p={p} cam={cam} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 30, display: 'flex', justifyContent: 'center', gap: 6 }}>
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 56,
              height: 8,
              borderRadius: 4,
              background:
                i === shot
                  ? theme === 'muscle'
                    ? YELLOW
                    : RED
                  : theme === 'warm'
                    ? 'rgba(26,26,30,0.22)'
                    : 'rgba(255,255,255,0.28)',
            }}
          />
        ))}
      </div>
      <Captions dip={dip} />
      {dip > 0 && <div style={{ position: 'absolute', inset: 0, backgroundColor: baseBg, opacity: dip, pointerEvents: 'none' }} />}
    </AbsoluteFill>
  );
};
