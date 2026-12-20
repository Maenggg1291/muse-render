import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_voynich';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep29 THE UNREAD BOOK — The Voynich Manuscript (81.5s, 2445 frames @30fps)
// Night File 2.5D parallax edition: deep blue-teal library night, parchment cream/gold/candle amber,
// red archive accents, layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// slow sin motion only (zero flicker), overlapping crossfades (never a black frame).
// Beats (frames):
//   1 Hook (0.0 - 7.7s):             0 - 230
//   2 Codex (7.2 - 24.0s):         215 - 720
//   3 Script (23.5 - 36.0s):       705 - 1080
//   4 Owners (35.5 - 49.3s):      1065 - 1480
//   5 Codebreakers (48.8 - 66.0s):1465 - 1980
//   6 Hypotheses (65.5 - 73.3s):  1965 - 2200
//   7 Archive Notes (72.8 - 77.7):2185 - 2330
//   8 End Card (77.2 - 81.5s):    2315 - 2445

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const PARCHMENT = '#e6d5b3';
const INK = '#2b1f14';
const GOLD = '#ffd21f';
const AMBER = '#ffae42';
const TEAL = '#3fa3b8';
const MONO = 'Courier New, monospace';

const DEPTH = {
  FAR: 0.15,
  MID: 0.45,
  MAIN_BACK: 0.84,
  MAIN: 1.0,
  MAIN_FRONT: 1.16,
  FG: 1.72,
  FG_FOG: 1.95,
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

// Shared SVG defs mounted once at composition root so IDs never collide during crossfades
const SharedDefs = () => (
  <svg
    width={1}
    height={1}
    style={{position: 'absolute', left: -10, top: -10, pointerEvents: 'none'}}
  >
    <defs>
      {/* Deep blue-teal night sky seen through the library window */}
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#020710" />
        <stop offset="38%" stopColor="#061626" />
        <stop offset="72%" stopColor="#0c283d" />
        <stop offset="100%" stopColor="#163e54" />
      </linearGradient>
      {/* Deep midnight sky for archive / codebreaking */}
      <linearGradient id="nfDeepNightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02050c" />
        <stop offset="50%" stopColor="#061221" />
        <stop offset="100%" stopColor="#0f2438" />
      </linearGradient>
      {/* Dark blue-teal oak library wall */}
      <linearGradient id="nfLibWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#040b15" />
        <stop offset="48%" stopColor="#091a2a" />
        <stop offset="100%" stopColor="#040b14" />
      </linearGradient>
      {/* Archive wall background */}
      <linearGradient id="nfWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#091524" />
        <stop offset="55%" stopColor="#0d1f33" />
        <stop offset="100%" stopColor="#060d18" />
      </linearGradient>
      {/* Study desk timber surface */}
      <linearGradient id="nfDeskGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1b1a22" />
        <stop offset="28%" stopColor="#13141c" />
        <stop offset="100%" stopColor="#060910" />
      </linearGradient>
      {/* Aged medieval parchment page */}
      <linearGradient id="nfParchmentL" x1="0" y1="0" x2="1" y2="0.15">
        <stop offset="0%" stopColor="#e5d3ad" />
        <stop offset="72%" stopColor="#f2e6ca" />
        <stop offset="100%" stopColor="#bda47a" />
      </linearGradient>
      <linearGradient id="nfParchmentR" x1="0" y1="0.15" x2="1" y2="0">
        <stop offset="0%" stopColor="#bda47a" />
        <stop offset="28%" stopColor="#f3e8cf" />
        <stop offset="100%" stopColor="#dfd0ac" />
      </linearGradient>
      {/* Leather codex binding */}
      <linearGradient id="nfLeather" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3b261a" />
        <stop offset="50%" stopColor="#261710" />
        <stop offset="100%" stopColor="#160d09" />
      </linearGradient>
      {/* Brass metal for cipher wheels / astrolabe / magnifier */}
      <linearGradient id="nfBrass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffe28a" />
        <stop offset="48%" stopColor="#c79538" />
        <stop offset="100%" stopColor="#6b4b18" />
      </linearGradient>
      {/* Moonlight beam through tall gothic library window */}
      <linearGradient id="nfMoonBeam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#77c3db" stopOpacity="0.22" />
        <stop offset="55%" stopColor="#3fa3b8" stopOpacity="0.09" />
        <stop offset="100%" stopColor="#0b2033" stopOpacity="0" />
      </linearGradient>
      {/* Soft dust / mist band crossing in front */}
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#7bb0c4" stopOpacity="0" />
        <stop offset="28%" stopColor="#b8d6e0" stopOpacity="0.62" />
        <stop offset="72%" stopColor="#e6cfa3" stopOpacity="0.48" />
        <stop offset="100%" stopColor="#7bb0c4" stopOpacity="0" />
      </linearGradient>
      {/* Drawer glow */}
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.86" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Warm candle amber radial glow (slow smooth pulse only) */}
      <radialGradient id="nfCandleGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.92" />
        <stop offset="24%" stopColor="#ffc857" stopOpacity="0.56" />
        <stop offset="56%" stopColor="#e08826" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#7a3e0a" stopOpacity="0" />
      </radialGradient>
      {/* Luminous codex aura */}
      <radialGradient id="nfCodexAura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff2bf" stopOpacity="0.64" />
        <stop offset="35%" stopColor="#ffd21f" stopOpacity="0.28" />
        <stop offset="70%" stopColor="#3fa3b8" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#0c283d" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e3f3ff" stopOpacity="0.48" />
        <stop offset="42%" stopColor="#7cb4cc" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#4c849e" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.38" />
        <stop offset="52%" stopColor="#ffaa3b" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.66" />
      </radialGradient>
      <filter id="nfFgBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.4" />
      </filter>
      <filter id="nfFogSoft" x="-20%" y="-45%" width="140%" height="190%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  </svg>
);

// Slow-pulsing candle on brass candlestick — smooth sin motion ONLY, zero flicker
const LibraryCandle = ({x, y, s = 1, frame = 0, phase = 0, h = 66}) => {
  const pulse = 1 + Math.sin(frame * 0.042 + phase) * 0.065;
  const sway = Math.sin(frame * 0.032 + phase) * 1.4;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Ambient candle amber glow */}
      <circle cx={0} cy={-h - 24} r={118 * pulse} fill="url(#nfCandleGlow)" opacity={0.82} />
      {/* Brass candlestick base */}
      <ellipse cx={0} cy={4} rx={28} ry={8} fill="#4d3719" stroke="#997236" strokeWidth={1.6} />
      <path d="M-12,2 L-6,-18 L6,-18 L12,2 Z" fill="url(#nfBrass)" />
      <ellipse cx={0} cy={-18} rx={16} ry={5} fill="#8a652d" stroke="#d4a650" strokeWidth={1.3} />
      {/* Cream wax pillar with gentle wax drip */}
      <rect x={-11} y={-h - 16} width={22} height={h} rx={3} fill="#e8dcc4" stroke="#b39f7d" strokeWidth={1.4} />
      <path d={`M-9,${-h - 14} Q-6,${-h + 2} -4,${-h - 10} Q-1,${-h + 10} 2,${-h - 12}`} fill="#f5ecd8" opacity={0.85} />
      {/* Wick */}
      <line x1={0} y1={-h - 16} x2={0} y2={-h - 22} stroke="#2e2118" strokeWidth={2} />
      {/* Calm glowing flame (smooth slow breathe) */}
      <g transform={`translate(${sway},${-h - 22}) scale(${pulse * 0.96},${pulse})`}>
        <path d="M0,2 C-10,-8 -8,-24 0,-34 C8,-24 10,-8 0,2 Z" fill={AMBER} opacity={0.92} />
        <path d="M0,0 C-6,-7 -4,-18 0,-26 C4,-18 6,-7 0,0 Z" fill="#ffe68c" />
        <ellipse cx={0} cy={-8} rx={2.8} ry={6} fill="#ffffff" opacity={0.92} />
      </g>
    </g>
  );
};

// Rolled parchment scroll prop
const ParchmentScroll = ({x, y, rot = 0, w = 132, s = 1}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <ellipse cx={0} cy={14} rx={w * 0.52} ry={8} fill="#02050a" opacity={0.55} />
    <rect x={-w / 2} y={-13} width={w} height={26} rx={10} fill={PARCHMENT} stroke="#8c734e" strokeWidth={2} />
    <ellipse cx={-w / 2 + 4} cy={0} rx={7} ry={13} fill="#c9b289" stroke="#7d6442" strokeWidth={1.8} />
    <ellipse cx={-w / 2 + 4} cy={0} rx={3} ry={6} fill="#5e492e" />
    <ellipse cx={w / 2 - 4} cy={0} rx={7} ry={13} fill="#d6c29c" stroke="#7d6442" strokeWidth={1.8} />
    {/* Crimson ribbon tie */}
    <rect x={-7} y={-14} width={14} height={28} rx={2} fill="#8a1a26" stroke="#c93846" strokeWidth={1.2} />
  </g>
);

// Procedural Voynichese-style calligraphic script line (unknown curved EVA-inspired glyphs)
const VoynichScriptLine = ({x = 0, y = 0, len = 130, seed = 1, stroke = '#473320', strokeWidth = 1.7, opacity = 0.85}) => {
  const count = Math.max(4, Math.floor(len / 13));
  return (
    <g transform={`translate(${x},${y})`} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
      {Array.from({length: count}).map((_, i) => {
        const gx = i * 13 + (rnd(i, seed) - 0.5) * 2;
        const kind = Math.floor(rnd(i, seed + 17) * 6);
        if (kind === 0) {
          // Tall Voynich gallows glyph
          return <path key={i} d={`M${gx},5 L${gx},-6 C${gx},-9 ${gx + 7},-9 ${gx + 7},-5 L${gx + 7},5 M${gx - 2},-2 L${gx + 9},-2`} />;
        }
        if (kind === 1) {
          // Looped '4'-like initial glyph
          return <path key={i} d={`M${gx + 2},-5 C${gx - 2},-2 ${gx - 1},3 ${gx + 5},2 M${gx + 6},-4 L${gx + 4},6`} />;
        }
        if (kind === 2) {
          // Open 'o' + curved descender
          return <path key={i} d={`M${gx + 1},1 A3.5,3.5 0 1 1 ${gx + 8},1 A3.5,3.5 0 1 1 ${gx + 1},1 M${gx + 8},1 Q${gx + 10},6 ${gx + 6},8`} />;
        }
        if (kind === 3) {
          // Double bench 'ch' arch
          return <path key={i} d={`M${gx},4 C${gx + 1},-2 ${gx + 4},-2 ${gx + 5},4 C${gx + 6},-2 ${gx + 9},-2 ${gx + 10},4`} />;
        }
        if (kind === 4) {
          // Final flourish '9' glyph
          return <path key={i} d={`M${gx + 6},0 A3,3 0 1 0 ${gx + 1},0 C${gx + 1},3 ${gx + 6},3 ${gx + 6},0 L${gx + 4},8`} />;
        }
        // Space or short crescent stroke
        return <path key={i} d={`M${gx + 2},-1 Q${gx + 5},4 ${gx + 9},-1`} />;
      })}
    </g>
  );
};

// Strange unidentifiable Voynich botanical plant drawing
const StrangePlant = ({x = 0, y = 0, s = 1, flip = false}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    {/* Twisted surreal roots */}
    <g fill="none" stroke="#5c4329" strokeWidth={2.4} strokeLinecap="round">
      <path d="M0,48 C-14,68 -36,72 -46,88" />
      <path d="M-4,50 C-10,74 -20,86 -16,104" />
      <path d="M4,50 C14,72 30,78 42,96" />
      <path d="M0,52 C4,74 14,88 8,106" />
      <ellipse cx={0} cy={48} rx={18} ry={10} fill="#9e7f52" fillOpacity={0.55} stroke="#5c4329" strokeWidth={2} />
    </g>
    {/* Winding stem */}
    <path d="M0,44 C-14,12 16,-24 0,-64" fill="none" stroke="#35574a" strokeWidth={4} strokeLinecap="round" />
    {/* Odd serrated teal-green leaves */}
    <path d="M-3,16 C-34,12 -52,-8 -42,-24 C-26,-16 -14,-4 -4,4 Z" fill="#2d6666" fillOpacity={0.78} stroke="#2a1f16" strokeWidth={1.8} />
    <path d="M3,-4 C36,-10 54,-30 40,-44 C24,-34 14,-20 4,-12 Z" fill="#3a7a75" fillOpacity={0.76} stroke="#2a1f16" strokeWidth={1.8} />
    <path d="M-4,-28 C-30,-38 -42,-58 -26,-68 C-14,-56 -8,-44 -2,-34 Z" fill="#2d6666" fillOpacity={0.72} stroke="#2a1f16" strokeWidth={1.6} />
    {/* Alien star-blossom crown + dangling amber pods */}
    <g transform="translate(0,-72)">
      <circle r={18} fill="#c48a33" fillOpacity={0.74} stroke="#382515" strokeWidth={1.8} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <ellipse
          key={deg}
          cx={0}
          cy={-26}
          rx={6}
          ry={14}
          transform={`rotate(${deg})`}
          fill="#d9a54c"
          fillOpacity={0.78}
          stroke="#382515"
          strokeWidth={1.5}
        />
      ))}
      <circle r={8} fill="#1d4d5c" stroke="#2e1f14" strokeWidth={1.6} />
      <circle r={3} fill={GOLD} />
    </g>
    {/* Dangling bulb pods */}
    <path d="M-36,-10 Q-44,6 -38,20" fill="none" stroke="#473320" strokeWidth={1.5} />
    <circle cx={-38} cy={24} r={6} fill="#c78d3a" stroke="#382515" strokeWidth={1.5} />
    <path d="M36,-28 Q46,-10 40,6" fill="none" stroke="#473320" strokeWidth={1.5} />
    <circle cx={40} cy={10} r={5.5} fill="#c78d3a" stroke="#382515" strokeWidth={1.5} />
  </g>
);

// Rotating Voynich Zodiac & Astronomical Wheel
const ZodiacWheel = ({x = 0, y = 0, r = 110, frame = 0, speed = 0.14, opacity = 1}) => {
  const rot = frame * speed;
  const revRot = -frame * speed * 0.65;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {/* Outer parchment-gold ring */}
      <g transform={`rotate(${rot})`}>
        <circle r={r} fill="#102536" fillOpacity={0.42} stroke="#c79e4a" strokeWidth={3} />
        <circle r={r * 0.84} fill="none" stroke="#d9b76c" strokeWidth={2} />
        <circle r={r * 0.64} fill="none" stroke="#9ec4d4" strokeWidth={1.6} strokeDasharray="6 4" />
        {/* 12 Zodiac sectors */}
        {Array.from({length: 12}).map((_, i) => {
          const ang = (i * 30 * Math.PI) / 180;
          const x1 = Math.cos(ang) * r * 0.44;
          const y1 = Math.sin(ang) * r * 0.44;
          const x2 = Math.cos(ang) * r;
          const y2 = Math.sin(ang) * r;
          const mx = Math.cos(ang + 0.26) * r * 0.74;
          const my = Math.sin(ang + 0.26) * r * 0.74;
          const ox = Math.cos(ang + 0.26) * r * 0.92;
          const oy = Math.sin(ang + 0.26) * r * 0.92;
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#bfa063" strokeWidth={1.4} opacity={0.82} />
              <circle cx={mx} cy={my} r={r * 0.045} fill={i % 2 === 0 ? GOLD : '#7cc8db'} opacity={0.85} />
              <path
                d={`M${ox - 4},${oy + 2} Q${ox},${oy - 5} ${ox + 4},${oy + 2}`}
                fill="none"
                stroke={CREAM}
                strokeWidth={1.6}
                opacity={0.78}
              />
            </g>
          );
        })}
      </g>
      {/* Inner counter-rotating celestial dial */}
      <g transform={`rotate(${revRot})`}>
        <circle r={r * 0.44} fill="#0c2438" stroke={GOLD} strokeWidth={2.4} />
        <circle r={r * 0.34} fill="none" stroke="#68b6cc" strokeWidth={1.4} strokeDasharray="4 4" />
        {/* Sunburst rays */}
        {Array.from({length: 16}).map((_, i) => (
          <line
            key={i}
            x1={0}
            y1={-r * 0.16}
            x2={0}
            y2={-r * 0.32}
            transform={`rotate(${i * 22.5})`}
            stroke={GOLD}
            strokeWidth={1.5}
            opacity={0.8}
          />
        ))}
        {/* Sun & Crescent Moon core */}
        <circle cx={-r * 0.04} cy={0} r={r * 0.15} fill={GOLD} opacity={0.9} />
        <circle cx={r * 0.06} cy={-r * 0.03} r={r * 0.12} fill="#0c2438" />
        <circle cx={r * 0.15} cy={-r * 0.12} r={2.5} fill="#ffffff" />
      </g>
    </g>
  );
};

// Detailed Open Voynich Codex on dark library desk (unknown script + strange plant + zodiac wheel)
const OpenCodex = ({x = 360, y = 780, s = 1, frame = 0, glow = 0.85}) => {
  const pulse = 1 + Math.sin(frame * 0.044) * 0.06;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Soft mystical glow rising from the open codex */}
      <ellipse cx={0} cy={-48} rx={270 * pulse} ry={145 * pulse} fill="url(#nfCodexAura)" opacity={glow} />

      {/* Drop shadow on oak desk */}
      <ellipse cx={0} cy={88} rx={268} ry={34} fill="#02050a" opacity={0.82} />

      {/* Heavy leather book cover */}
      <path
        d="M-246,-78 L-10,-62 L10,-62 L246,-78 L272,72 L14,88 L-14,88 L-272,72 Z"
        fill="url(#nfLeather)"
        stroke="#5c3d28"
        strokeWidth={3.5}
      />
      {/* Brass corner clasps */}
      <polygon points="-246,-78 -220,-76 -232,-54 -250,-56" fill="url(#nfBrass)" />
      <polygon points="246,-78 220,-76 232,-54 250,-56" fill="url(#nfBrass)" />
      <polygon points="-272,72 -240,74 -248,50 -268,48" fill="url(#nfBrass)" />
      <polygon points="272,72 240,74 248,50 268,48" fill="url(#nfBrass)" />

      {/* Stacked parchment thickness edges */}
      <path d="M-256,64 L-12,78 L12,78 L256,64 L252,50 L12,64 L-12,64 L-252,50 Z" fill="#bfa67d" stroke="#786140" strokeWidth={1.6} />

      {/* Left open parchment folio */}
      <path
        d="M-234,-86 Q-120,-104 -4,-66 L-4,66 Q-126,46 -250,56 Z"
        fill="url(#nfParchmentL)"
        stroke="#8f754d"
        strokeWidth={2.2}
      />
      {/* Right open parchment folio */}
      <path
        d="M4,-66 Q120,-104 234,-86 L250,56 Q126,46 4,66 Z"
        fill="url(#nfParchmentR)"
        stroke="#8f754d"
        strokeWidth={2.2}
      />
      {/* Center spine crease */}
      <line x1={0} y1={-66} x2={0} y2={76} stroke="#5e492e" strokeWidth={3.5} opacity={0.75} />

      {/* Left page: Strange botanical plant + Voynichese script lines */}
      <g transform="translate(-142,-16) rotate(-3)">
        <StrangePlant x={-12} y={8} s={0.58} />
        <VoynichScriptLine x={28} y={-50} len={80} seed={11} strokeWidth={1.5} />
        <VoynichScriptLine x={28} y={-32} len={82} seed={23} strokeWidth={1.5} />
        <VoynichScriptLine x={28} y={-14} len={76} seed={31} strokeWidth={1.5} />
        <VoynichScriptLine x={26} y={4} len={80} seed={43} strokeWidth={1.5} />
      </g>

      {/* Right page: Rotating celestial zodiac wheel + Voynichese paragraphs */}
      <g transform="translate(122,-18) rotate(3)">
        <ZodiacWheel x={4} y={-14} r={46} frame={frame} speed={0.14} opacity={0.92} />
        <VoynichScriptLine x={-82} y={44} len={168} seed={57} strokeWidth={1.5} />
        <VoynichScriptLine x={-82} y={60} len={156} seed={67} strokeWidth={1.5} />
      </g>

      {/* Crimson silk bookmark ribbon */}
      <path d="M2,64 L18,108 L6,102 L-2,114 L-6,64 Z" fill="#991b27" stroke="#d44250" strokeWidth={1.2} />
    </g>
  );
};

// FAR LAYER (0.15x): Dark library night — towering antique bookshelves + tall arched window showing moonlit blue-teal night sky
const FarLibraryLayer = ({
  cam,
  frame,
  windowX = 535,
  windowY = 250,
  moonOffsetX = 28,
  moonOffsetY = -58,
  mode = 'library', // 'library' | 'night'
  showShelves = true,
}) => {
  const cloudDrift = ((frame * 0.22) % 340) - 170;
  const skyGrad = mode === 'night' ? 'url(#nfDeepNightSky)' : 'url(#nfSky)';

  // Deterministic book row helper on far bookshelves
  const shelfCols = [-220, -40, 140, 320, 680, 860];
  const bookColors = ['#112536', '#1b2b38', '#261d1c', '#18303d', '#2b2419', '#0e1d2b'];

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      {/* Overscanned dark library wall */}
      <rect x={-280} y={-220} width={1280} height={1720} fill="url(#nfLibWall)" />

      {/* Tall Gothic Arched Library Window showing deep blue-teal moonlit sky */}
      <g transform={`translate(${windowX},${windowY})`}>
        {/* Soft exterior night sky clipped visually by frame */}
        <path
          d="M-124,250 L-124,-100 A124,124 0 0 1 124,-100 L124,250 Z"
          fill={skyGrad}
        />
        {/* Static night stars outside window (zero flicker) */}
        <g opacity={0.84}>
          {Array.from({length: 34}).map((_, i) => {
            const sx = -104 + rnd(i, 41) * 208;
            const sy = -188 + rnd(i, 42) * 320;
            const r = 0.8 + rnd(i, 43) * 1.3;
            return <circle key={i} cx={sx} cy={sy} r={r} fill="#d6f0ff" opacity={0.3 + rnd(i, 44) * 0.6} />;
          })}
        </g>
        {/* Glowing moon */}
        <g transform={`translate(${moonOffsetX},${moonOffsetY})`}>
          <circle r={92} fill="url(#nfMoonHalo)" opacity={0.9} />
          <circle r={31} fill="#e2eff7" opacity={0.86} />
          <circle cx={-7} cy={-5} r={7} fill="#adc7d6" opacity={0.32} />
          <circle cx={8} cy={6} r={5} fill="#adc7d6" opacity={0.26} />
        </g>
        {/* Slow drifting night cloud silhouette across window */}
        <path
          d={`M${cloudDrift - 90},45 Q${cloudDrift - 30},16 ${cloudDrift + 35},32 Q${cloudDrift + 90},18 ${cloudDrift + 125},52 L${cloudDrift - 110},52 Z`}
          fill="#0c2436"
          opacity={0.55}
        />
        {/* Window leaded muntin bars & gothic arch */}
        <path
          d="M-124,250 L-124,-100 A124,124 0 0 1 124,-100 L124,250 Z"
          fill="none"
          stroke="#193347"
          strokeWidth={12}
        />
        <line x1={0} y1={-224} x2={0} y2={250} stroke="#162e40" strokeWidth={7} />
        <line x1={-124} y1={-40} x2={124} y2={-40} stroke="#162e40" strokeWidth={6} />
        <line x1={-124} y1={65} x2={124} y2={65} stroke="#162e40" strokeWidth={6} />
        <line x1={-124} y1={165} x2={124} y2={165} stroke="#162e40" strokeWidth={6} />
        {/* Stone window sill */}
        <rect x={-140} y={246} width={280} height={18} rx={3} fill="#142b3d" stroke="#2f5670" strokeWidth={2} />
        {/* Moonlight shaft spilling diagonally into library */}
        <polygon points="-118,264 118,264 -180,820 -460,820" fill="url(#nfMoonBeam)" opacity={0.72} />
      </g>

      {/* Towering dark antique library bookshelves */}
      {showShelves && (
        <g opacity={0.92}>
          {shelfCols.map((cx, colIdx) => {
            // Leave room where the arched window sits
            if (Math.abs(cx + 80 - windowX) < 165) return null;
            return (
              <g key={colIdx} transform={`translate(${cx},-80)`}>
                <rect x={0} y={0} width={166} height={960} fill="#07131f" stroke="#183247" strokeWidth={3} />
                {[0, 1, 2, 3, 4, 5].map((row) => {
                  const ry = 42 + row * 144;
                  return (
                    <g key={row}>
                      <rect x={8} y={ry + 112} width={150} height={12} fill="#122638" stroke="#24445c" strokeWidth={1.4} />
                      {Array.from({length: 7}).map((_, b) => {
                        const bw = 16 + Math.floor(rnd(colIdx * 31 + row * 7 + b, 5) * 6);
                        const bh = 80 + Math.floor(rnd(colIdx * 19 + row * 11 + b, 6) * 28);
                        const bx = 12 + b * 20;
                        const fill = bookColors[(colIdx + row + b) % bookColors.length];
                        return (
                          <g key={b}>
                            <rect
                              x={bx}
                              y={ry + 112 - bh}
                              width={bw}
                              height={bh}
                              rx={1.5}
                              fill={fill}
                              stroke="#26455c"
                              strokeWidth={1}
                            />
                            {/* Subtle gold gilt band on spine */}
                            {(b + row) % 2 === 0 && (
                              <line
                                x1={bx + 2}
                                y1={ry + 112 - bh + 18}
                                x2={bx + bw - 2}
                                y2={ry + 112 - bh + 18}
                                stroke="#9e7d3b"
                                strokeWidth={1.6}
                                opacity={0.55}
                              />
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      )}
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Study desk, warm candles (slow pulse), rolled scrolls, stacked leather books
const MidLibraryLayer = ({
  cam,
  frame,
  deskY = 775,
  showCandles = true,
  showScrolls = true,
  showArmillary = false,
}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.MID}>
    {/* Back library wainscoting shadow */}
    <rect x={-320} y={deskY - 26} width={1380} height={36} fill="#0c1c2b" stroke="#224157" strokeWidth={2} />

    {/* Stacked antique leather volumes on left & right of desk */}
    <g transform={`translate(28,${deskY - 10})`}>
      <rect x={-68} y={-24} width={136} height={24} rx={3} fill="#261914" stroke="#5e4332" strokeWidth={2} />
      <rect x={-58} y={-44} width={118} height={20} rx={3} fill="#142938" stroke="#38627a" strokeWidth={1.8} />
      <rect x={-46} y={-60} width={96} height={16} rx={2} fill="#362417" stroke="#8c693a" strokeWidth={1.6} />
    </g>

    <g transform={`translate(692,${deskY - 10})`}>
      <rect x={-72} y={-26} width={144} height={26} rx={3} fill="#172c3b" stroke="#365c75" strokeWidth={2} />
      <rect x={-58} y={-46} width={116} height={20} rx={3} fill="#2d1d17" stroke="#6e4d37" strokeWidth={1.8} />
    </g>

    {/* Brass armillary sphere (used in Prague alchemist / codex beats) */}
    {showArmillary && (
      <g transform={`translate(625,${deskY - 94})`}>
        <ellipse cx={0} cy={82} rx={34} ry={9} fill="#5e431c" stroke="#b88c3e" strokeWidth={2} />
        <rect x={-5} y={42} width={10} height={42} fill="url(#nfBrass)" />
        <g transform={`rotate(${frame * 0.12})`}>
          <circle r={46} fill="none" stroke="url(#nfBrass)" strokeWidth={4} />
          <ellipse rx={46} ry={18} fill="none" stroke="#d4a650" strokeWidth={2.5} transform="rotate(-24)" />
          <ellipse rx={18} ry={46} fill="none" stroke="#b88c3e" strokeWidth={2.2} transform="rotate(18)" />
          <circle r={9} fill={TEAL} stroke={GOLD} strokeWidth={2} />
        </g>
      </g>
    )}

    {/* Wide wooden library desk top */}
    <path
      d={`M-340,${deskY} L1060,${deskY} L1120,1480 L-400,1480 Z`}
      fill="url(#nfDeskGrad)"
      stroke="#364f61"
      strokeWidth={3}
    />
    {/* Subtle desk plank bevel lines */}
    <line x1={-340} y1={deskY + 18} x2={1060} y2={deskY + 18} stroke="#233747" strokeWidth={1.6} opacity={0.6} />
    <line x1={-340} y1={deskY + 145} x2={1060} y2={deskY + 145} stroke="#192836" strokeWidth={1.5} opacity={0.45} />

    {/* Rolled scrolls resting on the desk */}
    {showScrolls && (
      <g>
        <ParchmentScroll x={198} y={deskY + 34} rot={-6} w={132} s={0.92} />
        <ParchmentScroll x={534} y={deskY + 26} rot={8} w={122} s={0.86} />
      </g>
    )}

    {/* Softly glowing library candles on desk */}
    {showCandles && (
      <g>
        <LibraryCandle x={102} y={deskY + 14} s={0.94} frame={frame} phase={0.4} h={64} />
        <LibraryCandle x={622} y={deskY + 20} s={0.84} frame={frame} phase={2.1} h={52} />
      </g>
    )}
  </ParallaxLayer>
);

// FOREGROUND LAYER (1.72x blurred foreground pages/magnifier/arches + 1.95x dust & mist crossing in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'codex', // 'codex' | 'desk' | 'archive'
  fogOpacity = 0.24,
  fogY = 815,
}) => {
  const fogX1 = -340 + ((frame * 1.15) % 1560);
  const fogX2 = -340 + ((frame * 0.78 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 0.94 + 420) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.92}>
          {mode === 'codex' && (
            <g>
              {/* Dark arched library canopy framing upper corners */}
              <path d="M-280,-120 L168,-120 Q74,46 -62,126 L-280,164 Z" fill="#02060d" opacity={0.86} />
              <path d="M1000,-120 L552,-120 Q646,44 782,124 L1000,162 Z" fill="#02060d" opacity={0.86} />
              {/* Blurred loose parchment page corner bottom-left */}
              <path
                d="M-260,1440 L-220,1045 L95,1125 L165,1460 Z"
                fill="#c2ae88"
                opacity={0.34}
              />
              <path d="M-320,1500 L-320,1065 Q-110,1010 115,1125 L175,1500 Z" fill="#02060d" opacity={0.88} />
              {/* Blurred antique brass magnifying glass silhouette bottom-right */}
              <g transform="translate(658,1138) rotate(-26)">
                <rect x={-16} y={76} width={32} height={190} rx={12} fill="#1f140d" />
                <circle cx={0} cy={0} r={86} fill="#3fa3b8" fillOpacity={0.14} stroke="#8c692e" strokeWidth={16} />
              </g>
              <path d="M1040,1500 L1040,1055 Q830,1010 615,1130 L555,1500 Z" fill="#02060d" opacity={0.82} />
            </g>
          )}
          {mode === 'desk' && (
            <g>
              {/* Side dark oak library pillars */}
              <rect x={-310} y={-120} width={238} height={1580} fill="#02060d" opacity={0.82} />
              <rect x={792} y={-120} width={238} height={1580} fill="#02060d" opacity={0.82} />
              {/* Blurred foreground scrolled parchment edges */}
              <path d="M-320,1500 L-320,1080 L155,1140 L205,1500 Z" fill="#02060d" />
              <path d="M1040,1500 L1040,1070 L565,1140 L515,1500 Z" fill="#02060d" />
            </g>
          )}
          {mode === 'archive' && (
            <g>
              <rect x={-310} y={-120} width={255} height={1580} fill="#02060d" opacity={0.86} />
              <rect x={775} y={-120} width={255} height={1580} fill="#02060d" opacity={0.86} />
              <path d="M-320,1500 L-320,1075 L185,1140 L235,1500 Z" fill="#02060d" />
              <path d="M1040,1500 L1040,1070 L540,1140 L485,1500 Z" fill="#02060d" />
            </g>
          )}
        </g>
      </ParallaxLayer>

      {/* Atmospheric library mist & drifting golden dust motes crossing in front (1.95x depth) */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        {fogOpacity > 0.01 && (
          <g filter="url(#nfFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={350} ry={46} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={350} ry={46} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 120} rx={390} ry={54} fill="url(#nfFogBand)" opacity={fogOpacity * 0.78} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 120} rx={390} ry={54} fill="url(#nfFogBand)" opacity={fogOpacity * 0.78} />
            <ellipse cx={fogX3} cy={fogY - 102} rx={270} ry={34} fill="url(#nfFogBand)" opacity={fogOpacity * 0.54} />
          </g>
        )}
        {/* Slow-drifting illuminated dust motes (smooth sin drift, zero flicker) */}
        <g>
          {Array.from({length: 22}).map((_, i) => {
            const dx = ((rnd(i, 71) * 980 - 130 + frame * (0.35 + rnd(i, 72) * 0.45)) % 980) - 130;
            const dy = rnd(i, 73) * 1120 + 80 + Math.sin(frame * 0.03 + i * 1.4) * 18;
            const dr = 1.4 + rnd(i, 74) * 2.1;
            const op = 0.22 + (0.22 * (0.5 + 0.5 * Math.sin(frame * 0.04 + i)));
            return (
              <circle
                key={i}
                cx={dx}
                cy={dy}
                r={dr}
                fill={i % 3 === 0 ? '#ffe599' : '#c8e6f2'}
                opacity={op}
              />
            );
          })}
        </g>
      </ParallaxLayer>
    </>
  );
};

// Monospace Night File DateStamp (reused verbatim from Reference)
const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={30} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={136} fontSize={22} fill="#9ec2d4" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={154} x2={348} y2={154} stroke={RED} strokeWidth={4} />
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
    stroke="#040812"
    strokeWidth={6}
    opacity={opacity}
    style={{paintOrder: 'stroke'}}
  >
    {text}
  </text>
);

const Grain = ({frame}) => (
  <g fill="#ffffff">
    {Array.from({length: 64}).map((_, i) => {
      const x = (i * 173 + frame * 37) % 720;
      const y = (i * 311 + frame * 53) % 1280;
      return <circle key={i} cx={x} cy={y} r={1.25} opacity={0.04 + ((i * 7) % 4) * 0.014} />;
    })}
    <rect width={720} height={1280} fill="url(#nfVig)" />
  </g>
);

// ============================================================================
// BEAT 1 (0 - 7.7s | frames 0 - 230): HOOK
// Dark library, open codex glowing, THE UNREAD BOOK big title,
// card MS 408 / BEINECKE LIBRARY.
// Camera: Left-to-right pan (-52 -> +52), gentle upward tilt (+18 -> -16), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [218, 230], [1, 0], clamp);
  const cam = makeCam(frame, 0, 230, -52, 52, 18, -16, -0.02, 0.09);

  const titleIn = interpolate(frame, [8, 34], [0, 1], clamp);
  const titleScale = interpolate(frame, [8, 38], [1.14, 1], clamp);
  const subIn = interpolate(frame, [34, 60], [0, 1], clamp);
  const cardIn = interpolate(frame, [52, 82], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={545} windowY={240} moonOffsetX={24} moonOffsetY={-60} />
        <MidLibraryLayer cam={cam} frame={frame} deskY={775} showCandles showScrolls showArmillary />

        {/* Main layer (1.0x): Open glowing Voynich Codex on desk */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <OpenCodex x={360} y={810} s={1.06} frame={frame} glow={0.95} />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="codex" fogOpacity={0.26} fogY={820} />

        <DateStamp line1="YALE UNIVERSITY" line2="RARE BOOK & MANUSCRIPT VAULT" />

        {/* Big Title: THE UNREAD BOOK */}
        <g transform={`translate(360,280) scale(${titleScale}) translate(-360,-280)`} opacity={titleIn}>
          <text
            x={360}
            y={278}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={60}
            letterSpacing={2}
            fill={GOLD}
            stroke="#040812"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE UNREAD BOOK
          </text>
        </g>
        <text
          x={360}
          y={328}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={22}
          letterSpacing={3}
          fill={CREAM}
          opacity={subIn}
        >
          THE VOYNICH MANUSCRIPT
        </text>

        {/* Archival Catalog Card: MS 408 / BEINECKE LIBRARY */}
        <g transform={`translate(360,${466 + floatY}) rotate(-1.2)`} opacity={cardIn}>
          <rect x={-248} y={-82} width={508} height={172} rx={10} fill="#02060d" opacity={0.8} />
          <rect x={-254} y={-88} width={508} height={172} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4.5} />
          <rect x={-254} y={-88} width={508} height={42} rx={4} fill="#102030" />
          <text x={0} y={-60} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={GOLD} letterSpacing={2.5}>
            CATALOG RECORD • HELD SINCE 1969
          </text>
          <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={54} fill={RED} letterSpacing={4}>
            MS 408
          </text>
          <line x1={-198} y1={28} x2={198} y2={28} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={62} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={23} fill="#142333" letterSpacing={3}>
            BEINECKE LIBRARY
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (7.2 - 24.0s | frames 215 - 720): THE CODEX
// Framed voynich-sim.jpg photo card mid-beat, DateStamp 1404-1438 / PARCHMENT,
// counter card 240 PAGES, text A BOOK THAT REFUSES TO SPEAK.
// Camera: Right-to-left pan (+54 -> -54), gentle downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2Codex = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 215, 227, 708, 720);
  const cam = makeCam(frame, 215, 720, 54, -54, -12, 14, 0, 0.08);

  const headerIn = interpolate(frame, [228, 254], [0, 1], clamp);

  // Mid-beat Framed Photo Card (voynich-sim.jpg) — fades smoothly before 240 PAGES card
  const photoOp = fadeWin(frame, 240, 264, 412, 436);
  const photoZoom = 1.02 + interpolate(frame, [240, 436], [0, 0.08], clamp);
  const photoPanY = interpolate(frame, [240, 436], [-8, 10], clamp);

  // Counter card: 240 PAGES (enters right around "240 surviving pages", stays through radiocarbon dating)
  const counterOp = fadeWin(frame, 424, 448, 694, 716);
  const counterY = interpolate(frame, [424, 454], [552, 502], clamp) + Math.sin(frame * 0.044) * 3;
  const carbonStampIn = interpolate(frame, [548, 574], [0, 1], clamp);
  const carbonStampScale = interpolate(frame, [548, 576], [1.38, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={175} windowY={240} moonOffsetX={-18} moonOffsetY={-56} />
        <MidLibraryLayer cam={cam} frame={frame} deskY={790} showCandles showScrolls />

        {/* Main layer (1.0x): Open codex + antique brass magnifier on oak desk */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <OpenCodex x={360} y={836} s={1.0} frame={frame} glow={0.78} />
          {/* Loose parchment folio resting beside codex */}
          <g transform="translate(115,916) rotate(-14)">
            <rect x={-64} y={-44} width={128} height={88} rx={3} fill={PARCHMENT} stroke="#7d6442" strokeWidth={2} />
            <VoynichScriptLine x={-48} y={-22} len={92} seed={91} strokeWidth={1.5} />
            <VoynichScriptLine x={-48} y={-2} len={86} seed={92} strokeWidth={1.5} />
            <VoynichScriptLine x={-48} y={18} len={78} seed={93} strokeWidth={1.5} />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="codex" fogOpacity={0.24} fogY={825} />

        <DateStamp line1="1404-1438" line2="PARCHMENT" />

        <BigText y={244} text="A BOOK THAT REFUSES TO SPEAK" size={34} color={GOLD} opacity={headerIn} />

        {/* Archival Counter Card: 240 PAGES */}
        <g transform={`translate(360,${counterY}) rotate(-1.2)`} opacity={counterOp}>
          <rect x={-278} y={-136} width={572} height={288} rx={12} fill="#02060d" opacity={0.82} />
          <rect x={-286} y={-144} width={572} height={288} rx={8} fill={CREAM} stroke="#142333" strokeWidth={5} />
          <rect x={-286} y={-144} width={572} height={54} rx={4} fill="#102030" />
          <text x={0} y={-109} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill={GOLD} letterSpacing={2.5}>
            ILLUSTRATED VELLUM CODEX
          </text>

          <text x={0} y={-14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={78} fill={RED} letterSpacing={3}>
            240
          </text>
          <text x={0} y={42} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill="#132230" letterSpacing={5}>
            PAGES
          </text>
          <line x1={-236} y1={64} x2={236} y2={64} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={102} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill="#314152" letterSpacing={1.8}>
            SURVIVING FOLIOS • SOME LEAVES MISSING
          </text>

          {/* Radiocarbon Date Stamp appearing at f548 */}
          <g transform={`translate(154,-62) rotate(10) scale(${carbonStampScale})`} opacity={carbonStampIn}>
            <rect x={-106} y={-24} width={212} height={48} rx={5} fill={CREAM} fillOpacity={0.9} stroke={RED} strokeWidth={4} />
            <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill={RED} letterSpacing={2}>
              1404–1438 AD
            </text>
          </g>
        </g>

        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (voynich-sim.jpg, cream border, no simulation label) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 292,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '10px 10px 34px 10px',
            borderRadius: 8,
            boxShadow: '0 20px 50px rgba(0,0,0,0.88)',
            transform: 'rotate(-1.3deg)',
          }}
        >
          <div
            style={{
              width: 368,
              height: 416,
              overflow: 'hidden',
              borderRadius: 3,
              backgroundColor: '#06121f',
            }}
          >
            <Img
              src={staticFile('voynich-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 48%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
                filter: 'saturate(0.96) contrast(1.04) brightness(0.96)',
              }}
            />
          </div>
          <div
            style={{
              marginTop: 10,
              textAlign: 'center',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 16,
              letterSpacing: 2.5,
              color: '#182433',
            }}
          >
            MS 408 • VOYNICH CODEX FOLIO
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (23.5 - 36.0s | frames 705 - 1080): THE SCRIPT & DRAWINGS
// Flowing unknown glyphs, strange plant drawings, zodiac wheel rotating slowly,
// cards VOYNICHESE / UNIDENTIFIABLE PLANTS, text NO ONE CAN READ IT.
// Camera: Diagonal push Left-to-Right (-46 -> +46), upward tilt (+16 -> -14), dolly-in (-0.03 -> +0.09)
// ============================================================================
const Scene3Script = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 705, 717, 1068, 1080);
  const cam = makeCam(frame, 705, 1080, -46, 46, 16, -14, -0.03, 0.09);

  const headerIn = interpolate(frame, [714, 740], [0, 1], clamp);
  const card1In = interpolate(frame, [738, 766], [0, 1], clamp);
  const card2In = interpolate(frame, [862, 890], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.044) * 3;
  const glyphDrift = ((frame - 705) * 0.72) % 240;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={545} windowY={220} moonOffsetX={20} moonOffsetY={-50} mode="night" />
        <MidLibraryLayer cam={cam} frame={frame} deskY={825} showCandles showScrolls={false} />

        {/* Main layer (1.0x): Illuminated parchment backdrop, flowing unknown glyphs, strange plant & rotating zodiac wheel */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Flowing golden Voynichese script ribbons drifting slowly across the mid-air */}
          <g opacity={0.58}>
            {[0, 1, 2, 3].map((row) => {
              const dir = row % 2 === 0 ? 1 : -1;
              const rx = -140 + ((glyphDrift * dir + row * 90 + 480) % 480) - 160;
              const ry = 532 + row * 48 + Math.sin(frame * 0.035 + row) * 6;
              return (
                <g key={row}>
                  <VoynichScriptLine x={rx} y={ry} len={440} seed={100 + row * 7} stroke={GOLD} strokeWidth={2.2} opacity={0.62} />
                  <VoynichScriptLine x={rx + 460} y={ry} len={440} seed={100 + row * 7} stroke={GOLD} strokeWidth={2.2} opacity={0.62} />
                </g>
              );
            })}
          </g>

          {/* Left Botanical Folio Panel with Strange Unidentifiable Plant */}
          <g transform={`translate(188,${745 + floatY * 0.8}) rotate(-3.5)`}>
            <rect x={-136} y={-166} width={272} height={332} rx={6} fill="#02060d" opacity={0.72} transform="translate(8,10)" />
            <rect x={-136} y={-166} width={272} height={332} rx={5} fill="url(#nfParchmentL)" stroke="#856b45" strokeWidth={3} />
            <rect x={-122} y={-152} width={244} height={304} fill="none" stroke="#a68c60" strokeWidth={1.4} strokeDasharray="6 4" />
            <StrangePlant x={0} y={14} s={1.16} />
            <VoynichScriptLine x={-106} y={-128} len={212} seed={141} strokeWidth={1.8} />
            <VoynichScriptLine x={-106} y={136} len={198} seed={142} strokeWidth={1.8} />
          </g>

          {/* Right Celestial Folio Panel with Slowly Rotating Zodiac Wheel */}
          <g transform={`translate(524,${745 - floatY * 0.8}) rotate(3.2)`}>
            <rect x={-144} y={-166} width={288} height={332} rx={6} fill="#02060d" opacity={0.72} transform="translate(8,10)" />
            <rect x={-144} y={-166} width={288} height={332} rx={5} fill="url(#nfParchmentR)" stroke="#856b45" strokeWidth={3} />
            <rect x={-130} y={-152} width={260} height={304} fill="none" stroke="#a68c60" strokeWidth={1.4} strokeDasharray="6 4" />
            <ZodiacWheel x={0} y={-12} r={104} frame={frame} speed={0.18} />
            <VoynichScriptLine x={-112} y={118} len={224} seed={151} strokeWidth={1.8} />
            <VoynichScriptLine x={-112} y={138} len={208} seed={152} strokeWidth={1.8} />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="codex" fogOpacity={0.22} fogY={845} />

        <DateStamp line1="UNKNOWN SCRIPT" line2="HERBAL • ASTRONOMICAL • ZODIAC" />

        <BigText y={244} text="NO ONE CAN READ IT" size={44} color={GOLD} opacity={headerIn} />

        {/* Two Archival Cards: VOYNICHESE / UNIDENTIFIABLE PLANTS */}
        <g transform={`translate(0,${floatY})`}>
          {/* Card 1: VOYNICHESE */}
          <g transform="translate(194,386) rotate(-1.5)" opacity={card1In}>
            <rect x={-142} y={-74} width={292} height={156} rx={10} fill="#02060d" opacity={0.78} />
            <rect x={-148} y={-80} width={296} height={156} rx={7} fill={CREAM} stroke="#142333" strokeWidth={3.8} />
            <rect x={-148} y={-80} width={296} height={36} rx={3} fill="#102030" />
            <text x={0} y={-56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
              UNDECIPHERED SCRIPT
            </text>
            <text x={0} y={4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={RED} letterSpacing={2}>
              VOYNICHESE
            </text>
            <line x1={-114} y1={24} x2={114} y2={24} stroke="#b8ae9c" strokeWidth={1.8} />
            <text x={0} y={54} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill="#26384a" letterSpacing={1.5}>
              NO KNOWN ALPHABET
            </text>
          </g>

          {/* Card 2: UNIDENTIFIABLE PLANTS */}
          <g transform="translate(526,386) rotate(1.5)" opacity={card2In}>
            <rect x={-142} y={-74} width={292} height={156} rx={10} fill="#02060d" opacity={0.78} />
            <rect x={-148} y={-80} width={296} height={156} rx={7} fill={CREAM} stroke="#142333" strokeWidth={3.8} />
            <rect x={-148} y={-80} width={296} height={36} rx={3} fill="#102030" />
            <text x={0} y={-56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
              BOTANICAL FOLIOS
            </text>
            <text x={0} y={-4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={23} fill="#122030" letterSpacing={1.2}>
              UNIDENTIFIABLE
            </text>
            <text x={0} y={28} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={RED} letterSpacing={3}>
              PLANTS
            </text>
            <text x={0} y={58} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#26384a" letterSpacing={1.4}>
              + ZODIAC &amp; BATHING FOLIOS
            </text>
          </g>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (35.5 - 49.3s | frames 1065 - 1480): OWNERS & PROVENANCE
// Prague alchemist desk silhouette-free props, cards GEORG BARESCH 1600s /
// WILFRID VOYNICH 1912, text NAMED FOR ITS BUYER.
// Camera: Right-to-left tracking (+50 -> -50), downward settle (-14 -> +14), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene4Owners = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1065, 1077, 1468, 1480);
  const cam = makeCam(frame, 1065, 1480, 50, -50, -14, 14, 0.07, -0.02);

  const headerIn = interpolate(frame, [1082, 1108], [0, 1], clamp);
  const card1In = interpolate(frame, [1096, 1126], [0, 1], clamp);
  const card2In = interpolate(frame, [1298, 1328], [0, 1], clamp);
  const arrowProgress = interpolate(frame, [1258, 1306], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;
  const alembicPulse = 0.55 + 0.25 * Math.sin(frame * 0.05);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={360} windowY={230} moonOffsetX={34} moonOffsetY={-52} />
        <MidLibraryLayer cam={cam} frame={frame} deskY={765} showCandles showScrolls showArmillary />

        {/* Main layer (1.0x): Silhouette-free Prague alchemist desk props + codex + wax seal */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Glass alchemist alembic flask on left of desk */}
          <g transform="translate(132,812)">
            <ellipse cx={0} cy={46} rx={48} ry={12} fill="#02050a" opacity={0.68} />
            {/* Brass tripod stand */}
            <line x1={-32} y1={14} x2={-42} y2={48} stroke="#8c682e" strokeWidth={4} />
            <line x1={32} y1={14} x2={42} y2={48} stroke="#8c682e" strokeWidth={4} />
            <ellipse cx={0} cy={14} rx={34} ry={8} fill="none" stroke="#c79744" strokeWidth={3.5} />
            {/* Round glass flask + teal-gold tincture */}
            <circle cx={0} cy={-16} r={34} fill="#143a4d" fillOpacity={0.62} stroke="#88cde0" strokeWidth={2.5} />
            <path d="M-31,-6 A32,32 0 0 0 31,-6 Z" fill="#2fa1b3" fillOpacity={alembicPulse} />
            {/* Curved alembic spout */}
            <path d="M-10,-48 L-10,-72 Q0,-86 24,-74 L68,-44" fill="none" stroke="#88cde0" strokeWidth={7} strokeLinecap="round" opacity={0.78} />
            <path d="M-10,-48 L-10,-72 Q0,-86 24,-74 L68,-44" fill="none" stroke="#d4f4ff" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
            {/* Receiving phial */}
            <rect x={58} y={-28} width={22} height={44} rx={8} fill="#1b485c" fillOpacity={0.68} stroke="#88cde0" strokeWidth={2} />
            <rect x={61} y={-4} width={16} height={17} rx={5} fill={AMBER} opacity={0.75} />
          </g>

          {/* Open Codex center-desk */}
          <OpenCodex x={372} y={848} s={0.86} frame={frame} glow={0.74} />

          {/* Inkwell, feather quill & crimson wax seal on right of desk */}
          <g transform="translate(604,840)">
            <ellipse cx={0} cy={30} rx={42} ry={10} fill="#02050a" opacity={0.64} />
            {/* Faceted ink bottle */}
            <rect x={-18} y={-8} width={36} height={36} rx={6} fill="#102536" stroke="#5c93ad" strokeWidth={2.2} />
            <rect x={-10} y={-18} width={20} height={12} rx={2} fill="#1e3c52" stroke="#7fb3cc" strokeWidth={1.8} />
            {/* Tall cream feather quill */}
            <path d="M4,-14 Q28,-66 56,-116 Q32,-98 16,-70 Q4,-44 0,-14 Z" fill={CREAM} stroke="#8c7a5c" strokeWidth={1.6} />
            <line x1={2} y1={-10} x2={52} y2={-112} stroke="#5e4b34" strokeWidth={2} />
            {/* Brass wax seal stamp + red wax impression */}
            <g transform="translate(-54,44)">
              <circle cx={0} cy={0} r={18} fill="#8f1824" stroke="#d43d4b" strokeWidth={2} />
              <circle cx={0} cy={0} r={11} fill="none" stroke="#f0a3ab" strokeWidth={1.4} />
              <rect x={-8} y={-44} width={16} height={28} rx={6} fill="#4d2016" stroke="#9e6d3b" strokeWidth={1.6} />
              <ellipse cx={0} cy={-16} rx={12} ry={5} fill="url(#nfBrass)" />
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="desk" fogOpacity={0.22} fogY={825} />

        <DateStamp line1="1600s — 1912" line2="PROVENANCE • PRAGUE TO NEW YORK" />

        <BigText y={244} text="NAMED FOR ITS BUYER" size={44} color={GOLD} opacity={headerIn} />

        {/* Provenance Cards: GEORG BARESCH 1600s -> WILFRID VOYNICH 1912 */}
        <g transform={`translate(0,${floatY})`}>
          {/* Card 1: GEORG BARESCH 1600s */}
          <g transform="translate(360,368) rotate(-1.2)" opacity={card1In}>
            <rect x={-266} y={-68} width={544} height={144} rx={10} fill="#02060d" opacity={0.8} />
            <rect x={-272} y={-74} width={544} height={144} rx={7} fill={CREAM} stroke="#142333" strokeWidth={4} />
            <rect x={-272} y={-74} width={544} height={38} rx={3} fill="#102030" />
            <text x={0} y={-49} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={GOLD} letterSpacing={2.5}>
              FIRST CONFIRMED OWNER • PRAGUE ALCHEMIST
            </text>
            <text x={-52} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill="#122030" letterSpacing={2}>
              GEORG BARESCH
            </text>
            <rect x={122} y={-20} width={126} height={48} rx={6} fill="#102030" stroke={RED} strokeWidth={3} />
            <text x={185} y={13} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={GOLD} letterSpacing={1.5}>
              1600s
            </text>
            <text x={0} y={52} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#314152" letterSpacing={1.8}>
              SOUGHT HELP DECIPHERING ITS PAGES IN PRAGUE
            </text>
          </g>

          {/* Connecting provenance timeline bar */}
          <g opacity={arrowProgress}>
            <line
              x1={360}
              y1={444}
              x2={360}
              y2={444 + 62 * arrowProgress}
              stroke={GOLD}
              strokeWidth={4}
              strokeDasharray="8 6"
            />
            <polygon
              points={`350,${498} 370,${498} 360,${512}`}
              fill={GOLD}
              opacity={arrowProgress > 0.85 ? 1 : 0}
            />
          </g>

          {/* Card 2: WILFRID VOYNICH 1912 */}
          <g transform="translate(360,592) rotate(1.1)" opacity={card2In}>
            <rect x={-266} y={-68} width={544} height={144} rx={10} fill="#02060d" opacity={0.8} />
            <rect x={-272} y={-74} width={544} height={144} rx={7} fill={CREAM} stroke="#142333" strokeWidth={4} />
            <rect x={-272} y={-74} width={544} height={38} rx={3} fill="#102030" />
            <text x={0} y={-49} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={GOLD} letterSpacing={2.5}>
              RARE BOOK DEALER • ACQUIRED IN ITALY
            </text>
            <text x={-52} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill="#122030" letterSpacing={1.5}>
              WILFRID VOYNICH
            </text>
            <rect x={122} y={-20} width={126} height={48} rx={6} fill={RED} stroke="#102030" strokeWidth={3} />
            <text x={185} y={13} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={CREAM} letterSpacing={2}>
              1912
            </text>
            <text x={0} y={52} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill="#314152" letterSpacing={1.8}>
              MANUSCRIPT TOOK HIS NAME • LATER DONATED 1969
            </text>
          </g>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (48.8 - 66.0s | frames 1465 - 1980): CODEBREAKERS
// Cipher wheels, letter grids dissolving, cards WWI + WWII CODEBREAKERS /
// NEVER DECIPHERED, text EVERY CODEBREAKER FAILED.
// Camera: Left-to-right slow push (-44 -> +48), upward rise (+16 -> -16), dolly-in (-0.02 -> +0.08)
// ============================================================================
const Scene5Codebreakers = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1465, 1477, 1968, 1980);
  const cam = makeCam(frame, 1465, 1980, -44, 48, 16, -16, -0.02, 0.08);

  const headerIn = interpolate(frame, [1480, 1506], [0, 1], clamp);
  const card1In = interpolate(frame, [1565, 1595], [0, 1], clamp);
  const card2In = interpolate(frame, [1780, 1810], [0, 1], clamp);
  const stampScale = interpolate(frame, [1780, 1814], [1.38, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  // Smooth dissolve progress of the cryptanalysis letter grid (starts structured, drifts & dissolves gently)
  const dissolve = smoothGlide(interpolate(frame, [1640, 1920], [0, 1], clamp));
  const outerWheelRot = (frame - 1465) * 0.22;
  const innerWheelRot = -(frame - 1465) * 0.34;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const gridChars = 'QWERTYUIOPASDFGHJKLZXCVBNM4897251360'.split('');

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={175} windowY={210} moonOffsetX={-18} moonOffsetY={-48} mode="night" />
        <MidLibraryLayer cam={cam} frame={frame} deskY={825} showCandles showScrolls={false} />

        {/* Main layer (1.0x): Dual rotating brass cipher wheels + dissolving substitution letter grid */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Dissolving Cryptanalysis Letter Grid behind cipher wheel */}
          <g transform="translate(360,720)">
            <rect
              x={-292}
              y={-188}
              width={584}
              height={376}
              rx={8}
              fill="#071524"
              fillOpacity={0.78 * (1 - dissolve * 0.45)}
              stroke="#2a5570"
              strokeWidth={2.5}
            />
            {/* Grid cells slowly drifting apart & fading smoothly (zero flicker) */}
            {Array.from({length: 36}).map((_, i) => {
              const col = i % 9;
              const row = Math.floor(i / 9);
              const baseX = -240 + col * 60;
              const baseY = -124 + row * 82;
              const driftX = (rnd(i, 201) - 0.5) * 140 * dissolve;
              const driftY = (rnd(i, 202) - 0.5) * 110 * dissolve - 24 * dissolve;
              const driftRot = (rnd(i, 203) - 0.5) * 42 * dissolve;
              const cellOp = Math.max(0.14, (0.78 - dissolve * 0.55) * (0.75 + 0.25 * Math.sin(frame * 0.03 + i)));
              return (
                <g
                  key={i}
                  transform={`translate(${baseX + driftX},${baseY + driftY}) rotate(${driftRot})`}
                  opacity={cellOp}
                >
                  <rect x={-22} y={-24} width={44} height={48} rx={4} fill="#0c2236" stroke="#2d5b75" strokeWidth={1.4} />
                  <text
                    y={8}
                    textAnchor="middle"
                    fontFamily={MONO}
                    fontWeight={900}
                    fontSize={24}
                    fill={i % 4 === 0 ? GOLD : '#8ec4d8'}
                  >
                    {gridChars[i % gridChars.length]}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Primary Rotating Brass Cipher Wheel (Alberti / Voynich disk) */}
          <g transform={`translate(360,${735 + floatY})`}>
            <circle r={176} fill="#06121f" fillOpacity={0.72} stroke="#2a526b" strokeWidth={3} />
            {/* Outer Brass Latin Ring */}
            <g transform={`rotate(${outerWheelRot})`}>
              <circle r={166} fill="#102436" stroke="url(#nfBrass)" strokeWidth={8} />
              <circle r={130} fill="none" stroke="#8a682e" strokeWidth={2.5} />
              {alphabet.map((ch, i) => {
                const deg = (i * 360) / 26;
                return (
                  <g key={i} transform={`rotate(${deg})`}>
                    <line x1={0} y1={-130} x2={0} y2={-162} stroke="#476c82" strokeWidth={1.2} />
                    <text
                      x={0}
                      y={-140}
                      textAnchor="middle"
                      fontFamily={MONO}
                      fontWeight={900}
                      fontSize={16}
                      fill={CREAM}
                    >
                      {ch}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Inner Counter-Rotating Parchment Glyph Ring */}
            <g transform={`rotate(${innerWheelRot})`}>
              <circle r={124} fill={PARCHMENT} fillOpacity={0.94} stroke="#8f6b32" strokeWidth={5} />
              <circle r={82} fill="#0b1d2e" stroke={GOLD} strokeWidth={3} />
              {Array.from({length: 16}).map((_, i) => (
                <g key={i} transform={`rotate(${i * 22.5})`}>
                  <line x1={0} y1={-82} x2={0} y2={-122} stroke="#a68d63" strokeWidth={1.4} />
                  <path
                    d="M-5,-106 C-5,-113 4,-113 4,-105 L2,-94 M-6,-101 L6,-101"
                    fill="none"
                    stroke={INK}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </g>
              ))}
              {/* Center brass hub */}
              <circle r={42} fill="#132b3f" stroke="url(#nfBrass)" strokeWidth={4} />
              <circle r={16} fill="url(#nfBrass)" />
              <line x1={-34} y1={0} x2={34} y2={0} stroke={GOLD} strokeWidth={2.2} />
              <line x1={0} y1={-34} x2={0} y2={34} stroke={GOLD} strokeWidth={2.2} />
            </g>

            {/* Fixed top brass index pointer */}
            <polygon points="-14,-188 14,-188 0,-162" fill={RED} stroke={GOLD} strokeWidth={2} />
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="desk" fogOpacity={0.2} fogY={845} />

        <DateStamp line1="CRYPTANALYSIS" line2="WWI • WWII • MODERN COMPUTING" />

        <BigText y={244} text="EVERY CODEBREAKER FAILED" size={38} color={GOLD} opacity={headerIn} />

        {/* Archival Card 1: WWI + WWII CODEBREAKERS */}
        <g transform={`translate(360,${372 + floatY}) rotate(-1)`} opacity={card1In}>
          <rect x={-272} y={-64} width={556} height={136} rx={10} fill="#02060d" opacity={0.8} />
          <rect x={-278} y={-70} width={556} height={136} rx={7} fill={CREAM} stroke="#142333" strokeWidth={4} />
          <rect x={-278} y={-70} width={556} height={36} rx={3} fill="#102030" />
          <text x={0} y={-46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={GOLD} letterSpacing={2.5}>
            MILITARY &amp; ACADEMIC CRYPTOGRAPHERS
          </text>
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill="#122030" letterSpacing={2}>
            WWI + WWII CODEBREAKERS
          </text>
          <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill={RED} letterSpacing={2}>
            TRIED AND FAILED TO BREAK THE SCRIPT
          </text>
        </g>

        {/* Archival Card 2 / Verdict Stamp: NEVER DECIPHERED */}
        <g transform={`translate(360,${516 + floatY}) rotate(2) scale(${stampScale})`} opacity={card2In}>
          <rect x={-236} y={-42} width={472} height={84} rx={8} fill="#0b1a29" fillOpacity={0.94} stroke={RED} strokeWidth={5.5} />
          <text y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38} fill={RED} letterSpacing={4}>
            NEVER DECIPHERED
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (65.5 - 73.3s | frames 1965 - 2200): HYPOTHESES
// Three cards LANGUAGE? / CIPHER? / HOAX? stamped UNPROVEN,
// text EVERY THEORY UNPROVEN.
// Camera: Right-to-left diagonal drift (+42 -> -42), downward tilt (-12 -> +14), dolly-in (-0.01 -> +0.08)
// ============================================================================
const Scene6Hypotheses = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1965, 1977, 2188, 2200);
  const cam = makeCam(frame, 1965, 2200, 42, -42, -12, 14, -0.01, 0.08);

  const headerIn = interpolate(frame, [1974, 1998], [0, 1], clamp);
  const cardsIn = interpolate(frame, [1972, 1996], [0, 1], clamp);

  // Sequential UNPROVEN stamps synced to narration (Language ~f2020, Cipher ~f2095, Hoax ~f2140)
  const s1In = interpolate(frame, [2016, 2036], [0, 1], clamp);
  const s1Scale = interpolate(frame, [2016, 2040], [1.45, 1], clamp);
  const s2In = interpolate(frame, [2092, 2112], [0, 1], clamp);
  const s2Scale = interpolate(frame, [2092, 2116], [1.45, 1], clamp);
  const s3In = interpolate(frame, [2134, 2154], [0, 1], clamp);
  const s3Scale = interpolate(frame, [2134, 2158], [1.45, 1], clamp);

  const floatY = Math.sin(frame * 0.044) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={545} windowY={210} moonOffsetX={22} moonOffsetY={-52} mode="night" />
        <MidLibraryLayer cam={cam} frame={frame} deskY={835} showCandles showScrolls />

        {/* Main layer (1.0x): Open codex glowing below + 3 Hypothesis Evidence Cards stamped UNPROVEN */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <OpenCodex x={360} y={885} s={0.9} frame={frame} glow={0.72} />

          <g transform={`translate(0,${floatY})`} opacity={cardsIn}>
            {/* CARD 1: LANGUAGE? */}
            <g transform="translate(136,530) rotate(-1.6)">
              <rect x={-96} y={-146} width={200} height={300} rx={10} fill="#02060d" opacity={0.8} />
              <rect x={-100} y={-150} width={200} height={300} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
              <rect x={-100} y={-150} width={200} height={40} rx={4} fill="#102030" />
              <text x={0} y={-124} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
                THEORY 01
              </text>
              {/* Mini parchment script icon */}
              <rect x={-76} y={-94} width={152} height={110} rx={4} fill="#0c2033" />
              <VoynichScriptLine x={-62} y={-68} len={124} seed={211} stroke={GOLD} strokeWidth={2} />
              <VoynichScriptLine x={-62} y={-40} len={118} seed={212} stroke={CREAM} strokeWidth={2} />
              <VoynichScriptLine x={-62} y={-12} len={108} seed={213} stroke={TEAL} strokeWidth={2} />

              <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={27} fill="#122030" letterSpacing={1.5}>
                LANGUAGE?
              </text>
              <text x={0} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#314152" letterSpacing={1}>
                NATURAL OR
              </text>
              <text x={0} y={102} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#314152" letterSpacing={1}>
                CONSTRUCTED
              </text>
              {/* Red UNPROVEN stamp */}
              <g transform={`translate(0,-34) rotate(-12) scale(${s1Scale})`} opacity={s1In}>
                <rect x={-86} y={-24} width={172} height={48} rx={6} fill={CREAM} fillOpacity={0.9} stroke={RED} strokeWidth={4.5} />
                <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={RED} letterSpacing={2.5}>
                  UNPROVEN
                </text>
              </g>
            </g>

            {/* CARD 2: CIPHER? */}
            <g transform="translate(360,516) rotate(0.4)">
              <rect x={-96} y={-146} width={200} height={300} rx={10} fill="#02060d" opacity={0.8} />
              <rect x={-100} y={-150} width={200} height={300} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
              <rect x={-100} y={-150} width={200} height={40} rx={4} fill="#102030" />
              <text x={0} y={-124} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
                THEORY 02
              </text>
              {/* Mini cipher wheel icon */}
              <rect x={-76} y={-94} width={152} height={110} rx={4} fill="#0c2033" />
              <g transform={`translate(0,-39) rotate(${frame * 0.25})`}>
                <circle r={38} fill="none" stroke={GOLD} strokeWidth={3.5} />
                <circle r={24} fill="none" stroke={TEAL} strokeWidth={2.5} strokeDasharray="6 4" />
                <line x1={-38} y1={0} x2={38} y2={0} stroke="#88b7cc" strokeWidth={1.6} />
                <line x1={0} y1={-38} x2={0} y2={38} stroke="#88b7cc" strokeWidth={1.6} />
                <circle r={7} fill={GOLD} />
              </g>

              <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={29} fill="#122030" letterSpacing={2}>
                CIPHER?
              </text>
              <text x={0} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#314152" letterSpacing={1}>
                HIDDEN CODE
              </text>
              <text x={0} y={102} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#314152" letterSpacing={1}>
                OR SUBSTITUTION
              </text>
              {/* Red UNPROVEN stamp */}
              <g transform={`translate(0,-34) rotate(10) scale(${s2Scale})`} opacity={s2In}>
                <rect x={-86} y={-24} width={172} height={48} rx={6} fill={CREAM} fillOpacity={0.9} stroke={RED} strokeWidth={4.5} />
                <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={RED} letterSpacing={2.5}>
                  UNPROVEN
                </text>
              </g>
            </g>

            {/* CARD 3: HOAX? */}
            <g transform="translate(584,530) rotate(1.6)">
              <rect x={-96} y={-146} width={200} height={300} rx={10} fill="#02060d" opacity={0.8} />
              <rect x={-100} y={-150} width={200} height={300} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
              <rect x={-100} y={-150} width={200} height={40} rx={4} fill="#102030" />
              <text x={0} y={-124} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
                THEORY 03
              </text>
              {/* Mini hoax / empty meaning icon */}
              <rect x={-76} y={-94} width={152} height={110} rx={4} fill="#0c2033" />
              <text x={0} y={-18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={68} fill={GOLD} opacity={0.85}>
                ?
              </text>

              <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill="#122030" letterSpacing={2}>
                HOAX?
              </text>
              <text x={0} y={84} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#314152" letterSpacing={1}>
                MEANINGLESS
              </text>
              <text x={0} y={102} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#314152" letterSpacing={1}>
                ELABORATE FAKE
              </text>
              {/* Red UNPROVEN stamp */}
              <g transform={`translate(0,-34) rotate(-8) scale(${s3Scale})`} opacity={s3In}>
                <rect x={-86} y={-24} width={172} height={48} rx={6} fill={CREAM} fillOpacity={0.9} stroke={RED} strokeWidth={4.5} />
                <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={RED} letterSpacing={2.5}>
                  UNPROVEN
                </text>
              </g>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="codex" fogOpacity={0.18} fogY={850} />

        <DateStamp line1="HYPOTHESES" line2="COMPETING EXPLANATIONS" />

        <BigText y={248} text="EVERY THEORY UNPROVEN" size={40} color={GOLD} opacity={headerIn} />

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (72.8 - 77.7s | frames 2185 - 2330): ARCHIVE NOTES
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps UNDECIPHERED / MS 408,
// question WHAT DO THE PAGES SAY?
// Camera: Left-to-right drift (-38 -> +38), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene7ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 2185, 2197, 2318, 2330);
  const cam = makeCam(frame, 2185, 2330, -38, 38, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [2188, 2210], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2212, 2234], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2212, 2238], [1.44, 1], clamp);
  const stamp2In = interpolate(frame, [2244, 2266], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2244, 2270], [1.24, 1], clamp);
  const questionIn = interpolate(frame, [2196, 2220], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={540} windowY={210} moonOffsetX={20} moonOffsetY={-55} mode="night" showShelves={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm banker-lamp cone */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="url(#nfWallGrad)" opacity={0.86} />
          {/* Tall window blinds revealing deep blue night sky */}
          <g transform="translate(525,165)">
            <rect x={-110} y={-80} width={220} height={290} fill="#0b2438" stroke="#2c4e66" strokeWidth={4} />
            {Array.from({length: 11}).map((_, i) => (
              <line key={i} x1={-106} y1={-60 + i * 24} x2={106} y2={-60 + i * 24} stroke="#1a384f" strokeWidth={5} />
            ))}
          </g>
          {/* Steel archive filing cabinets */}
          {[-190, -20, 150, 560, 730].map((cx, idx) => (
            <g key={idx} transform={`translate(${cx},310)`}>
              <rect x={0} y={0} width={145} height={740} fill="#0b1826" stroke="#1e384f" strokeWidth={3} />
              {[0, 1, 2, 3].map((d) => (
                <g key={d} transform={`translate(14,${24 + d * 172})`}>
                  <rect width={117} height={152} rx={3} fill="#0f2133" stroke="#26435c" strokeWidth={2} />
                  <rect x={36} y={24} width={45} height={20} rx={2} fill="#1f384f" />
                  <rect x={42} y={76} width={33} height={9} rx={4} fill="#5e7f96" />
                </g>
              ))}
            </g>
          ))}
          <circle cx={360} cy={560} r={340} fill="url(#nfLampPool)" />
        </ParallaxLayer>

        {/* Main layer (1.0x): Archive case-file folder + official stamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-320,875 L1040,875 L1040,1360 L-320,1360 Z" fill="#08121f" stroke="#264057" strokeWidth={3} />

          {/* Manila Case-File Folder */}
          <g transform={`translate(360,${655 + floatY}) rotate(-1.1)`} opacity={folderIn}>
            <rect x={-292} y={-236} width={604} height={512} rx={12} fill="#02050b" opacity={0.76} />
            {/* Back folder tab */}
            <path
              d="M-300,-244 L-300,-284 Q-300,-296 -288,-296 L-28,-296 Q-12,-296 -2,-282 L20,-244 L300,-244 L300,264 L-300,264 Z"
              fill="#c9b896"
              stroke="#78694e"
              strokeWidth={3}
            />
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={21} fill="#182433" letterSpacing={2}>
              FILE # MS 408 • YALE
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#102030" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={3}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Factual case metadata */}
            <g fontFamily={MONO} fontWeight={700} fontSize={20} fill="#1c2a38">
              <text x={-246} y={-124}>ARTIFACT:   VOYNICH MANUSCRIPT</text>
              <text x={-246} y={-84}>PARCHMENT:  1404–1438 (~240 PAGES)</text>
              <text x={-246} y={-44}>OWNERS:     BARESCH • VOYNICH (1912)</text>
              <text x={-246} y={-4}>LOCATION:   BEINECKE LIBRARY (1969)</text>
              <text x={-246} y={36}>THEORIES:   LANGUAGE • CIPHER • HOAX</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: UNDECIPHERED */}
            <g transform={`translate(0,110) rotate(-5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-218} y={-36} width={436} height={72} rx={8} fill={CREAM} fillOpacity={0.78} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
                UNDECIPHERED
              </text>
            </g>

            {/* Stamp 2: MS 408 */}
            <g transform={`translate(0,206) rotate(1.4) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-254} y={-42} width={508} height={84} rx={8} fill="#0f1e2e" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={4}>
                MS 408
              </text>
              <text y={26} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
                BEINECKE RARE BOOK LIBRARY
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — VOYNICH MS 408" />

        {/* Key Open Question */}
        <g opacity={questionIn}>
          <BigText y={248} text="WHAT DO THE PAGES SAY?" size={38} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 8 (77.2 - 81.5s | frames 2315 - 2445): END CARD
// Thirteenth drawer opening with rising gold light, dark library silhouette behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle right-to-left drift (+28 -> -28), upward rise (+18 -> -18), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene8EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2315, 2327], [0, 1], clamp);
  const cam = makeCam(frame, 2315, 2445, 28, -28, 18, -18, 0.07, -0.02);

  const qIn = interpolate(frame, [2322, 2344], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2332, 2418], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2338, 2362], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarLibraryLayer cam={cam} frame={frame} windowX={545} windowY={210} moonOffsetX={20} moonOffsetY={-50} />
        <MidLibraryLayer cam={cam} frame={frame} deskY={790} showCandles showScrolls={false} />

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g transform="translate(360,645)">
            {/* Cabinet outer housing */}
            <rect x={-236} y={-146} width={472} height={292} rx={10} fill="#0b1726" stroke="#3c607a" strokeWidth={4} />
            <rect x={-216} y={-126} width={432} height={252} rx={4} fill="#040a12" />

            {/* Warm golden mystery light rising out of the opening drawer */}
            <polygon
              points={`-200,${-28 + drawerSlide * 22} 200,${-28 + drawerSlide * 22} 274,-236 -274,-236`}
              fill="url(#nfDrawerGlow)"
              opacity={0.28 + 0.72 * drawerSlide}
            />

            {/* Manila case file peeking out inside the drawer */}
            <g transform={`translate(0,${-42 - drawerSlide * 26})`}>
              <path d="M-164,34 L-164,-28 L-30,-28 L-12,-10 L164,-10 L164,34 Z" fill={CREAM} opacity={0.92} />
              <text x={-142} y={-4} fontFamily={MONO} fontWeight={900} fontSize={17} fill="#142230">
                EP. 29 — THE UNREAD BOOK
              </text>
            </g>

            {/* Sliding Drawer #13 front panel */}
            <g transform={`translate(0,${drawerSlide * 46})`}>
              <polygon points="-208,-46 -188,-92 188,-92 208,-46" fill="#142638" stroke="#476e8a" strokeWidth={2.5} />
              <rect x={-212} y={-46} width={424} height={154} rx={6} fill="#102030" stroke={GOLD} strokeWidth={3.5} />
              <rect x={-196} y={-32} width={392} height={126} rx={4} fill="#0b1826" stroke="#33536e" strokeWidth={2} />

              {/* Brass label holder */}
              <rect x={-94} y={-16} width={188} height={42} rx={4} fill="#192e42" stroke={GOLD} strokeWidth={2.5} />
              <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={GOLD} letterSpacing={3}>
                DRAWER 13
              </text>

              {/* Brass drawer pull handle */}
              <path
                d="M-46,56 Q0,84 46,56"
                fill="none"
                stroke={GOLD}
                strokeWidth={8}
                strokeLinecap="round"
              />
              <circle cx={-48} cy={56} r={7} fill={CREAM} stroke={GOLD} strokeWidth={2} />
              <circle cx={48} cy={56} r={7} fill={CREAM} stroke={GOLD} strokeWidth={2} />
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="codex" fogOpacity={0.22} fogY={820} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 29 — THE UNREAD BOOK" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={262} text="WHAT LIES BEHIND" size={42} color={CREAM} />
          <BigText y={326} text="THOSE SILENT PAGES?" size={42} color={GOLD} />
        </g>

        {/* CTA Banner */}
        <g transform="translate(360,910)" opacity={ctaIn}>
          <rect x={-286} y={-52} width={572} height={106} rx={12} fill="#0a1826" fillOpacity={0.92} stroke={RED} strokeWidth={4} />
          <text y={-8} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={30} fill={CREAM} letterSpacing={2}>
            SUBSCRIBE TO OPEN
          </text>
          <text y={34} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={3}>
            THE NEXT DRAWER
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// Word-by-word captions at bottom (current/spoken words highlighted gold, matching reference verbatim)
const Captions = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  let active = -1;
  PHRASES.forEach(([a, b], i) => {
    if (t >= WORDS[a][1] - 0.04 && t <= WORDS[b - 1][2] + 0.22) active = i;
  });
  if (active < 0) return null;
  const [a, b] = PHRASES[active];
  const slice = WORDS.slice(a, b);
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
        {slice.map(([w, s], i) => {
          const next = slice[i + 1]?.[0] || '';
          const tight = next.startsWith(',') || next.startsWith('-') || next.startsWith("'");
          return (
            <span
              key={i}
              style={{
                color: t >= s - 0.03 ? GOLD : '#f4f6f9',
                textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 -2px 0 #000',
                marginRight: tight ? 0 : 12,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const ZelvaVoynich = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#030812'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-voynich.mp3')} />
      {frame < 232 && <Scene1Hook />}
      {frame >= 215 && frame < 722 && <Scene2Codex />}
      {frame >= 705 && frame < 1082 && <Scene3Script />}
      {frame >= 1065 && frame < 1482 && <Scene4Owners />}
      {frame >= 1465 && frame < 1982 && <Scene5Codebreakers />}
      {frame >= 1965 && frame < 2202 && <Scene6Hypotheses />}
      {frame >= 2185 && frame < 2332 && <Scene7ArchiveNotes />}
      {frame >= 2315 && <Scene8EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
