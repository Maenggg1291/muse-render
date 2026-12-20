import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_porch';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep32 THE PORCH LIGHT — The Springfield Three (80.2s, 2406 frames @30fps)
// Night File 2.5D parallax edition: deep blue Missouri suburb night, cream/gold/porch-amber accents,
// shattered porch-light globe with intact glowing bulb (slow sin motion only, zero flicker),
// deep layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// clean two-arm/two-leg distant silhouettes, small dog silhouette, overlapping crossfades (never a black frame).
// Beats (frames):
//   1 Hook (0.0 - 7.7s):                0 - 230
//   2 Graduation Night (7.2 - 30.0s): 215 - 900
//   3 2 a.m. (29.5 - 37.3s):          885 - 1120
//   4 Morning (36.8 - 52.7s):        1105 - 1580
//   5 The Globe (52.2 - 65.3s):      1565 - 1960
//   6 Archive Notes (64.8 - 74.5s):  1945 - 2235
//   7 End Card (74.0 - 80.2s):       2220 - 2406

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const AMBER = '#ffad3b';
const TEAL = '#4d9bb5';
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
      {/* Deep blue Missouri suburban night sky */}
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#020712" />
        <stop offset="36%" stopColor="#07172b" />
        <stop offset="72%" stopColor="#0e2945" />
        <stop offset="100%" stopColor="#183d5c" />
      </linearGradient>
      {/* Slightly brighter night mist sky for graduation / morning */}
      <linearGradient id="nfSuburbSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#030a18" />
        <stop offset="38%" stopColor="#0a1f38" />
        <stop offset="74%" stopColor="#143554" />
        <stop offset="100%" stopColor="#214c6e" />
      </linearGradient>
      {/* Deep midnight sky for 2am / globe / archive */}
      <linearGradient id="nfDeepNightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02050d" />
        <stop offset="48%" stopColor="#061224" />
        <stop offset="100%" stopColor="#0f243d" />
      </linearGradient>
      {/* Subtle humid Ozarks night veil */}
      <linearGradient id="nfNightVeil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#286487" stopOpacity="0" />
        <stop offset="34%" stopColor="#3c7ea6" stopOpacity="0.14" />
        <stop offset="68%" stopColor="#5897b8" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#286487" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2d6182" stopOpacity="0" />
        <stop offset="52%" stopColor="#467da1" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#0a1a2e" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#82b0c9" stopOpacity="0" />
        <stop offset="28%" stopColor="#a6cde0" stopOpacity="0.72" />
        <stop offset="72%" stopColor="#8bb7cf" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#82b0c9" stopOpacity="0" />
      </linearGradient>
      {/* Suburban lawn & dark night asphalt */}
      <linearGradient id="nfLawnGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0b1f2e" />
        <stop offset="55%" stopColor="#071521" />
        <stop offset="100%" stopColor="#030a12" />
      </linearGradient>
      <linearGradient id="nfDrivewayGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#162738" />
        <stop offset="52%" stopColor="#0f1c2b" />
        <stop offset="100%" stopColor="#070e18" />
      </linearGradient>
      {/* House siding & brick gradients */}
      <linearGradient id="nfHouseWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#182b3e" />
        <stop offset="100%" stopColor="#0d1b29" />
      </linearGradient>
      <linearGradient id="nfBrickWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2e242a" />
        <stop offset="100%" stopColor="#1a141a" />
      </linearGradient>
      <linearGradient id="nfRoofGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#101f30" />
        <stop offset="100%" stopColor="#07101c" />
      </linearGradient>
      {/* Warm porch-light amber spill */}
      <radialGradient id="nfPorchGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.96" />
        <stop offset="20%" stopColor="#ffcc66" stopOpacity="0.72" />
        <stop offset="52%" stopColor="#f08c24" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#b5590c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfBulbCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="32%" stopColor="#ffe599" stopOpacity="0.92" />
        <stop offset="72%" stopColor="#ff9d2e" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#ff8811" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.42" />
        <stop offset="48%" stopColor="#f59e33" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#f59e33" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="nfStreetCone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.42" />
        <stop offset="60%" stopColor="#ffaa3b" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e3f3ff" stopOpacity="0.44" />
        <stop offset="42%" stopColor="#7cb4cc" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#4c849e" stopOpacity="0" />
      </radialGradient>
      {/* Archive wall background */}
      <linearGradient id="nfWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#091524" />
        <stop offset="55%" stopColor="#0d1f33" />
        <stop offset="100%" stopColor="#060d18" />
      </linearGradient>
      {/* Drawer glow */}
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.84" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="nfVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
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

// Reusable Missouri broadleaf suburban oak/maple silhouette
const SuburbTree = ({x, y, h = 190, w = 120, fill = '#040e1a', stroke = '#17344d'}) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-7} y={-h * 0.42} width={14} height={h * 0.44} fill={fill} />
    <path
      d={`M0,${-h}
         C${w * 0.34},${-h} ${w * 0.46},${-h * 0.78} ${w * 0.38},${-h * 0.62}
         C${w * 0.56},${-h * 0.56} ${w * 0.58},${-h * 0.32} ${w * 0.32},${-h * 0.28}
         L${-w * 0.32},${-h * 0.28}
         C${-w * 0.58},${-h * 0.32} ${-w * 0.56},${-h * 0.56} ${-w * 0.38},${-h * 0.62}
         C${-w * 0.46},${-h * 0.78} ${-w * 0.34},${-h} 0,${-h} Z`}
      fill={fill}
      stroke={stroke}
      strokeWidth={1.6}
    />
  </g>
);

// Distant neighbouring suburban house silhouette (for midground layer)
const NeighbourHouse = ({x, y, s = 1, litWindow = true, flip = false}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <rect x={-64} y={-48} width={128} height={48} fill="#0a1829" stroke="#22415c" strokeWidth={1.6} />
    <polygon points="-74,-48 0,-84 74,-48" fill="#0d2036" stroke="#2e5473" strokeWidth={1.8} />
    <rect x={28} y={-80} width={11} height={24} fill="#081424" stroke="#234059" strokeWidth={1.3} />
    {/* Suburban windows */}
    <rect x={-44} y={-34} width={22} height={18} rx={1} fill={litWindow ? '#ffd88a' : '#10263b'} opacity={litWindow ? 0.52 : 0.9} />
    <rect x={16} y={-34} width={24} height={18} rx={1} fill="#10263b" opacity={0.9} />
    <rect x={-8} y={-24} width={14} height={24} fill="#071220" stroke="#213d54" strokeWidth={1.2} />
  </g>
);

// Suburban streetlamp with warm amber light cone (slow smooth sin breathing only, zero flicker)
const StreetLamp = ({x, y, h = 195, frame = 0, s = 1}) => {
  const breathe = 1 + Math.sin(frame * 0.036) * 0.04;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Pole & curved arm */}
      <rect x={-4} y={-h} width={8} height={h} fill="#0b1a29" stroke="#2a4c69" strokeWidth={1.5} />
      <path d={`M0,${-h} Q22,${-h - 14} 46,${-h - 4}`} fill="none" stroke="#355d7d" strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={46} cy={-h - 2} rx={9} ry={4} fill="#1d3952" stroke="#5b87a8" strokeWidth={1.4} />
      {/* Soft warm streetlamp light cone & halo */}
      <polygon
        points={`46,${-h + 2} ${-24},8 ${116},8`}
        fill="url(#nfStreetCone)"
        opacity={0.78 * breathe}
      />
      <circle cx={46} cy={-h + 3} r={34 * breathe} fill="url(#nfPorchGlow)" opacity={0.85} />
      <circle cx={46} cy={-h + 3} r={5} fill="#fff7d6" />
    </g>
  );
};

// Reusable Porch Light fixture (intact or shattered glass globe with intact glowing bulb — NO flicker)
const PorchLightFixture = ({x, y, s = 1, shattered = true, frame = 0}) => {
  const breathe = 1 + Math.sin(frame * 0.042) * 0.055;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Broad warm amber porch spill */}
      <circle cx={0} cy={12} r={88 * breathe} fill="url(#nfPorchGlow)" opacity={0.95} />
      <circle cx={0} cy={12} r={42 * breathe} fill="url(#nfBulbCore)" opacity={0.82} />
      {/* Brass mounting collar & wall bracket */}
      <rect x={-13} y={-16} width={26} height={9} rx={2} fill="#5c4422" stroke="#c99b49" strokeWidth={1.5} />
      <rect x={-9} y={-7} width={18} height={7} fill="#3d2e18" stroke="#b5893d" strokeWidth={1.2} />
      {/* Glass globe: either intact smooth frosted orb or shattered jagged broken upper crown */}
      {shattered ? (
        <g>
          {/* Remaining jagged upper rim of shattered glass globe */}
          <path
            d="M-16,0 C-20,6 -20,14 -14,20 L-9,13 L-4,21 L2,14 L8,22 L15,15 C20,10 20,4 16,0 Z"
            fill="#d9ecff"
            fillOpacity={0.28}
            stroke="#e8f6ff"
            strokeWidth={1.8}
          />
          {/* Subtle glinting fracture cracks */}
          <path d="M-11,2 L-8,12 M4,1 L7,15 M13,3 L10,12" stroke="#ffffff" strokeWidth={1.2} opacity={0.7} />
        </g>
      ) : (
        <circle
          cx={0}
          cy={14}
          r={18}
          fill="#fff0c4"
          fillOpacity={0.34}
          stroke="#f5dfb0"
          strokeWidth={1.8}
        />
      )}
      {/* Intact glowing incandescent bulb */}
      <ellipse cx={0} cy={11} rx={6.5} ry={8.5} fill="#fff7d4" stroke="#ffbe4f" strokeWidth={1.4} />
      <circle cx={0} cy={12} r={3.4} fill="#ffffff" />
    </g>
  );
};

// Clean 1990s suburban car silhouette parked in driveway
const SuburbCar = ({x, y, s = 1, variant = 'sedan', bodyFill = '#132438', rimStroke = '#426a8a', flip = false}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <ellipse cx={0} cy={8} rx={72} ry={9} fill="#02050b" opacity={0.78} />
    {variant === 'wagon' ? (
      <g>
        <path
          d="M-66,2 L-64,-18 L-34,-21 L-20,-40 L48,-40 L60,-18 L66,-14 L66,2 Z"
          fill={bodyFill}
          stroke={rimStroke}
          strokeWidth={2}
        />
        <polygon points="-28,-21 -16,-36 10,-36 10,-21" fill="#081320" stroke="#355a78" strokeWidth={1.2} />
        <polygon points="15,-21 15,-36 44,-36 53,-21" fill="#081320" stroke="#355a78" strokeWidth={1.2} />
      </g>
    ) : variant === 'coupe' ? (
      <g>
        <path
          d="M-64,2 L-62,-15 L-26,-19 L-8,-36 L28,-36 L48,-18 L64,-15 L64,2 Z"
          fill={bodyFill}
          stroke={rimStroke}
          strokeWidth={2}
        />
        <polygon points="-20,-19 -5,-32 24,-32 40,-19" fill="#081320" stroke="#355a78" strokeWidth={1.2} />
      </g>
    ) : (
      <g>
        <path
          d="M-68,2 L-65,-16 L-32,-20 L-16,-38 L28,-38 L44,-20 L66,-16 L68,2 Z"
          fill={bodyFill}
          stroke={rimStroke}
          strokeWidth={2}
        />
        <polygon points="-26,-20 -13,-34 6,-34 6,-20" fill="#081320" stroke="#355a78" strokeWidth={1.2} />
        <polygon points="11,-20 11,-34 26,-34 38,-20" fill="#081320" stroke="#355a78" strokeWidth={1.2} />
      </g>
    )}
    {/* Subtle tail-light / reflector & wheels */}
    <rect x={-64} y={-12} width={7} height={5} rx={1} fill="#8c232d" opacity={0.75} />
    <rect x={57} y={-12} width={7} height={5} rx={1} fill="#c4d6e8" opacity={0.45} />
    <circle cx={-38} cy={4} r={12} fill="#060c14" stroke="#456580" strokeWidth={2.2} />
    <circle cx={-38} cy={4} r={5} fill="#21384d" />
    <circle cx={38} cy={4} r={12} fill="#060c14" stroke="#456580" strokeWidth={2.2} />
    <circle cx={38} cy={4} r={5} fill="#21384d" />
  </g>
);

// Small family dog silhouette (Cinnamon — Yorkshire terrier sitting quietly on porch)
const SmallDogSilhouette = ({x, y, s = 1, opacity = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
    <ellipse cx={0} cy={3} rx={16} ry={4} fill="#02050a" opacity={0.65} />
    {/* Four short terrier legs */}
    <rect x={-11} y={-12} width={4} height={13} rx={2} fill="#09121e" />
    <rect x={-4} y={-11} width={4} height={12} rx={2} fill="#09121e" />
    <rect x={4} y={-12} width={4} height={13} rx={2} fill="#09121e" />
    <rect x={10} y={-11} width={4} height={12} rx={2} fill="#09121e" />
    {/* Small fluffy terrier body & tiny upright tail */}
    <ellipse cx={0} cy={-16} rx={14} ry={9} fill="#0d1826" stroke="#6d8ca8" strokeWidth={1.3} />
    <path d="M-13,-18 L-20,-26" stroke="#0d1826" strokeWidth={4} strokeLinecap="round" />
    {/* Head with two small perked ears */}
    <circle cx={12} cy={-26} r={8.5} fill="#0d1826" stroke="#6d8ca8" strokeWidth={1.3} />
    <polygon points="7,-32 10,-41 13,-33" fill="#0d1826" stroke="#6d8ca8" strokeWidth={1.1} />
    <polygon points="13,-32 17,-41 19,-32" fill="#0d1826" stroke="#6d8ca8" strokeWidth={1.1} />
    <circle cx={16} cy={-27} r={1.3} fill={AMBER} opacity={0.7} />
  </g>
);

// Clean anatomically correct distant walking silhouette (strictly 2 arms + 2 legs)
const WalkerSilhouette = ({
  x = 0,
  y = 0,
  s = 0.48,
  frame = 0,
  phase = 0,
  facing = 1,
  opacity = 1,
}) => {
  const fill = '#050d18';
  const stroke = 'rgba(165,208,232,0.48)';
  const stride = Math.sin(frame * 0.085 + phase) * 14;
  const armSwing = -stride * 0.7;
  const bob = Math.abs(Math.sin(frame * 0.085 + phase)) * 2.5;

  return (
    <g transform={`translate(${x},${y - bob}) scale(${facing * s},${s})`} opacity={opacity}>
      <ellipse cx={0} cy={5} rx={24} ry={5.5} fill="#02050c" opacity={0.58} />
      {/* Leg 1 */}
      <g transform={`translate(-7,-76) rotate(${stride})`}>
        <rect x={-6} y={0} width={12} height={72} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <ellipse cx={3} cy={74} rx={10} ry={4.2} fill="#030810" stroke={stroke} strokeWidth={1.5} />
      </g>
      {/* Leg 2 */}
      <g transform={`translate(7,-76) rotate(${-stride})`}>
        <rect x={-6} y={0} width={12} height={72} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <ellipse cx={3} cy={74} rx={10} ry={4.2} fill="#030810" stroke={stroke} strokeWidth={1.5} />
      </g>
      {/* Arm 1 */}
      <g transform={`translate(-18,-136) rotate(${armSwing + 8})`}>
        <rect x={-5.2} y={0} width={10.4} height={54} rx={5.2} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <circle cx={0} cy={56} r={5} fill={fill} stroke={stroke} strokeWidth={1.4} />
      </g>
      {/* Arm 2 */}
      <g transform={`translate(18,-136) rotate(${-armSwing - 8})`}>
        <rect x={-5.2} y={0} width={10.4} height={54} rx={5.2} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <circle cx={0} cy={56} r={5} fill={fill} stroke={stroke} strokeWidth={1.4} />
      </g>
      {/* Jacket/sweater torso */}
      <path d="M-20,-144 Q0,-152 20,-144 L23,-74 L-23,-74 Z" fill={fill} stroke={stroke} strokeWidth={2.2} />
      {/* Neck & head */}
      <rect x={-5} y={-158} width={10} height={14} fill={fill} />
      <circle cx={0} cy={-174} r={17} fill={fill} stroke={stroke} strokeWidth={2.2} />
    </g>
  );
};

// Main Hero Subject (1.0x): The East Delmar Street house in Springfield, Missouri
// with covered porch, shattered porch-light globe + glowing bulb, optional door ajar, three parked cars, and Cinnamon
const EastDelmarHouse = ({
  x = 415,
  y = 920,
  s = 1,
  frame = 0,
  shattered = true,
  doorAjar = false,
  showCars = true,
  showDog = false,
  interiorLit = true,
}) => {
  const breathe = 1 + Math.sin(frame * 0.04) * 0.04;

  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Quiet lawn & concrete driveway */}
      <rect x={-720} y={-24} width={1440} height={520} fill="url(#nfLawnGrad)" />
      {/* Concrete driveway sloping down-left from garage */}
      <polygon
        points="-260,18 280,18 420,390 -490,390"
        fill="url(#nfDrivewayGrad)"
        stroke="#223b52"
        strokeWidth={2}
      />
      {/* Sidewalk & front walkway leading to porch steps */}
      <polygon points="-25,18 65,18 115,175 -55,175" fill="#17283a" stroke="#294661" strokeWidth={1.5} />
      {/* Warm reflected amber porch glow on walkway & driveway */}
      <ellipse cx={22} cy={74} rx={138 * breathe} ry={48} fill="url(#nfLampPool)" opacity={0.78} />

      {/* Main single-story Springfield ranch house */}
      {/* Attached garage on right */}
      <rect x={156} y={-136} width={144} height={154} fill="url(#nfHouseWall)" stroke="#315270" strokeWidth={2.2} />
      <rect x={174} y={-106} width={108} height={124} fill="#0c1926" stroke="#2c4a66" strokeWidth={2} />
      {/* Garage horizontal panels */}
      {[-80, -54, -28, -2].map((gy, i) => (
        <line key={i} x1={176} y1={gy} x2={280} y2={gy} stroke="#1d354d" strokeWidth={2} />
      ))}

      {/* Main brick-and-siding house body */}
      <rect x={-230} y={-152} width={394} height={170} fill="url(#nfBrickWall)" stroke="#40566b" strokeWidth={2.4} />
      {/* Upper siding band */}
      <rect x={-230} y={-152} width={394} height={36} fill="url(#nfHouseWall)" />

      {/* Pitched shingled roof & chimney */}
      <rect x={84} y={-258} width={28} height={56} fill="#142333" stroke="#365773" strokeWidth={2} />
      <polygon
        points="-264,-148 -14,-256 322,-148"
        fill="url(#nfRoofGrad)"
        stroke="#396080"
        strokeWidth={2.8}
      />
      {/* Porch gable overhang */}
      <polygon
        points="-142,-132 14,-176 154,-132"
        fill="#132638"
        stroke="#466e8f"
        strokeWidth={2.4}
      />
      <rect x={-136} y={-136} width={282} height={14} fill="#1b3247" stroke="#4f7899" strokeWidth={1.8} />

      {/* Covered Porch Interior */}
      <rect x={-124} y={-122} width={258} height={140} fill="#121e2b" opacity={0.88} />
      {/* Warm amber glow cast inside porch ceiling & walls */}
      <ellipse cx={28} cy={-64} rx={124 * breathe} ry={82} fill="url(#nfPorchGlow)" opacity={0.55} />

      {/* Left picture window with curtains & warm living room glow */}
      <g transform="translate(-52,-68)">
        <rect x={-52} y={-36} width={104} height={74} rx={2} fill={interiorLit ? '#ffcf7d' : '#11263b'} opacity={interiorLit ? 0.72 : 0.9} stroke="#6387a6" strokeWidth={3} />
        {interiorLit && (
          <>
            {/* Soft curtain drapes & table lamp silhouette inside */}
            <path d="M-50,-34 Q-32,-4 -42,36 L-50,36 Z" fill="#3a2920" opacity={0.62} />
            <path d="M50,-34 Q32,-4 42,36 L50,36 Z" fill="#3a2920" opacity={0.62} />
            <polygon points="-8,12 8,12 12,-4 -12,-4" fill="#ffe9ad" opacity={0.9} />
            <rect x={-2} y={12} width={4} height={18} fill="#4d321c" />
          </>
        )}
        <line x1={-16} y1={-36} x2={-16} y2={38} stroke="#4e6f8c" strokeWidth={2.5} />
        <line x1={16} y1={-36} x2={16} y2={38} stroke="#4e6f8c" strokeWidth={2.5} />
      </g>

      {/* Far-left bedroom window (dark) */}
      <rect x={-204} y={-100} width={52} height={58} rx={2} fill="#0a1a2b" stroke="#3c5e7a" strokeWidth={2.5} />
      <line x1={-178} y1={-100} x2={-178} y2={-42} stroke="#284359" strokeWidth={2} />
      <line x1={-204} y1={-71} x2={-152} y2={-71} stroke="#284359" strokeWidth={2} />

      {/* Front Door (closed or unlocked & slightly ajar with interior glow) */}
      <g transform="translate(64,-44)">
        {/* Door frame */}
        <rect x={-28} y={-62} width={56} height={120} fill="#1b1414" stroke="#7c98b0" strokeWidth={3} />
        {doorAjar ? (
          <g>
            {/* Warm vertical interior light strip peeking through ajar unlocked door */}
            <rect x={-24} y={-58} width={16} height={114} fill="#ffcf78" opacity={0.86} />
            {/* Swung-in door panel */}
            <polygon points="-8,-58 24,-52 24,52 -8,58" fill="#2c2424" stroke="#859eb3" strokeWidth={2} />
            <rect x={-2} y={-44} width={20} height={38} fill="#ffda8f" opacity={0.38} />
            <circle cx={-3} cy={4} r={3} fill={GOLD} />
          </g>
        ) : (
          <g>
            <rect x={-24} y={-58} width={48} height={114} fill="#252024" stroke="#6f8ba3" strokeWidth={2} />
            <rect x={-14} y={-46} width={28} height={38} fill="#ffcf7d" opacity={0.45} stroke="#5d788f" strokeWidth={1.5} />
            <circle cx={-16} cy={4} r={3} fill={GOLD} />
          </g>
        )}
      </g>

      {/* Porch Columns & Steps */}
      <rect x={-128} y={-124} width={13} height={140} fill="#9eb4c7" opacity={0.78} />
      <rect x={126} y={-124} width={13} height={140} fill="#9eb4c7" opacity={0.78} />
      {/* Porch concrete steps & iron handrail */}
      <rect x={-134} y={12} width={276} height={12} fill="#23374a" stroke="#476885" strokeWidth={1.6} />
      <rect x={16} y={24} width={94} height={10} fill="#1c2f40" stroke="#3c5a75" strokeWidth={1.4} />
      <rect x={10} y={34} width={106} height={11} fill="#162636" stroke="#35526b" strokeWidth={1.4} />
      <path d="M114,-22 L114,38 M114,-20 L132,38" stroke="#4f6d87" strokeWidth={2.5} fill="none" />

      {/* Front foundation shrubs */}
      <ellipse cx={-162} cy={14} rx={54} ry={22} fill="#06121e" stroke="#18334a" strokeWidth={1.6} />
      <ellipse cx={-62} cy={22} rx={48} ry={18} fill="#06121e" stroke="#18334a" strokeWidth={1.6} />

      {/* Porch Light (shattered globe + intact glowing bulb) */}
      <PorchLightFixture x={18} y={-96} s={1.08} shattered={shattered} frame={frame} />

      {/* Cinnamon (small family dog silhouette waiting on porch steps) */}
      {showDog && <SmallDogSilhouette x={42} y={24} s={0.95} />}

      {/* Three parked cars along the driveway & curb */}
      {showCars && (
        <g>
          {/* Car 1 (furthest up driveway): silver/blue-gray coupe */}
          <SuburbCar x={-232} y={56} s={0.86} variant="coupe" bodyFill="#192d42" rimStroke="#527b9e" />
          {/* Car 2 (mid driveway): maroon/dark station wagon */}
          <SuburbCar x={-168} y={96} s={0.98} variant="wagon" bodyFill="#291a26" rimStroke="#6e4b5f" />
          {/* Car 3 (lower driveway/curb): dark blue-slate 1990s sedan */}
          <SuburbCar x={-278} y={134} s={1.08} variant="sedan" bodyFill="#132538" rimStroke="#4e799c" />
        </g>
      )}
    </g>
  );
};

// FAR LAYER (0.15x): Overscanned Missouri suburb night sky, static stars (zero flicker),
// pale moon with halo, slow clouds, distant tree canopies & neighbourhood rooftops
const FarSkyLayer = ({
  cam,
  frame,
  moonX = 560,
  moonY = 195,
  moonR = 40,
  mode = 'suburb', // 'suburb' | 'bright' | 'night'
  showMoon = true,
  showHorizon = true,
  horizonY = 760,
}) => {
  const cloud1 = ((frame * 0.22) % 1360) - 260;
  const cloud2 = ((frame * 0.15 + 640) % 1360) - 260;
  const veilDrift = Math.sin(frame * 0.02) * 30;
  const skyGrad =
    mode === 'bright' ? 'url(#nfSuburbSky)' : mode === 'night' ? 'url(#nfDeepNightSky)' : 'url(#nfSky)';
  const cloudFill = mode === 'night' ? '#0a1728' : '#10263d';
  const cloudRim = mode === 'night' ? '#1e3957' : '#2d5778';
  const starOp = mode === 'night' ? 0.88 : 0.78;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Static starfield (zero flicker) */}
      <g opacity={starOp}>
        {Array.from({length: 92}).map((_, i) => {
          const sx = -200 + rnd(i, 11) * 1120;
          const sy = -140 + rnd(i, 12) * 620;
          const r = 0.7 + rnd(i, 13) * 1.4;
          const baseOp = 0.24 + rnd(i, 15) * 0.56;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#d6efff" opacity={baseOp} />;
        })}
      </g>

      {/* Subtle slow-drifting humid night sky ribbon */}
      <path
        d={`M${-240 + veilDrift},275 Q140,210 390,255 Q670,300 980,225 L980,330 Q660,395 380,345 Q120,305 ${-240 + veilDrift},370 Z`}
        fill="url(#nfNightVeil)"
        opacity={mode === 'night' ? 0.45 : 0.8}
      />

      {/* Pale Missouri full/gibbous moon */}
      {showMoon && (
        <g transform={`translate(${moonX},${moonY})`}>
          <circle r={moonR * 3.1} fill="url(#nfMoonHalo)" opacity={0.86} />
          <circle r={moonR} fill="#e6f0f8" opacity={0.86} />
          <circle cx={-moonR * 0.22} cy={-moonR * 0.16} r={moonR * 0.22} fill="#aec4d6" opacity={0.28} />
          <circle cx={moonR * 0.24} cy={moonR * 0.18} r={moonR * 0.15} fill="#aec4d6" opacity={0.24} />
        </g>
      )}

      {/* Slow drifting night clouds */}
      <g opacity={0.5}>
        {[
          {x: cloud1, y: 230, s: 1.04},
          {x: cloud1 - 1360, y: 230, s: 1.04},
          {x: cloud2, y: 365, s: 0.94},
          {x: cloud2 - 1360, y: 365, s: 0.94},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-220,18 Q-154,-24 -76,-10 Q-8,-40 74,-16 Q148,-30 222,12 Q246,26 212,36 L-220,36 Q-248,28 -220,18 Z"
              fill={cloudFill}
            />
            <path
              d="M-188,12 Q-130,-16 -66,-8 Q-4,-32 72,-12 Q136,-22 194,6"
              fill="none"
              stroke={cloudRim}
              strokeWidth={2}
              opacity={0.46}
            />
          </g>
        ))}
      </g>

      {/* Far suburban horizon: distant trees & Springfield rooftops */}
      {showHorizon && (
        <g>
          {/* Distant treed ridge & rooftop silhouettes */}
          <path
            d={`M-260,${horizonY} Q-180,${horizonY - 125} -85,${horizonY - 95} Q10,${horizonY - 145} 115,${horizonY - 82}
                L140,${horizonY - 110} L205,${horizonY - 110} L235,${horizonY - 78}
                Q315,${horizonY - 140} 415,${horizonY - 88}
                L445,${horizonY - 118} L510,${horizonY - 118} L545,${horizonY - 82}
                Q660,${horizonY - 150} 790,${horizonY - 98} Q920,${horizonY - 138} 1060,${horizonY - 85}
                L1060,1480 L-260,1480 Z`}
            fill="#07182b"
            stroke="#1e405e"
            strokeWidth={1.8}
          />
          {/* Distant pitched roof gables along far street */}
          <polygon points="-95,702 -45,668 5,702" fill="#091d33" stroke="#244869" strokeWidth={1.4} />
          <polygon points="245,706 302,672 358,706" fill="#091d33" stroke="#244869" strokeWidth={1.4} />
          <polygon points="565,700 622,664 680,700" fill="#091d33" stroke="#244869" strokeWidth={1.4} />
          {/* Soft suburban night mist above horizon */}
          <rect x={-260} y={horizonY - 115} width={1240} height={210} fill="url(#nfHorizonHaze)" />
        </g>
      )}
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Neighbouring suburban houses, trees, utility lines & glowing streetlamp
const MidSuburbLayer = ({
  cam,
  frame,
  baseY = 815,
  lampX = 112,
  showNeighbours = true,
}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.MID}>
    {/* Distant suburban road & opposite lawn */}
    <rect x={-320} y={baseY - 18} width={1380} height={580} fill="#061220" />
    <rect x={-320} y={baseY + 2} width={1380} height={62} fill="#0d1e30" stroke="#1f3b54" strokeWidth={1.5} />

    {/* Overhead suburban utility power lines */}
    <path
      d={`M-280,${baseY - 190} Q80,${baseY - 160} 420,${baseY - 182} Q740,${baseY - 156} 1040,${baseY - 188}`}
      fill="none"
      stroke="#23425e"
      strokeWidth={1.5}
      opacity={0.72}
    />
    <path
      d={`M-280,${baseY - 176} Q80,${baseY - 144} 420,${baseY - 168} Q740,${baseY - 142} 1040,${baseY - 174}`}
      fill="none"
      stroke="#1c364f"
      strokeWidth={1.2}
      opacity={0.62}
    />

    {/* Midground Missouri oak & maple trees */}
    {[
      {x: -175, y: baseY + 6, h: 205, w: 128},
      {x: -42, y: baseY + 4, h: 175, w: 112},
      {x: 248, y: baseY + 2, h: 165, w: 108},
      {x: 590, y: baseY + 6, h: 190, w: 124},
      {x: 785, y: baseY + 8, h: 215, w: 136},
    ].map((t, idx) => (
      <SuburbTree key={idx} x={t.x} y={t.y} h={t.h} w={t.w} fill="#04101d" stroke="#16324a" />
    ))}

    {/* Neighbouring Springfield houses across / down East Delmar */}
    {showNeighbours && (
      <g>
        <NeighbourHouse x={-110} y={baseY + 4} s={0.92} litWindow={false} />
        <NeighbourHouse x={175} y={baseY + 2} s={0.86} litWindow />
        <NeighbourHouse x={665} y={baseY + 4} s={0.94} litWindow={false} flip />
      </g>
    )}

    {/* Glowing amber streetlamp casting soft warm cone down the street */}
    <StreetLamp x={lampX} y={baseY + 12} h={195} frame={frame} s={0.95} />
  </ParallaxLayer>
);

// FOREGROUND LAYER (1.72x blurred framing suburban oak branches/hedges + 1.95x mist drifting in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'branches', // 'branches' | 'porch' | 'archive'
  fogOpacity = 0.24,
  fogY = 820,
}) => {
  const fogX1 = -340 + ((frame * 1.18) % 1560);
  const fogX2 = -340 + ((frame * 0.82 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 0.96 + 420) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.92}>
          {mode === 'branches' && (
            <g>
              {/* Overhanging blurred oak branches in upper corners */}
              <path
                d="M-280,-120 L215,-120 Q120,25 -18,88 Q-120,132 -280,152 Z"
                fill="#02070f"
                opacity={0.88}
              />
              <path
                d="M1000,-120 L515,-120 Q610,32 748,96 Q860,140 1000,160 Z"
                fill="#02070f"
                opacity={0.88}
              />
              {/* Blurred lower suburban shrubs / curb framing */}
              <path d="M-320,1500 L-320,1045 Q-115,990 95,1120 L165,1500 Z" fill="#02060e" />
              <path d="M1040,1500 L1040,1040 Q835,990 625,1120 L555,1500 Z" fill="#02060e" />
            </g>
          )}
          {mode === 'porch' && (
            <g>
              {/* Overhanging dark leaf clusters & porch edge framing */}
              <path d="M-280,-120 L165,-120 Q65,40 -75,118 L-280,154 Z" fill="#02060e" opacity={0.86} />
              <path d="M1000,-120 L565,-120 Q665,40 805,118 L1000,154 Z" fill="#02060e" opacity={0.86} />
              <path d="M-320,1500 L-320,1075 L165,1140 L215,1500 Z" fill="#02060d" />
              <path d="M1040,1500 L1040,1075 L555,1140 L505,1500 Z" fill="#02060d" />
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

      {/* Suburban night mist crossing in front of subject (1.95x depth) */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#nfFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={360} ry={46} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={360} ry={46} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 122} rx={400} ry={54} fill="url(#nfFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 122} rx={400} ry={54} fill="url(#nfFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX3} cy={fogY - 94} rx={280} ry={34} fill="url(#nfFogBand)" opacity={fogOpacity * 0.56} />
          </g>
        </ParallaxLayer>
      )}
    </>
  );
};

// Monospace Night File DateStamp (reused verbatim from reference)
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
// House at night with glowing porch light, THE PORCH LIGHT big title,
// card SPRINGFIELD / MISSOURI.
// Camera: Left-to-right pan (-54 -> +54), gentle upward tilt (+18 -> -16), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [220, 230], [1, 0], clamp);
  const cam = makeCam(frame, 0, 230, -54, 54, 18, -16, -0.02, 0.09);

  const titleIn = interpolate(frame, [8, 34], [0, 1], clamp);
  const titleScale = interpolate(frame, [8, 38], [1.14, 1], clamp);
  const subIn = interpolate(frame, [34, 60], [0, 1], clamp);
  const cardIn = interpolate(frame, [64, 96], [0, 1], clamp);
  const cardY = interpolate(frame, [64, 98], [468, 436], clamp) + Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={195} moonR={40} mode="suburb" horizonY={755} />
        <MidSuburbLayer cam={cam} frame={frame} baseY={805} lampX={108} showNeighbours />

        {/* Main layer (1.0x): East Delmar Street house with glowing porch light & three cars */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <EastDelmarHouse x={410} y={915} s={1.02} frame={frame} shattered={false} doorAjar={false} showCars />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="branches" fogOpacity={0.28} fogY={825} />

        <DateStamp line1="JUNE 6, 1992" line2="EAST DELMAR STREET" />

        {/* Big Title: THE PORCH LIGHT */}
        <g transform={`translate(360,266) scale(${titleScale}) translate(-360,-266)`} opacity={titleIn}>
          <text
            x={360}
            y={266}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={64}
            letterSpacing={2}
            fill={GOLD}
            stroke="#040812"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE PORCH LIGHT
          </text>
        </g>
        <text
          x={360}
          y={316}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={22}
          letterSpacing={2.5}
          fill={CREAM}
          opacity={subIn}
        >
          THREE WOMEN VANISHED WITHOUT A TRACE
        </text>

        {/* Location Card: SPRINGFIELD / MISSOURI */}
        <g transform={`translate(360,${cardY}) rotate(-1.2)`} opacity={cardIn}>
          <rect x={-214} y={-62} width={440} height={134} rx={10} fill="#02060d" opacity={0.78} />
          <rect x={-220} y={-68} width={440} height={134} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
          <rect x={-220} y={-68} width={440} height={34} rx={4} fill="#102030" />
          <text x={0} y={-45} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.5}>
            CASE LOCATION • 1717 E. DELMAR
          </text>
          <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38} fill="#122030" letterSpacing={3}>
            SPRINGFIELD
          </text>
          <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED} letterSpacing={4}>
            MISSOURI
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (7.2 - 30.0s | frames 215 - 900): GRADUATION NIGHT
// Framed porch-sim.jpg photo card mid-beat, DateStamp JUNE 6 1992 / GRADUATION,
// three name cards SHERRILL 47 / SUZIE 19 / STACY 18, text GRADUATION NIGHT.
// Camera: Right-to-left pan (+56 -> -56), gentle downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2Graduation = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 215, 226, 890, 900);
  const cam = makeCam(frame, 215, 900, 56, -56, -12, 14, 0, 0.08);

  const headerIn = interpolate(frame, [235, 265], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  // Framed photo card (porch-sim.jpg) mid-beat (f295 - f545)
  const photoOp = fadeWin(frame, 295, 322, 518, 545);
  const photoZoom = 1.02 + interpolate(frame, [295, 545], [0, 0.08], clamp);
  const photoPanY = interpolate(frame, [295, 545], [-8, 10], clamp);

  // Three name cards (SHERRILL 47 / SUZIE 19 / STACY 18) appearing cleanly after photo card
  const card1In = interpolate(frame, [548, 580], [0, 1], clamp);
  const card2In = interpolate(frame, [576, 608], [0, 1], clamp);
  const card3In = interpolate(frame, [604, 636], [0, 1], clamp);
  const noteIn = interpolate(frame, [660, 692], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={155} moonY={190} moonR={38} mode="bright" horizonY={755} />
        <MidSuburbLayer cam={cam} frame={frame} baseY={805} lampX={555} showNeighbours />

        {/* Main layer (1.0x): East Delmar Street house glowing warmly on graduation night */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <EastDelmarHouse x={402} y={918} s={1.0} frame={frame} shattered={false} doorAjar={false} showCars />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="branches" fogOpacity={0.24} fogY={820} />

        <DateStamp line1="JUNE 6 1992" line2="GRADUATION" />
        <BigText y={242} text="GRADUATION NIGHT" size={46} color={GOLD} opacity={headerIn} />

        {/* Three Name Cards: SHERRILL 47 / SUZIE 19 / STACY 18 */}
        <g transform={`translate(0,${floatY})`}>
          {[
            {role: 'MOTHER', name: 'SHERRILL', sub: 'LEVITT', age: '47', x: 136, rot: -1.5, opCard: card1In},
            {role: 'GRADUATE', name: 'SUZIE', sub: 'STREETER', age: '19', x: 360, rot: 0, opCard: card2In},
            {role: 'GRADUATE', name: 'STACY', sub: 'McCALL', age: '18', x: 584, rot: 1.5, opCard: card3In},
          ].map((c, idx) => (
            <g key={idx} transform={`translate(${c.x},405) rotate(${c.rot})`} opacity={c.opCard}>
              <rect x={-94} y={-88} width={196} height={184} rx={8} fill="#02060d" opacity={0.76} />
              <rect x={-98} y={-92} width={196} height={184} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
              <rect x={-98} y={-92} width={196} height={34} rx={3} fill="#102233" />
              <text x={0} y={-69} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
                {c.role}
              </text>
              <text
                x={0}
                y={-18}
                textAnchor="middle"
                fontFamily={MONO}
                fontWeight={900}
                fontSize={idx === 0 ? 27 : 31}
                fill="#122030"
                letterSpacing={1.5}
              >
                {c.name}
              </text>
              <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill="#3c4f61" letterSpacing={1.5}>
                {c.sub}
              </text>
              <line x1={-70} y1={24} x2={70} y2={24} stroke="#b8ae9c" strokeWidth={2} />
              <text x={0} y={70} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill={RED} letterSpacing={2}>
                {c.age}
              </text>
            </g>
          ))}
        </g>

        {/* Timeline sub-note bar beneath the three name cards */}
        <g transform={`translate(360,${554 + floatY})`} opacity={noteIn}>
          <rect x={-268} y={-28} width={536} height={56} rx={8} fill="#081626" fillOpacity={0.88} stroke={GOLD} strokeWidth={2.5} />
          <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill={CREAM} letterSpacing={1.8}>
            KICKAPOO HIGH • LAST CALL 11:15 PM
          </text>
        </g>

        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (porch-sim.jpg, cream border, no simulation label) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 282,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '10px 10px 34px 10px',
            borderRadius: 8,
            boxShadow: '0 20px 50px rgba(0,0,0,0.86)',
            transform: 'rotate(-1.2deg)',
          }}
        >
          <div
            style={{
              width: 360,
              height: 410,
              overflow: 'hidden',
              borderRadius: 3,
              backgroundColor: '#06121f',
            }}
          >
            <Img
              src={staticFile('porch-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 56%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
                filter: 'saturate(0.95) contrast(1.04) brightness(0.96)',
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
              letterSpacing: 2.2,
              color: '#182433',
            }}
          >
            EAST DELMAR ST • SPRINGFIELD
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (29.5 - 37.3s | frames 885 - 1120): 2 A.M.
// Two distant silhouettes walking toward house, clock card 2:00 AM,
// text FOLLOW ME TO MY HOUSE.
// Camera: Diagonal push-in Left-to-right (-44 -> +44), upward tilt (+16 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene3TwoAM = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 885, 896, 1110, 1120);
  const cam = makeCam(frame, 885, 1120, -44, 44, 16, -14, -0.02, 0.09);

  const headerIn = interpolate(frame, [896, 924], [0, 1], clamp);
  const clockIn = interpolate(frame, [910, 940], [0, 1], clamp);
  const clockY = interpolate(frame, [910, 944], [462, 424], clamp) + Math.sin(frame * 0.045) * 3;

  // Two distant silhouettes walking smoothly along the walkway toward the porch
  const walkT = smoothGlide(interpolate(frame, [885, 1118], [0, 1], clamp));
  const w1X = 112 + walkT * 195;
  const w1Y = 988 - walkT * 42;
  const w2X = 62 + walkT * 185;
  const w2Y = 994 - walkT * 40;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={185} moonR={36} mode="night" horizonY={755} />
        <MidSuburbLayer cam={cam} frame={frame} baseY={805} lampX={88} showNeighbours />

        {/* Main layer (1.0x): East Delmar house + two distant silhouettes walking toward porch */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <EastDelmarHouse x={430} y={915} s={1.0} frame={frame} shattered={false} doorAjar={false} showCars />

          {/* Two distant silhouettes walking toward the house (clean 2 arms + 2 legs) */}
          <WalkerSilhouette x={w2X} y={w2Y} s={0.44} frame={frame} phase={1.4} facing={1} />
          <WalkerSilhouette x={w1X} y={w1Y} s={0.46} frame={frame} phase={0} facing={1} />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="branches" fogOpacity={0.28} fogY={830} />

        <DateStamp line1="JUNE 7 1992" line2="EAST DELMAR STREET" />
        <BigText y={248} text="FOLLOW ME TO MY HOUSE" size={40} color={GOLD} opacity={headerIn} />

        {/* Archival Clock Card: 2:00 AM */}
        <g transform={`translate(360,${clockY}) rotate(1.1)`} opacity={clockIn}>
          <rect x={-224} y={-92} width={460} height={192} rx={10} fill="#02060d" opacity={0.82} />
          <rect x={-230} y={-98} width={460} height={192} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4.5} />
          <rect x={-230} y={-98} width={460} height={40} rx={4} fill="#102030" />
          <text x={0} y={-72} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={GOLD} letterSpacing={2.5}>
            APPROXIMATE ARRIVAL TIME
          </text>

          {/* Dark digital clock display box */}
          <rect x={-190} y={-42} width={380} height={82} rx={6} fill="#081320" stroke="#2d4c66" strokeWidth={2.5} />
          <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={60} fill={AMBER} letterSpacing={4}>
            2:00 AM
          </text>

          <text x={0} y={72} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill="#26384a" letterSpacing={1.8}>
            SUZIE &amp; STACY HEADED HOME
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (36.8 - 52.7s | frames 1105 - 1580): MORNING
// Unlocked door ajar, three cars, purses/keys/dog cards, stamp $900 LEFT BEHIND,
// text ALL THREE GONE.
// Camera: Wide tracking Right-to-left (+50 -> -50), downward settle (-14 -> +14), dolly-out (+0.08 -> -0.02)
// ============================================================================
const Scene4Morning = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1105, 1116, 1570, 1580);
  const cam = makeCam(frame, 1105, 1580, 50, -50, -14, 14, 0.08, -0.02);

  const headerIn = interpolate(frame, [1116, 1144], [0, 1], clamp);
  const card1In = interpolate(frame, [1135, 1165], [0, 1], clamp);
  const card2In = interpolate(frame, [1165, 1195], [0, 1], clamp);
  const card3In = interpolate(frame, [1195, 1225], [0, 1], clamp);

  // Stamp $900 LEFT BEHIND timed to narration ("Sherrill's purse still held almost $900" ~ f1298)
  const stampIn = interpolate(frame, [1292, 1320], [0, 1], clamp);
  const stampScale = interpolate(frame, [1292, 1324], [1.4, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={160} moonY={185} moonR={36} mode="bright" horizonY={755} />
        <MidSuburbLayer cam={cam} frame={frame} baseY={805} lampX={568} showNeighbours />

        {/* Main layer (1.0x): Unlocked door ajar, three cars parked, Cinnamon sitting on porch steps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <EastDelmarHouse
            x={406}
            y={918}
            s={1.02}
            frame={frame}
            shattered
            doorAjar
            showCars
            showDog
            interiorLit
          />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="branches" fogOpacity={0.22} fogY={825} />

        <DateStamp line1="JUNE 7 1992" line2="9:00 AM • DOOR UNLOCKED" />
        <BigText y={246} text="ALL THREE GONE" size={48} color={GOLD} opacity={headerIn} />

        {/* Three Evidence Cards: PURSES / KEYS / CINNAMON (DOG) */}
        <g transform={`translate(0,${floatY})`}>
          {/* Card 1: PURSES */}
          <g transform="translate(136,412) rotate(-1.5)" opacity={card1In}>
            <rect x={-94} y={-92} width={196} height={192} rx={8} fill="#02060d" opacity={0.76} />
            <rect x={-98} y={-96} width={196} height={192} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
            <rect x={-86} y={-84} width={172} height={106} rx={4} fill="#0a1c2e" />
            {/* Purse vector icon */}
            <g transform="translate(0,-24)">
              <path d="M-20,-24 C-20,-46 20,-46 20,-24" fill="none" stroke={GOLD} strokeWidth={4} />
              <rect x={-36} y={-24} width={72} height={46} rx={8} fill="#2e3f52" stroke={CREAM} strokeWidth={2.5} />
              <path d="M-36,-6 Q0,8 36,-6" fill="none" stroke={GOLD} strokeWidth={2.5} />
              <rect x={-6} y={-3} width={12} height={10} rx={2} fill={GOLD} />
            </g>
            <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={23} fill="#122030" letterSpacing={2}>
              PURSES
            </text>
            <text x={0} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill={RED} letterSpacing={1.5}>
              LINED UP INSIDE
            </text>
          </g>

          {/* Card 2: KEYS */}
          <g transform="translate(360,412)" opacity={card2In}>
            <rect x={-94} y={-92} width={196} height={192} rx={8} fill="#02060d" opacity={0.76} />
            <rect x={-98} y={-96} width={196} height={192} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
            <rect x={-86} y={-84} width={172} height={106} rx={4} fill="#0a1c2e" />
            {/* Car & house keys icon */}
            <g transform="translate(-4,-30) rotate(-18)">
              <circle cx={-26} cy={0} r={16} fill="none" stroke={GOLD} strokeWidth={4.5} />
              <circle cx={-26} cy={0} r={5} fill="#0a1c2e" />
              <line x1={-10} y1={0} x2={46} y2={0} stroke={GOLD} strokeWidth={5.5} strokeLinecap="round" />
              <line x1={22} y1={0} x2={22} y2={13} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
              <line x1={36} y1={0} x2={36} y2={16} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
            </g>
            <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={23} fill="#122030" letterSpacing={2}>
              KEYS
            </text>
            <text x={0} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill={RED} letterSpacing={1.5}>
              3 CARS PARKED
            </text>
          </g>

          {/* Card 3: DOG (CINNAMON) */}
          <g transform="translate(584,412) rotate(1.5)" opacity={card3In}>
            <rect x={-94} y={-92} width={196} height={192} rx={8} fill="#02060d" opacity={0.76} />
            <rect x={-98} y={-96} width={196} height={192} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
            <rect x={-86} y={-84} width={172} height={106} rx={4} fill="#0a1c2e" />
            {/* Small dog silhouette inside card */}
            <SmallDogSilhouette x={-4} y={-2} s={1.65} />
            <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={23} fill="#122030" letterSpacing={2}>
              DOG
            </text>
            <text x={0} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill={RED} letterSpacing={1.5}>
              CINNAMON ALONE
            </text>
          </g>
        </g>

        {/* Red Stamp: $900 LEFT BEHIND */}
        <g transform={`translate(360,${585 + floatY}) rotate(-3) scale(${stampScale})`} opacity={stampIn}>
          <rect x={-232} y={-36} width={464} height={72} rx={8} fill={CREAM} fillOpacity={0.92} stroke={RED} strokeWidth={5.5} />
          <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={RED} letterSpacing={3}>
            $900 LEFT BEHIND
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (52.2 - 65.3s | frames 1565 - 1960): THE GLOBE
// Close porch light: shattered glass globe + intact glowing bulb,
// answering machine card MESSAGE ERASED, stamp NO SIGN OF STRUGGLE,
// text ONLY THE GLOBE BROKE.
// Camera: Diagonal drift Left-to-right (-42 -> +42), upward rise (+14 -> -14), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene5TheGlobe = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1565, 1576, 1950, 1960);
  const cam = makeCam(frame, 1565, 1960, -42, 42, 14, -14, -0.02, 0.09);

  const headerIn = interpolate(frame, [1575, 1604], [0, 1], clamp);
  const stampIn = interpolate(frame, [1595, 1624], [0, 1], clamp);
  const stampScale = interpolate(frame, [1595, 1628], [1.4, 1], clamp);

  // Answering machine card MESSAGE ERASED aligned to narration (~f1702-f1820)
  const machineIn = interpolate(frame, [1695, 1726], [0, 1], clamp);
  const machineY = interpolate(frame, [1695, 1730], [748, 704], clamp) + Math.sin(frame * 0.045) * 3;
  const erasedStampIn = interpolate(frame, [1768, 1796], [0, 1], clamp);
  const erasedScale = interpolate(frame, [1768, 1800], [1.36, 1], clamp);

  const breathe = 1 + Math.sin(frame * 0.044) * 0.055;
  const reelAngle = (frame * 1.4) % 360;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={175} moonR={36} mode="night" horizonY={770} />
        <MidSuburbLayer cam={cam} frame={frame} baseY={820} lampX={96} showNeighbours />

        {/* Main layer (1.0x): Close-up Porch Overhang & Shattered Glass Globe with Intact Glowing Bulb */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Brick house wall & porch ceiling beam in close perspective */}
          <rect x={-160} y={-80} width={1040} height={240} fill="#0c1926" stroke="#2f5270" strokeWidth={3} />
          <rect x={470} y={140} width={420} height={1060} fill="url(#nfBrickWall)" stroke="#3e566e" strokeWidth={3} />
          {/* Porch horizontal siding strip & door frame on right */}
          <rect x={540} y={240} width={190} height={820} fill="#141e2b" stroke="#5c7b96" strokeWidth={3.5} />

          {/* Large Hero Close-Up of the Shattered Porch Light Globe & Intact Glowing Bulb */}
          <g transform="translate(360,458)">
            {/* Broad warm amber light halo (slow sin motion, NEVER flickers) */}
            <circle cx={0} cy={40} r={260 * breathe} fill="url(#nfPorchGlow)" opacity={0.86} />
            <circle cx={0} cy={40} r={130 * breathe} fill="url(#nfBulbCore)" opacity={0.74} />

            {/* Porch ceiling drop rod & brass sconce fixture */}
            <rect x={-8} y={-298} width={16} height={186} fill="#1b2d3e" stroke="#4f7491" strokeWidth={2} />
            <path d="M-54,-114 L54,-114 L42,-82 L-42,-82 Z" fill="#5e4422" stroke="#d4a44e" strokeWidth={3} />
            <rect x={-36} y={-82} width={72} height={22} rx={3} fill="#3d2c15" stroke="#c29240" strokeWidth={2.5} />

            {/* Intact glowing incandescent glass bulb hanging cleanly inside */}
            <g transform="translate(0,18)">
              {/* Screw base */}
              <rect x={-18} y={-78} width={36} height={26} rx={3} fill="#8a7448" stroke="#e0c27d" strokeWidth={2} />
              <line x1={-16} y1={-69} x2={16} y2={-69} stroke="#4a3c20" strokeWidth={2} />
              <line x1={-16} y1={-60} x2={16} y2={-60} stroke="#4a3c20" strokeWidth={2} />
              {/* Bulb glass envelope */}
              <path
                d="M-16,-52 C-16,-32 -44,-14 -44,24 C-44,54 -24,74 0,74 C24,74 44,54 44,24 C44,-14 16,-32 16,-52 Z"
                fill="url(#nfBulbCore)"
                stroke="#ffe9ad"
                strokeWidth={2.5}
              />
              {/* Glowing filament wires */}
              <path d="M-10,-46 L-14,16 M10,-46 L14,16" stroke="#ffcf6b" strokeWidth={2.2} fill="none" />
              <path
                d="M-14,16 Q-7,4 0,16 Q7,4 14,16"
                fill="none"
                stroke="#ffffff"
                strokeWidth={3.6}
                strokeLinecap="round"
              />
              <circle cx={0} cy={14} r={18} fill="#ffffff" opacity={0.48} />
            </g>

            {/* Shattered glass globe: remaining broken upper crown with jagged edges */}
            <path
              d="M-50,-60 C-94,-32 -106,18 -86,68 L-64,34 L-44,64 L-24,26 L-4,56 L18,22 L42,62 L64,30 L88,62 C106,16 94,-32 50,-60 Z"
              fill="#d6efff"
              fillOpacity={0.22}
              stroke="#eef8ff"
              strokeWidth={3}
              strokeLinejoin="round"
            />
            {/* Highlight fracture veins across remaining glass */}
            <path
              d="M-56,-42 L-38,14 L-64,34 M36,-44 L22,12 L42,62 M-10,-52 L-4,26 M68,-26 L54,20"
              fill="none"
              stroke="#ffffff"
              strokeWidth={1.6}
              opacity={0.72}
            />
            {/* Faint dashed outline showing missing lower half of shattered globe */}
            <path
              d="M-84,74 C-72,118 -40,142 0,142 C40,142 72,118 84,74"
              fill="none"
              stroke="#9ecbe0"
              strokeWidth={2}
              strokeDasharray="8 8"
              opacity={0.44}
            />
          </g>

          {/* Swept-up glass note strip on dark porch floor below */}
          <g transform="translate(360,956)">
            <rect x={-230} y={-24} width={460} height={48} rx={6} fill="#081524" fillOpacity={0.84} stroke="#366280" strokeWidth={2} />
            <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
              BROKEN GLASS SWEPT UP • BULB INTACT
            </text>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="porch" fogOpacity={0.22} fogY={845} />

        <DateStamp line1="EAST DELMAR ST" line2="THE PORCH LIGHT" />
        <BigText y={244} text="ONLY THE GLOBE BROKE" size={42} color={GOLD} opacity={headerIn} />

        {/* Red Stamp: NO SIGN OF STRUGGLE */}
        <g transform={`translate(360,318) rotate(-2.5) scale(${stampScale})`} opacity={stampIn}>
          <rect x={-236} y={-32} width={472} height={64} rx={8} fill={CREAM} fillOpacity={0.9} stroke={RED} strokeWidth={5} />
          <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={RED} letterSpacing={3}>
            NO SIGN OF STRUGGLE
          </text>
        </g>

        {/* Answering Machine Evidence Card: MESSAGE ERASED */}
        <g transform={`translate(360,${machineY}) rotate(1.1)`} opacity={machineIn}>
          <rect x={-244} y={-106} width={500} height={222} rx={10} fill="#02060d" opacity={0.84} />
          <rect x={-250} y={-112} width={500} height={222} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4} />
          <rect x={-250} y={-112} width={500} height={38} rx={4} fill="#102030" />
          <text x={0} y={-87} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={GOLD} letterSpacing={2.5}>
            ANSWERING MACHINE • TAPE LOG
          </text>

          {/* 1990s Cassette Answering Machine Graphic */}
          <rect x={-216} y={-58} width={432} height={92} rx={6} fill="#122130" stroke="#3b5e7a" strokeWidth={2.5} />
          {/* Dual cassette window */}
          <rect x={-188} y={-40} width={174} height={56} rx={4} fill="#07111c" stroke="#4f7491" strokeWidth={2} />
          {[-142, -60].map((rx, idx) => (
            <g key={idx} transform={`translate(${rx},-12) rotate(${reelAngle})`}>
              <circle r={17} fill="#1c3247" stroke={CREAM} strokeWidth={2} />
              <circle r={6} fill="#07111c" />
              <line x1={-12} y1={0} x2={12} y2={0} stroke={GOLD} strokeWidth={2} />
            </g>
          ))}
          {/* Right counter & status LED */}
          <rect x={16} y={-40} width={176} height={56} rx={4} fill="#07111c" stroke="#36556e" strokeWidth={2} />
          <circle cx={42} cy={-12} r={7} fill={RED} />
          <text x={118} y={-4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={AMBER} letterSpacing={3}>
            00:00
          </text>

          {/* MESSAGE ERASED Stamp */}
          <g transform={`translate(0,72) rotate(-2) scale(${erasedScale})`} opacity={erasedStampIn}>
            <rect x={-196} y={-24} width={392} height={48} rx={6} fill={CREAM} fillOpacity={0.94} stroke={RED} strokeWidth={4.5} />
            <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={RED} letterSpacing={3.5}>
              MESSAGE ERASED
            </text>
          </g>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (64.8 - 74.5s | frames 1945 - 2235): ARCHIVE NOTES CARD SEGMENT
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps STILL MISSING / CASE OPEN,
// question WHAT HAPPENED THAT NIGHT?
// Camera: Right-to-left drift (+40 -> -40), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene6ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1945, 1956, 2225, 2235);
  const cam = makeCam(frame, 1945, 2235, 40, -40, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [1952, 1982], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2040, 2070], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2040, 2074], [1.44, 1], clamp);
  const stamp2In = interpolate(frame, [2116, 2146], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2116, 2150], [1.24, 1], clamp);
  const questionIn = interpolate(frame, [2160, 2192], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={40} mode="night" showHorizon={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm desk lamp pool */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="url(#nfWallGrad)" opacity={0.86} />
          {/* Tall window blinds revealing deep blue Missouri night sky */}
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
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={20} fill="#182433" letterSpacing={2}>
              FILE # SPRINGFIELD • MO
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#102030" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={3}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Factual case metadata (respectful, no suspect named) */}
            <g fontFamily={MONO} fontWeight={700} fontSize={19} fill="#1c2a38">
              <text x={-246} y={-124}>DATE:      JUNE 7, 1992</text>
              <text x={-246} y={-84}>LOCATION:  EAST DELMAR, SPRINGFIELD</text>
              <text x={-246} y={-44}>MISSING:   SHERRILL, SUZIE &amp; STACY</text>
              <text x={-246} y={-4}>SCENE:     GLOBE SHATTERED • BULB LIT</text>
              <text x={-246} y={36}>LEADS:     THOUSANDS OF TIPS REVIEWED</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: STILL MISSING */}
            <g transform={`translate(0,110) rotate(-4.5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-218} y={-36} width={436} height={72} rx={8} fill={CREAM} fillOpacity={0.84} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
                STILL MISSING
              </text>
            </g>

            {/* Stamp 2: CASE OPEN */}
            <g transform={`translate(0,206) rotate(1.4) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-254} y={-42} width={508} height={84} rx={8} fill="#0f1e2e" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={4}>
                CASE OPEN
              </text>
              <text y={26} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill={CREAM} letterSpacing={2}>
                NONE OF THE THREE EVER FOUND
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — SPRINGFIELD" />

        {/* Key Open Question */}
        <g opacity={questionIn}>
          <BigText y={248} text="WHAT HAPPENED THAT NIGHT?" size={37} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (74.0 - 80.2s | frames 2220 - 2406): END CARD
// Thirteenth drawer opening with rising gold light, suburban house silhouette behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle left-to-right drift (-28 -> +28), downward settle (-14 -> +14), dolly-in (-0.01 -> +0.07)
// ============================================================================
const Scene7EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2220, 2232], [0, 1], clamp);
  const cam = makeCam(frame, 2220, 2406, -28, 28, -14, 14, -0.01, 0.07);

  const qIn = interpolate(frame, [2230, 2258], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2242, 2360], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2254, 2288], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={170} moonR={40} mode="suburb" horizonY={775} />
        <MidSuburbLayer cam={cam} frame={frame} baseY={815} lampX={102} showNeighbours />

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif + porch light glow */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g opacity={0.45}>
            <EastDelmarHouse x={415} y={965} s={0.92} frame={frame} shattered doorAjar={false} showCars />
          </g>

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
              <text x={-142} y={-4} fontFamily={MONO} fontWeight={900} fontSize={16} fill="#142230">
                EP. 32 — THE PORCH LIGHT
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

        <ForegroundLayer cam={cam} frame={frame} mode="branches" fogOpacity={0.22} fogY={820} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 32 — THE PORCH LIGHT" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={262} text="WHAT HAPPENED" size={42} color={CREAM} />
          <BigText y={326} text="THAT NIGHT?" size={44} color={GOLD} />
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

// Word-by-word captions at bottom (current/spoken words highlighted gold, matching reference)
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

export const ZelvaPorch = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#030812'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-porch.mp3')} />
      {frame < 232 && <Scene1Hook />}
      {frame >= 215 && frame < 902 && <Scene2Graduation />}
      {frame >= 885 && frame < 1122 && <Scene3TwoAM />}
      {frame >= 1105 && frame < 1582 && <Scene4Morning />}
      {frame >= 1565 && frame < 1962 && <Scene5TheGlobe />}
      {frame >= 1945 && frame < 2237 && <Scene6ArchiveNotes />}
      {frame >= 2220 && <Scene7EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
