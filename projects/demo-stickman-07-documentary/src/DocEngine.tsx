import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

// ============================================================================
// PALETTE (LOCK 01 CHARACTER + LOCK 02 DESATURATED 2D DOCUMENTARY ENVIRONMENT)
// ============================================================================
const PAL = {
  // Character 01 (LOCK 01)
  headWhite: '#FAF8F4',
  headShade: '#D6DBE0',
  inkBlack: '#16161A',
  beanieDark: '#2B2B30',
  beanieShadow: '#1E1E23',
  beanieHighlight: '#474750',
  oliveMain: '#5B6B3F',
  oliveDark: '#46532F',
  oliveDeep: '#354022',
  oliveHighlight: '#6E804E',
  shoeCharcoal: '#2F3036',
  shoeHighlight: '#555761',

  // Environment 2D (LOCK 02)
  skyTop: '#AEBCCA',
  skyMid: '#CFD8DF',
  skyHorizon: '#E5E7E3',
  concreteGrey: '#8D9398',
  stoneGrey: '#747A80',
  mutedOlive: '#64704E',
  mutedOliveDark: '#4A5439',
  warmBeigeLight: '#DECDB6',
  warmBeige: '#CBB69A',
  warmBeigeDark: '#B39B7E',
  dustyBrownLight: '#A18468',
  dustyBrown: '#83674F',
  dustyBrownDark: '#634C3A',
  earthDeep: '#48372B',
  charcoalInk: '#232429',
  deepNavy: '#151B29',
  deepNavyMid: '#1F283B',
  deepNavyDark: '#0D111B',
  amberBright: '#FFE39E',
  amberMain: '#F2B454',
  amberDeep: '#D8882B',
} as const;

const SYSTEM_SANS =
  "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// ============================================================================
// DETERMINISTIC HELPERS (ZERO Math.random() — NO FLICKER)
// ============================================================================
const det = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

// ============================================================================
// EMBEDDED CAPTION TIMINGS (EXACT 19 WORDS FROM caption-timings.json)
// ============================================================================
interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

const CAPTION_WORDS: readonly CaptionWord[] = [
  {word: 'Di', start: 0.05, end: 0.29},
  {word: 'bawah', start: 0.29, end: 0.709},
  {word: 'Cappadocia,', start: 0.709, end: 1.488},
  {word: 'Turki,', start: 1.488, end: 1.968},
  {word: 'ada', start: 1.968, end: 2.267},
  {word: 'kota', start: 2.267, end: 2.627},
  {word: 'Derinkuyu.', start: 2.627, end: 3.346},
  {word: 'Lorongnya', start: 3.824, end: 4.367},
  {word: 'bertingkat,', start: 4.367, end: 5.009},
  {word: 'berisi', start: 5.009, end: 5.405},
  {word: 'ruang', start: 5.405, end: 5.75},
  {word: 'tinggal', start: 5.75, end: 6.195},
  {word: 'dan', start: 6.195, end: 6.442},
  {word: 'dapur.', start: 6.442, end: 6.837},
  {word: 'Siapa', start: 7.327, end: 7.61},
  {word: 'penggali', start: 7.61, end: 8.013},
  {word: 'pertamanya?', start: 8.013, end: 8.538},
  {word: 'Masih', start: 8.885, end: 9.282},
  {word: 'misteri.', start: 9.282, end: 9.85},
] as const;

interface CaptionPhrase {
  words: readonly CaptionWord[];
  showFrom: number;
  showUntil: number;
}

const CAPTION_PHRASES: readonly CaptionPhrase[] = [
  {
    words: CAPTION_WORDS.slice(0, 7),
    showFrom: 0.0,
    showUntil: 3.6,
  },
  {
    words: CAPTION_WORDS.slice(7, 14),
    showFrom: 3.6,
    showUntil: 7.1,
  },
  {
    words: CAPTION_WORDS.slice(14, 17),
    showFrom: 7.1,
    showUntil: 8.72,
  },
  {
    words: CAPTION_WORDS.slice(17, 19),
    showFrom: 8.72,
    showUntil: 10.1,
  },
];

// ============================================================================
// SHARED HAND-DRAWN TEXTURE & VIGNETTE ELEMENTS
// ============================================================================
const GRAIN_DOTS = Array.from({length: 68}, (_, i) => ({
  cx: Math.round(det(i * 3 + 11) * 720),
  cy: Math.round(det(i * 3 + 12) * 1280),
  r: 0.7 + det(i * 3 + 13) * 1.15,
  op: 0.04 + det(i * 3 + 14) * 0.06,
}));

const DocumentaryGrainAndVignette: React.FC<{
  vignetteOpacity?: number;
  idPrefix: string;
}> = ({vignetteOpacity = 0.34, idPrefix}) => (
  <g pointerEvents="none">
    <defs>
      <radialGradient id={`${idPrefix}-vig`} cx="50%" cy="46%" r="68%">
        <stop offset="56%" stopColor="#0D111B" stopOpacity="0" />
        <stop offset="100%" stopColor="#0D111B" stopOpacity={vignetteOpacity} />
      </radialGradient>
    </defs>
    {GRAIN_DOTS.map((d, idx) => (
      <circle
        key={idx}
        cx={d.cx}
        cy={d.cy}
        r={d.r}
        fill={idx % 3 === 0 ? '#FAF6EE' : '#1B1D24'}
        opacity={d.op}
      />
    ))}
    <rect x={0} y={0} width={720} height={1280} fill={`url(#${idPrefix}-vig)`} />
  </g>
);

// Deterministic carved stone block courses for underground shots (ENV02 / ENV03 / ENV05)
interface StoneBlockSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  tone: string;
  shade: string;
  hatch: boolean;
  seed: number;
}

const buildStoneBlocks = (
  startX: number,
  startY: number,
  totalW: number,
  totalH: number,
  rowH: number,
  baseW: number,
  palette: readonly [string, string, string, string],
  seedBase: number,
): StoneBlockSpec[] => {
  const blocks: StoneBlockSpec[] = [];
  const rows = Math.ceil(totalH / rowH);
  for (let r = 0; r < rows; r++) {
    const y = startY + r * rowH;
    let x = startX - (r % 2 === 0 ? 0 : baseW * 0.45);
    let col = 0;
    while (x < startX + totalW) {
      const s = seedBase + r * 37 + col * 13;
      const w = Math.round(baseW * (0.76 + det(s) * 0.46));
      const toneIdx = Math.floor(det(s + 2) * 3);
      const tone = palette[toneIdx];
      blocks.push({
        x,
        y,
        w,
        h: rowH,
        tone,
        shade: palette[3],
        hatch: det(s + 5) > 0.42,
        seed: s,
      });
      x += w;
      col++;
    }
  }
  return blocks;
};

const StoneBlocksLayer: React.FC<{
  blocks: readonly StoneBlockSpec[];
  strokeColor?: string;
  strokeWidth?: number;
}> = ({blocks, strokeColor = PAL.charcoalInk, strokeWidth = 2.4}) => (
  <g>
    {blocks.map((b, i) => {
      const jx = (det(b.seed + 7) - 0.5) * 2.2;
      const jy = (det(b.seed + 8) - 0.5) * 1.8;
      return (
        <g key={i}>
          <path
            d={`M ${b.x + 1} ${b.y + 1 + jy} L ${b.x + b.w - 1} ${b.y + 1 - jy} L ${b.x + b.w - 1 + jx} ${b.y + b.h - 1} L ${b.x + 1} ${b.y + b.h - 1 + jy * 0.6} Z`}
            fill={b.tone}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Cel-shaded lower/right bevel shadow */}
          <path
            d={`M ${b.x + 4} ${b.y + b.h - 7} L ${b.x + b.w - 4} ${b.y + b.h - 7} L ${b.x + b.w - 4} ${b.y + 5} L ${b.x + b.w - 10} ${b.y + 8} L ${b.x + b.w - 10} ${b.y + b.h - 12} L ${b.x + 6} ${b.y + b.h - 12} Z`}
            fill={b.shade}
            opacity={0.34}
          />
          {/* Subtle hand-drawn chisel hatch lines */}
          {b.hatch && (
            <g stroke={strokeColor} strokeWidth={1.3} opacity={0.28} strokeLinecap="round">
              <line
                x1={b.x + 10}
                y1={b.y + 11}
                x2={b.x + 24}
                y2={b.y + 18}
              />
              <line
                x1={b.x + 16}
                y1={b.y + 9}
                x2={b.x + 30}
                y2={b.y + 16}
              />
              <line
                x1={b.x + b.w - 26}
                y1={b.y + b.h - 16}
                x2={b.x + b.w - 12}
                y2={b.y + b.h - 9}
              />
            </g>
          )}
        </g>
      );
    })}
  </g>
);

// ============================================================================
// CHARACTER 01 — PENJELAJAH (LOCK 01 — SINGLE SOURCE OF TRUTH ACROSS ALL SHOTS)
// - Large white circle head + thick black outline + pale grey shading
// - Two solid black oval eyes + expressive simple black mouth
// - Charcoal knit beanie: rounded dome, folded cuff, 5 vertical knit lines, subtle grey highlight
// - Compact narrow filled olive green outerwear torso + small collar + dark bottom hem
// - Thin black articulated arms/legs bending at elbows/knees
// - Small white mitten hands with black outline
// - Small oval shoes with black outline
// - Dark olive rounded-rectangle backpack on back + visible shoulder straps + front pocket
// - CAPE: NONE
// ============================================================================
interface ExplorerProps {
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  pose: 'walk' | 'point_down' | 'stairs' | 'awe' | 'stand_mini';
  walkPhase?: number;
  expression?: 'neutral' | 'curious' | 'awe' | 'smile';
  eyeOffsetX?: number;
  eyeOffsetY?: number;
  holdingFlashlight?: boolean;
  flashlightAngle?: number;
  pointBlend?: number; // 0 = walk/stand, 1 = pointing down
  warmRim?: boolean;
}

const MittenHand: React.FC<{
  x: number;
  y: number;
  rot?: number;
  scale?: number;
}> = ({x, y, rot = 0, scale = 1}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}>
    {/* Main mitten body */}
    <path
      d="M -8 -7 C -10 -12, 8 -13, 11 -5 C 13 1, 10 9, 2 10 C -6 10, -10 5, -9 -1 C -13 -3, -13 -8, -8 -7 Z"
      fill={PAL.headWhite}
      stroke={PAL.inkBlack}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    {/* Subtle shading */}
    <path
      d="M 6 -5 C 9 0, 7 6, 1 7"
      fill="none"
      stroke={PAL.headShade}
      strokeWidth={2.5}
      strokeLinecap="round"
    />
  </g>
);

const ShoeOval: React.FC<{x: number; y: number; rot?: number}> = ({
  x,
  y,
  rot = 0,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot})`}>
    <ellipse
      cx={5}
      cy={0}
      rx={14.5}
      ry={7.5}
      fill={PAL.shoeCharcoal}
      stroke={PAL.inkBlack}
      strokeWidth={4.5}
    />
    <path
      d="M -2 -3.5 Q 6 -5.5 13 -2"
      fill="none"
      stroke={PAL.shoeHighlight}
      strokeWidth={2.2}
      strokeLinecap="round"
    />
  </g>
);

const ExplorerHeadAndBeanie: React.FC<{
  expression: 'neutral' | 'curious' | 'awe' | 'confused' | 'smile';
  eyeShiftX?: number;
  eyeShiftY?: number;
  frontFacing?: boolean;
  warmRim?: boolean;
  idKey: string;
}> = ({
  expression,
  eyeShiftX = 9,
  eyeShiftY = 2,
  frontFacing = false,
  warmRim = false,
  idKey,
}) => {
  const leftEyeX = frontFacing ? -14 + eyeShiftX : eyeShiftX - 11;
  const rightEyeX = frontFacing ? 14 + eyeShiftX : eyeShiftX + 12;
  const eyeY = -152 + eyeShiftY;
  const mouthCenterX = frontFacing ? eyeShiftX * 0.45 : eyeShiftX + 1;

  return (
    <g>
      <defs>
        <clipPath id={`head-clip-${idKey}`}>
          <circle cx={0} cy={-158} r={45} />
        </clipPath>
      </defs>

      {/* Large white circle head */}
      <circle cx={0} cy={-158} r={45} fill={PAL.headWhite} />

      {/* Pale grey cel-shading along bottom-right edge */}
      <g clipPath={`url(#head-clip-${idKey})`}>
        <path
          d="M 46 -196 C 58 -154, 34 -106, -26 -112 C 12 -118, 34 -144, 34 -188 Z"
          fill={PAL.headShade}
          opacity={0.78}
        />
        {warmRim && (
          <path
            d="M 35 -188 C 46 -160, 40 -128, 15 -114"
            fill="none"
            stroke={PAL.amberMain}
            strokeWidth={6}
            opacity={0.35}
          />
        )}
      </g>

      {/* Thick black head outline */}
      <circle
        cx={0}
        cy={-158}
        r={45}
        fill="none"
        stroke={PAL.inkBlack}
        strokeWidth={6.5}
      />

      {/* Eyebrows (expression specific) */}
      {expression === 'awe' && (
        <g stroke={PAL.inkBlack} strokeWidth={3.6} strokeLinecap="round" fill="none">
          <path d={`M ${leftEyeX - 6} ${eyeY - 14} Q ${leftEyeX} ${eyeY - 19} ${leftEyeX + 6} ${eyeY - 15}`} />
          <path d={`M ${rightEyeX - 6} ${eyeY - 15} Q ${rightEyeX} ${eyeY - 19} ${rightEyeX + 6} ${eyeY - 14}`} />
        </g>
      )}
      {expression === 'confused' && (
        <g stroke={PAL.inkBlack} strokeWidth={4.2} strokeLinecap="round" fill="none">
          {/* Left brow raised quizzically, right brow angled down */}
          <path d={`M ${leftEyeX - 9} ${eyeY - 14} Q ${leftEyeX} ${eyeY - 22} ${leftEyeX + 8} ${eyeY - 16}`} />
          <path d={`M ${rightEyeX - 9} ${eyeY - 11} Q ${rightEyeX} ${eyeY - 14} ${rightEyeX + 9} ${eyeY - 17}`} />
        </g>
      )}

      {/* Two solid black vertical oval eyes */}
      <ellipse
        cx={leftEyeX}
        cy={eyeY}
        rx={expression === 'awe' ? 5 : 4.5}
        ry={expression === 'awe' ? 9.5 : 8.2}
        fill={PAL.inkBlack}
      />
      <ellipse
        cx={rightEyeX}
        cy={eyeY}
        rx={expression === 'awe' ? 5 : 4.5}
        ry={expression === 'awe' ? 9.5 : 8.2}
        fill={PAL.inkBlack}
      />

      {/* Mouth: simple expressive black line */}
      {expression === 'neutral' && (
        <path
          d={`M ${mouthCenterX - 8} -131 Q ${mouthCenterX} -127 ${mouthCenterX + 8} -131`}
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      {expression === 'curious' && (
        <path
          d={`M ${mouthCenterX - 7} -130 Q ${mouthCenterX + 1} -133 ${mouthCenterX + 8} -129`}
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      {expression === 'smile' && (
        <path
          d={`M ${mouthCenterX - 9} -131 Q ${mouthCenterX} -123 ${mouthCenterX + 10} -132`}
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      {expression === 'awe' && (
        <ellipse
          cx={mouthCenterX}
          cy={-129}
          rx={5.8}
          ry={6.8}
          fill="#523638"
          stroke={PAL.inkBlack}
          strokeWidth={3.6}
        />
      )}
      {expression === 'confused' && (
        <path
          d={`M ${mouthCenterX - 11} -126 Q ${mouthCenterX - 2} -131 ${mouthCenterX + 5} -129 Q ${mouthCenterX + 11} -127 ${mouthCenterX + 14} -132`}
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={4.2}
          strokeLinecap="round"
        />
      )}

      {/* CHARCOAL KNIT BEANIE (Dome + folded cuff + 5 vertical knit lines + subtle highlight) */}
      <g>
        {/* Rounded knit dome */}
        <path
          d="M -45 -174 C -45 -220, 45 -220, 45 -174 Z"
          fill={PAL.beanieDark}
          stroke={PAL.inkBlack}
          strokeWidth={5.8}
          strokeLinejoin="round"
        />
        {/* Subtle cel-shadow on right of dome */}
        <path
          d="M 16 -208 C 35 -202, 43 -189, 43 -176 L 26 -176 C 28 -189, 22 -201, 16 -208 Z"
          fill={PAL.beanieShadow}
          opacity={0.75}
        />
        {/* Subtle grey knit highlight on upper-left */}
        <path
          d="M -30 -185 C -26 -199, -12 -206, 2 -206"
          fill="none"
          stroke={PAL.beanieHighlight}
          strokeWidth={5}
          strokeLinecap="round"
          opacity={0.75}
        />
        {/* 5 vertical knit lines on dome */}
        <g stroke={PAL.beanieShadow} strokeWidth={2.5} strokeLinecap="round" opacity={0.9}>
          <path d="M -29 -175 Q -25 -195 -16 -204" fill="none" />
          <path d="M -14 -176 Q -12 -196 -7 -208" fill="none" />
          <path d="M 0 -176 L 0 -209" fill="none" />
          <path d="M 14 -176 Q 12 -196 7 -208" fill="none" />
          <path d="M 29 -175 Q 25 -195 16 -204" fill="none" />
        </g>
        {/* Folded ribbed cuff */}
        <path
          d="M -49 -178 Q 0 -188 49 -178 L 47 -161 Q 0 -171 -47 -161 Z"
          fill={PAL.beanieDark}
          stroke={PAL.inkBlack}
          strokeWidth={5.5}
          strokeLinejoin="round"
        />
        {/* Subtle top highlight on cuff */}
        <path
          d="M -38 -175 Q -8 -182 22 -179"
          fill="none"
          stroke={PAL.beanieHighlight}
          strokeWidth={2.5}
          strokeLinecap="round"
          opacity={0.65}
        />
        {/* 5 vertical knit lines on folded cuff */}
        <g stroke={PAL.inkBlack} strokeWidth={2.3} strokeLinecap="round" opacity={0.75}>
          <line x1={-31} y1={-177} x2={-30} y2={-164} />
          <line x1={-15} y1={-180} x2={-15} y2={-166} />
          <line x1={0} y1={-181} x2={0} y2={-167} />
          <line x1={15} y1={-180} x2={15} y2={-166} />
          <line x1={31} y1={-177} x2={30} y2={-164} />
        </g>
      </g>
    </g>
  );
};

const ExplorerCharacter: React.FC<ExplorerProps> = ({
  x,
  y,
  scale = 1,
  facing = 1,
  pose,
  walkPhase = 0,
  expression = 'neutral',
  eyeOffsetX,
  eyeOffsetY = 2,
  holdingFlashlight = false,
  flashlightAngle = 10,
  pointBlend = 0,
  warmRim = false,
}) => {
  // Compute articulated limb coordinates based on pose
  const stride = Math.sin(walkPhase);
  const lift = Math.max(0, Math.cos(walkPhase));

  let leftHip = {x: -7, y: -52};
  let leftKnee = {x: -10, y: -26};
  let leftFoot = {x: -11, y: -2};

  let rightHip = {x: 8, y: -52};
  let rightKnee = {x: 11, y: -26};
  let rightFoot = {x: 12, y: -2};

  let backShoulder = {x: -11, y: -102};
  let backElbow = {x: -24, y: -76};
  let backHand = {x: -18, y: -52};

  let frontShoulder = {x: 11, y: -102};
  let frontElbow = {x: 24, y: -76};
  let frontHand = {x: 26, y: -54};

  let bodyBob = 0;
  let torsoLean = 0;

  if (pose === 'walk' || pose === 'point_down') {
    const walkWeight = pose === 'point_down' ? 1 - pointBlend : 1;
    const sw = stride * walkWeight;
    bodyBob = -Math.abs(stride) * 4.5 * walkWeight;
    torsoLean = 4 * walkWeight + 7 * pointBlend;

    leftKnee = {x: -5 - sw * 14, y: -27 - lift * 4 * walkWeight};
    leftFoot = {x: -10 - sw * 22, y: -2 - lift * 6 * walkWeight};

    rightKnee = {x: 6 + sw * 15, y: -27 - (1 - lift) * 3 * walkWeight};
    rightFoot = {x: 11 + sw * 22, y: -2 - Math.max(0, -Math.cos(walkPhase)) * 6 * walkWeight};

    // Arms blend between walking swing and pointing down at the ground
    const walkBackElbow = {x: -16 + sw * 14, y: -75};
    const walkBackHand = {x: -10 + sw * 22, y: -52};
    const pointBackElbow = {x: -22, y: -76};
    const pointBackHand = {x: -14, y: -54};

    backElbow = {
      x: walkBackElbow.x * (1 - pointBlend) + pointBackElbow.x * pointBlend,
      y: walkBackElbow.y * (1 - pointBlend) + pointBackElbow.y * pointBlend,
    };
    backHand = {
      x: walkBackHand.x * (1 - pointBlend) + pointBackHand.x * pointBlend,
      y: walkBackHand.y * (1 - pointBlend) + pointBackHand.y * pointBlend,
    };

    const walkFrontElbow = {x: 16 - sw * 14, y: -75};
    const walkFrontHand = {x: 22 - sw * 20, y: -52};
    const pointFrontElbow = {x: 34, y: -82};
    const pointFrontHand = {x: 56, y: -54};

    frontElbow = {
      x: walkFrontElbow.x * (1 - pointBlend) + pointFrontElbow.x * pointBlend,
      y: walkFrontElbow.y * (1 - pointBlend) + pointFrontElbow.y * pointBlend,
    };
    frontHand = {
      x: walkFrontHand.x * (1 - pointBlend) + pointFrontHand.x * pointBlend,
      y: walkFrontHand.y * (1 - pointBlend) + pointFrontHand.y * pointBlend,
    };
  } else if (pose === 'stairs') {
    const stepSin = Math.sin(walkPhase);
    const stepCos = Math.cos(walkPhase);
    bodyBob = -Math.abs(stepSin) * 4;
    torsoLean = 9;

    // Back leg higher on upper step, front leg stepping down to lower step
    leftKnee = {x: -6 - stepSin * 13, y: -33 - Math.max(0, stepCos) * 6};
    leftFoot = {x: -16 - stepSin * 16, y: -12 - Math.max(0, stepCos) * 9};

    rightKnee = {x: 14 + stepSin * 12, y: -24 - Math.max(0, -stepCos) * 6};
    rightFoot = {x: 18 + stepSin * 15, y: 4 - Math.max(0, -stepCos) * 7};

    // Back arm slightly back for balance
    backElbow = {x: -24 - stepSin * 4, y: -78};
    backHand = {x: -22 - stepSin * 6, y: -54};

    // Front arm holding flashlight forward, subtly sweeping with flashlightAngle
    const rad = (flashlightAngle * Math.PI) / 180;
    frontElbow = {x: 30, y: -84 + Math.sin(rad) * 6};
    frontHand = {x: 52, y: -86 + Math.sin(rad) * 16};
  } else if (pose === 'awe') {
    const breath = Math.sin(walkPhase);
    bodyBob = breath * 1.8;
    torsoLean = -2;

    leftKnee = {x: -11, y: -26};
    leftFoot = {x: -14, y: -2};
    rightKnee = {x: 11, y: -26};
    rightFoot = {x: 14, y: -2};

    // Both hands raised near cheeks in awe (clear of face & mouth)
    backElbow = {x: -38, y: -92 + breath * 1.5};
    backHand = {x: -33, y: -125 + breath * 1.5};

    frontElbow = {x: 40, y: -94 + breath * 1.5};
    frontHand = {x: 35, y: -126 + breath * 1.5};
  } else if (pose === 'stand_mini') {
    leftKnee = {x: -8, y: -26};
    leftFoot = {x: -10, y: -2};
    rightKnee = {x: 9, y: -26};
    rightFoot = {x: 11, y: -2};

    backElbow = {x: -20, y: -76};
    backHand = {x: -18, y: -54};

    frontElbow = {x: 26, y: -86};
    frontHand = {x: 42, y: -96};
  }

  const resolvedEyeX =
    eyeOffsetX !== undefined ? eyeOffsetX : pose === 'awe' ? 5 : 9;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * facing}, ${scale})`}>
      {/* Subtle ground contact shadow */}
      <ellipse
        cx={2}
        cy={3}
        rx={pose === 'stairs' ? 30 : 34}
        ry={7}
        fill={PAL.deepNavyDark}
        opacity={0.28}
      />

      {/* BACK LEG */}
      <path
        d={`M ${leftHip.x} ${leftHip.y + bodyBob} L ${leftKnee.x} ${leftKnee.y + bodyBob * 0.4} L ${leftFoot.x} ${leftFoot.y}`}
        fill="none"
        stroke={PAL.inkBlack}
        strokeWidth={8.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ShoeOval x={leftFoot.x} y={leftFoot.y} rot={pose === 'stairs' ? 10 : 0} />

      {/* BACK ARM */}
      <g transform={`translate(0, ${bodyBob}) rotate(${torsoLean}, 0, -56)`}>
        <path
          d={`M ${backShoulder.x} ${backShoulder.y} L ${backElbow.x} ${backElbow.y} L ${backHand.x} ${backHand.y}`}
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={8.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <MittenHand x={backHand.x} y={backHand.y} rot={pose === 'awe' ? -30 : 12} />
      </g>

      {/* FRONT LEG */}
      <path
        d={`M ${rightHip.x} ${rightHip.y + bodyBob} L ${rightKnee.x} ${rightKnee.y + bodyBob * 0.4} L ${rightFoot.x} ${rightFoot.y}`}
        fill="none"
        stroke={PAL.inkBlack}
        strokeWidth={8.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ShoeOval x={rightFoot.x} y={rightFoot.y} rot={pose === 'stairs' ? 8 : 0} />

      {/* UPPER BODY GROUP (BACKPACK + OLIVE TORSO + HEAD/BEANIE + FRONT ARM) */}
      <g transform={`translate(0, ${bodyBob}) rotate(${torsoLean}, 0, -56)`}>
        {/* DARK OLIVE BACKPACK (Rounded rectangle on back + pocket + flap) */}
        <g>
          <rect
            x={-44}
            y={-110}
            width={29}
            height={52}
            rx={9}
            fill={PAL.oliveDark}
            stroke={PAL.inkBlack}
            strokeWidth={5}
          />
          {/* Darker shadow strip on back edge */}
          <rect
            x={-42}
            y={-106}
            width={9}
            height={44}
            rx={4}
            fill={PAL.oliveDeep}
            opacity={0.75}
          />
          {/* Small front pocket on backpack */}
          <rect
            x={-42}
            y={-82}
            width={16}
            height={18}
            rx={4}
            fill={PAL.oliveMain}
            stroke={PAL.inkBlack}
            strokeWidth={3.2}
          />
          {/* Top flap seam */}
          <path
            d="M -43 -96 Q -30 -91 -16 -95"
            fill="none"
            stroke={PAL.inkBlack}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        </g>

        {/* COMPACT FILLED OLIVE GREEN OUTERWEAR TORSO (NO CAPE) */}
        <g>
          <path
            d="M -18 -113 L 18 -113 C 23 -92, 23 -68, 20 -50 L -20 -50 C -23 -68, -23 -92, -18 -113 Z"
            fill={PAL.oliveMain}
            stroke={PAL.inkBlack}
            strokeWidth={5.5}
            strokeLinejoin="round"
          />
          {/* Cel shading along back/left side */}
          <path
            d="M -16 -110 L -6 -110 L -8 -53 L -18 -53 C -20 -70, -20 -92, -16 -110 Z"
            fill={PAL.oliveDark}
            opacity={0.65}
          />
          {/* Darker bottom hem */}
          <path
            d="M -20 -59 L 20 -59 L 19 -51 L -19 -51 Z"
            fill={PAL.oliveDark}
            stroke={PAL.inkBlack}
            strokeWidth={3.2}
            strokeLinejoin="round"
          />
          {/* Small jacket collar */}
          <path
            d="M -14 -116 L 14 -116 L 17 -107 Q 0 -103 -17 -107 Z"
            fill={PAL.oliveDark}
            stroke={PAL.inkBlack}
            strokeWidth={4}
            strokeLinejoin="round"
          />
          {/* Visible dark olive backpack shoulder strap across torso */}
          <path
            d="M -13 -112 C -5 -95, -2 -76, -12 -59"
            fill="none"
            stroke={PAL.inkBlack}
            strokeWidth={9}
            strokeLinecap="round"
          />
          <path
            d="M -13 -112 C -5 -95, -2 -76, -12 -59"
            fill="none"
            stroke={PAL.oliveDeep}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          {/* Center jacket placket line */}
          <line
            x1={7}
            y1={-105}
            x2={7}
            y2={-59}
            stroke={PAL.oliveDeep}
            strokeWidth={2.5}
            strokeLinecap="round"
            opacity={0.75}
          />
        </g>

        {/* HEAD + CHARCOAL BEANIE */}
        <ExplorerHeadAndBeanie
          expression={expression}
          eyeShiftX={resolvedEyeX}
          eyeShiftY={eyeOffsetY}
          warmRim={warmRim}
          idKey={`${pose}-${Math.round(x)}`}
        />

        {/* FRONT ARM */}
        <path
          d={`M ${frontShoulder.x} ${frontShoulder.y} L ${frontElbow.x} ${frontElbow.y} L ${frontHand.x} ${frontHand.y}`}
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={8.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Optional Flashlight held in front hand (Shot 02) */}
        {holdingFlashlight && (
          <g
            transform={`translate(${frontHand.x + 2}, ${frontHand.y - 2}) rotate(${flashlightAngle})`}
          >
            <rect
              x={-8}
              y={-6}
              width={26}
              height={12}
              rx={3}
              fill={PAL.beanieDark}
              stroke={PAL.inkBlack}
              strokeWidth={3.5}
            />
            {/* Flared metal head */}
            <path
              d="M 16 -7 L 27 -11 L 27 11 L 16 7 Z"
              fill={PAL.concreteGrey}
              stroke={PAL.inkBlack}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            {/* Glowing amber lens */}
            <ellipse cx={27} cy={0} rx={3} ry={9.5} fill={PAL.amberBright} />
          </g>
        )}

        {/* Front white mitten hand */}
        <MittenHand
          x={frontHand.x}
          y={frontHand.y}
          rot={
            pose === 'point_down'
              ? 35
              : pose === 'awe'
                ? 28
                : holdingFlashlight
                  ? flashlightAngle
                  : -10
          }
        />
      </g>
    </g>
  );
};

// Close-up front-facing version of the exact same CHARACTER 01 for Shot 05
const ExplorerCloseUp: React.FC<{
  x: number;
  y: number;
  scale?: number;
  scratchPhase: number;
  scratchEaseOut: number; // 1 = actively scratching beanie, 0 = resting pause
  lookAtCamera: number; // 0 = glancing sideways confused, 1 = direct steady gaze at viewer
}> = ({
  x,
  y,
  scale = 2.55,
  scratchPhase,
  scratchEaseOut,
  lookAtCamera,
}) => {
  const scratchOsc = Math.sin(scratchPhase) * 6.5 * scratchEaseOut;
  const handLift = interpolate(scratchEaseOut, [0, 1], [16, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eyeShiftX = interpolate(lookAtCamera, [0, 1], [8.5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eyeShiftY = interpolate(lookAtCamera, [0, 1], [-4, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const headTilt = interpolate(lookAtCamera, [0, 1], [-4.5, -1.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Right arm (viewer's right side) reaches up to scratch side of charcoal beanie
  const shoulder = {x: 24, y: -96};
  const elbow = {x: 70, y: -110 + handLift * 0.5};
  const hand = {
    x: 49 + scratchOsc * 0.45,
    y: -176 + scratchOsc * 0.75 + handLift,
  };

  // Left arm (viewer's left side) hangs naturally at side of body with visible mitten hand
  const leftShoulder = {x: -24, y: -96};
  const leftElbow = {x: -58, y: -66};
  const leftHand = {x: -50, y: -32};

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* DARK OLIVE BACKPACK partially peeking behind shoulders/sides of compact torso */}
      <rect
        x={-38}
        y={-110}
        width={76}
        height={64}
        rx={15}
        fill={PAL.oliveDark}
        stroke={PAL.inkBlack}
        strokeWidth={5}
      />
      <rect
        x={-34}
        y={-105}
        width={11}
        height={54}
        rx={5}
        fill={PAL.oliveDeep}
        opacity={0.72}
      />
      <rect
        x={23}
        y={-105}
        width={11}
        height={54}
        rx={5}
        fill={PAL.oliveDeep}
        opacity={0.72}
      />

      {/* UPPER STICK LEGS emerging naturally beneath the compact olive jacket hem */}
      <path
        d="M -11 -40 L -14 22 L -16 95"
        fill="none"
        stroke={PAL.inkBlack}
        strokeWidth={8.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 11 -40 L 14 22 L 16 95"
        fill="none"
        stroke={PAL.inkBlack}
        strokeWidth={8.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* COMPACT PROPORTIONAL OLIVE GREEN OUTERWEAR TORSO (MATCHES LOCK 01 RATIO, NO ROBE/CAPE) */}
      <path
        d="M -24 -112 L 24 -112 C 29 -90, 30 -64, 28 -38 L -28 -38 C -30 -64, -29 -90, -24 -112 Z"
        fill={PAL.oliveMain}
        stroke={PAL.inkBlack}
        strokeWidth={5.5}
        strokeLinejoin="round"
      />
      {/* Cel shading on right side of jacket */}
      <path
        d="M 10 -109 L 22 -109 C 26 -88, 27 -64, 26 -48 L 12 -48 C 14 -66, 13 -88, 10 -109 Z"
        fill={PAL.oliveDark}
        opacity={0.62}
      />
      {/* Darker bottom hem */}
      <path
        d="M -28 -48 L 28 -48 L 27 -38 L -27 -38 Z"
        fill={PAL.oliveDark}
        stroke={PAL.inkBlack}
        strokeWidth={3.6}
        strokeLinejoin="round"
      />
      {/* Center zipper / seam */}
      <line
        x1={0}
        y1={-102}
        x2={0}
        y2={-48}
        stroke={PAL.oliveDeep}
        strokeWidth={2.6}
        opacity={0.72}
      />
      {/* Small dark olive collar */}
      <path
        d="M -17 -115 L 17 -115 L 21 -104 Q 0 -98 -21 -104 Z"
        fill={PAL.oliveDark}
        stroke={PAL.inkBlack}
        strokeWidth={4.2}
        strokeLinejoin="round"
      />

      {/* BOTH DARK OLIVE BACKPACK SHOULDER STRAPS VISIBLE ON CHEST */}
      <g>
        <path
          d="M -18 -110 C -22 -88, -23 -66, -20 -46"
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={9.5}
          strokeLinecap="round"
        />
        <path
          d="M -18 -110 C -22 -88, -23 -66, -20 -46"
          fill="none"
          stroke={PAL.oliveDeep}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <path
          d="M 18 -110 C 22 -88, 23 -66, 20 -46"
          fill="none"
          stroke={PAL.inkBlack}
          strokeWidth={9.5}
          strokeLinecap="round"
        />
        <path
          d="M 18 -110 C 22 -88, 23 -66, 20 -46"
          fill="none"
          stroke={PAL.oliveDeep}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </g>

      {/* LEFT STICK ARM AT SIDE OF BODY (FULLY VISIBLE WITH MITTEN HAND) */}
      <path
        d={`M ${leftShoulder.x} ${leftShoulder.y} L ${leftElbow.x} ${leftElbow.y} L ${leftHand.x} ${leftHand.y}`}
        fill="none"
        stroke={PAL.inkBlack}
        strokeWidth={8.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <MittenHand x={leftHand.x} y={leftHand.y} rot={16} scale={1.04} />

      {/* HEAD + CHARCOAL BEANIE (EXACT LOCK 01 COMPONENT) */}
      <g transform={`rotate(${headTilt}, 0, -118)`}>
        <ExplorerHeadAndBeanie
          expression="confused"
          eyeShiftX={eyeShiftX}
          eyeShiftY={eyeShiftY}
          frontFacing
          warmRim
          idKey="shot5-closeup"
        />
      </g>

      {/* RIGHT STICK ARM REACHING UP TO SCRATCH BEANIE */}
      <path
        d={`M ${shoulder.x} ${shoulder.y} L ${elbow.x} ${elbow.y} L ${hand.x} ${hand.y}`}
        fill="none"
        stroke={PAL.inkBlack}
        strokeWidth={8.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <MittenHand x={hand.x} y={hand.y} rot={-55 + scratchOsc * 1.4} scale={1.08} />
    </g>
  );
};

// ============================================================================
// SHOT 01 (Frames 0–59): ENV01 PERMUKAAN CAPPADOCIA + JUDUL
// ============================================================================
const SHOT1_PEBBLES = Array.from({length: 26}, (_, i) => ({
  x: 35 + det(i * 5 + 1) * 650,
  y: 785 + det(i * 5 + 2) * 320,
  rx: 4 + det(i * 5 + 3) * 8,
  ry: 2 + det(i * 5 + 4) * 3.5,
  fill: i % 2 === 0 ? PAL.dustyBrownDark : PAL.warmBeigeDark,
}));

const SHOT1_HATCH = Array.from({length: 22}, (_, i) => ({
  x: 30 + det(i * 4 + 31) * 640,
  y: 790 + det(i * 4 + 32) * 280,
  len: 18 + det(i * 4 + 33) * 38,
}));

const RockCone: React.FC<{
  x: number;
  baseY: number;
  w: number;
  h: number;
  fill: string;
  shade: string;
  capFill: string;
  outline?: string;
  outlineW?: number;
}> = ({
  x,
  baseY,
  w,
  h,
  fill,
  shade,
  capFill,
  outline = PAL.charcoalInk,
  outlineW = 3.2,
}) => {
  const hw = w / 2;
  const topY = baseY - h;
  return (
    <g>
      {/* Main tuff cone body */}
      <path
        d={`M ${x - hw} ${baseY} C ${x - hw * 0.82} ${baseY - h * 0.45}, ${x - hw * 0.34} ${topY + h * 0.24}, ${x - hw * 0.22} ${topY + 18} L ${x + hw * 0.22} ${topY + 18} C ${x + hw * 0.36} ${topY + h * 0.26}, ${x + hw * 0.84} ${baseY - h * 0.44}, ${x + hw} ${baseY} Z`}
        fill={fill}
        stroke={outline}
        strokeWidth={outlineW}
        strokeLinejoin="round"
      />
      {/* Cel-shading shadow plane on right */}
      <path
        d={`M ${x + hw * 0.04} ${topY + 20} L ${x + hw * 0.22} ${topY + 20} C ${x + hw * 0.36} ${topY + h * 0.28}, ${x + hw * 0.82} ${baseY - h * 0.44}, ${x + hw - 2} ${baseY - 2} L ${x + hw * 0.18} ${baseY - 2} C ${x + hw * 0.24} ${baseY - h * 0.44}, ${x + hw * 0.14} ${topY + h * 0.34}, ${x + hw * 0.04} ${topY + 20} Z`}
        fill={shade}
        opacity={0.72}
      />
      {/* Vertical hand-drawn erosion strokes */}
      <g stroke={outline} strokeWidth={1.6} opacity={0.34} strokeLinecap="round">
        <path
          d={`M ${x - hw * 0.28} ${topY + h * 0.36} Q ${x - hw * 0.34} ${baseY - h * 0.3} ${x - hw * 0.42} ${baseY - 18}`}
          fill="none"
        />
        <path
          d={`M ${x - hw * 0.06} ${topY + h * 0.28} Q ${x - hw * 0.08} ${baseY - h * 0.32} ${x - hw * 0.12} ${baseY - 12}`}
          fill="none"
        />
        <path
          d={`M ${x + hw * 0.28} ${topY + h * 0.42} Q ${x + hw * 0.35} ${baseY - h * 0.24} ${x + hw * 0.44} ${baseY - 14}`}
          fill="none"
        />
      </g>
      {/* Darker basalt fairy-chimney cap */}
      <path
        d={`M ${x - hw * 0.34} ${topY + 22} C ${x - hw * 0.36} ${topY + 4}, ${x - hw * 0.1} ${topY - 6}, ${x + hw * 0.02} ${topY - 4} C ${x + hw * 0.18} ${topY - 2}, ${x + hw * 0.36} ${topY + 8}, ${x + hw * 0.34} ${topY + 23} Q ${x} ${topY + 29} ${x - hw * 0.34} ${topY + 22} Z`}
        fill={capFill}
        stroke={outline}
        strokeWidth={outlineW}
        strokeLinejoin="round"
      />
    </g>
  );
};

const MutedShrub: React.FC<{x: number; y: number; scale?: number}> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <path
      d="M -26 4 C -30 -10, -18 -20, -8 -15 C -4 -26, 12 -25, 14 -14 C 24 -18, 32 -6, 26 4 Z"
      fill={PAL.mutedOlive}
      stroke={PAL.charcoalInk}
      strokeWidth={2.8}
      strokeLinejoin="round"
    />
    <path
      d="M 4 -20 C 12 -20, 16 -12, 24 -10 C 28 -4, 26 2, 24 4 L 2 4 C 6 -4, 8 -12, 4 -20 Z"
      fill={PAL.mutedOliveDark}
      opacity={0.75}
    />
  </g>
);

const Shot01Surface: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Gentle documentary dolly-out revealing Cappadocia cones
  const camScale = interpolate(frame, [0, 59], [1.08, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bgParallaxX = interpolate(frame, [0, 59], [-8, 6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fgParallaxX = interpolate(frame, [0, 59], [16, -10], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Character walks in frames 0..27, stops & points down frames 27..59
  const charX = interpolate(frame, [0, 27], [105, 290], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const walkPhase = interpolate(frame, [0, 27], [0, Math.PI * 3.1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pointBlend = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: {damping: 16, stiffness: 120, mass: 0.8},
  });

  // Title entrance (upper safe zone, far above caption)
  const titlePop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: {damping: 18, stiffness: 140},
  });
  const titleY = interpolate(titlePop, [0, 1], [-18, 0]);
  const titleOpacity = interpolate(frame, [2, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Subtle amber mystery hint inside ground opening when character points
  const creviceGlow = interpolate(frame, [26, 46], [0.22, 0.72], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: PAL.skyMid}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <defs>
          <linearGradient id="s1-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.skyTop} />
            <stop offset="56%" stopColor={PAL.skyMid} />
            <stop offset="100%" stopColor={PAL.skyHorizon} />
          </linearGradient>
          <linearGradient id="s1-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.warmBeige} />
            <stop offset="35%" stopColor={PAL.warmBeigeDark} />
            <stop offset="100%" stopColor={PAL.dustyBrown} />
          </linearGradient>
          <radialGradient id="s1-crevice-amber" cx="50%" cy="60%" r="55%">
            <stop offset="0%" stopColor={PAL.amberMain} stopOpacity={creviceGlow} />
            <stop offset="100%" stopColor={PAL.deepNavyDark} stopOpacity="0" />
          </radialGradient>
        </defs>

        <g transform={`translate(360, 640) scale(${camScale}) translate(-360, -640)`}>
          {/* === BACKGROUND: Pale blue-grey sky + distant misty rock cones === */}
          <rect x={-40} y={-40} width={800} height={1360} fill="url(#s1-sky)" />

          {/* Soft desaturated cloud bands */}
          <g fill="#F0F3F4" opacity={0.45} transform={`translate(${bgParallaxX * 0.5}, 0)`}>
            <path d="M -20 260 Q 120 235 260 258 Q 370 245 480 264 L 480 282 L -20 282 Z" />
            <path d="M 300 355 Q 460 330 620 350 Q 700 342 760 358 L 760 374 L 300 374 Z" />
          </g>

          {/* Far misty valley ridge & silhouettes */}
          <g transform={`translate(${bgParallaxX}, 0)`}>
            <path
              d="M -40 720 L 40 640 L 110 665 L 185 570 L 250 650 L 340 605 L 430 655 L 540 560 L 635 630 L 760 580 L 760 800 L -40 800 Z"
              fill="#B3BCC2"
              opacity={0.72}
            />
            {/* Distant pale cones in mist */}
            <RockCone
              x={145}
              baseY={745}
              w={115}
              h={220}
              fill="#C3B9AC"
              shade="#AE9F8F"
              capFill="#948678"
              outline="#6E6C6E"
              outlineW={2}
            />
            <RockCone
              x={575}
              baseY={745}
              w={135}
              h={255}
              fill="#C0B5A6"
              shade="#A99988"
              capFill="#8E7F70"
              outline="#6E6C6E"
              outlineW={2}
            />
            <RockCone
              x={380}
              baseY={745}
              w={95}
              h={180}
              fill="#C9BFB1"
              shade="#B2A494"
              capFill="#988B7D"
              outline="#767476"
              outlineW={1.8}
            />
            {/* Atmospheric pale mist veil */}
            <rect x={-40} y={590} width={800} height={170} fill={PAL.skyHorizon} opacity={0.34} />
          </g>

          {/* === MIDGROUND: Layered hand-drawn Cappadocia rock cones + plateau === */}
          <g>
            {/* Mid-distance rolling mesa */}
            <path
              d="M -40 755 Q 170 725 360 748 Q 550 720 760 752 L 760 1320 L -40 1320 Z"
              fill="url(#s1-ground)"
              stroke={PAL.charcoalInk}
              strokeWidth={3.2}
            />

            {/* Main Cappadocia volcanic rock cones */}
            <RockCone
              x={78}
              baseY={775}
              w={175}
              h={310}
              fill={PAL.warmBeige}
              shade={PAL.dustyBrownLight}
              capFill={PAL.dustyBrownDark}
            />
            <RockCone
              x={210}
              baseY={768}
              w={110}
              h={195}
              fill={PAL.warmBeigeLight}
              shade={PAL.warmBeigeDark}
              capFill={PAL.dustyBrown}
            />
            <RockCone
              x={515}
              baseY={772}
              w={130}
              h={240}
              fill={PAL.warmBeigeLight}
              shade={PAL.dustyBrownLight}
              capFill={PAL.dustyBrownDark}
            />
            <RockCone
              x={648}
              baseY={788}
              w={185}
              h={345}
              fill={PAL.warmBeige}
              shade={PAL.dustyBrown}
              capFill={PAL.earthDeep}
            />

            {/* Subtle ground contour ridges & hand-drawn ink hatch lines */}
            <path
              d="M -20 825 Q 180 808 360 824 Q 540 838 740 818"
              fill="none"
              stroke={PAL.dustyBrownDark}
              strokeWidth={2.2}
              opacity={0.42}
            />
            <g stroke={PAL.charcoalInk} strokeWidth={1.6} opacity={0.28} strokeLinecap="round">
              {SHOT1_HATCH.map((h, i) => (
                <line key={i} x1={h.x} y1={h.y} x2={h.x + h.len} y2={h.y + 3} />
              ))}
            </g>
            {SHOT1_PEBBLES.map((p, i) => (
              <ellipse
                key={i}
                cx={p.x}
                cy={p.y}
                rx={p.rx}
                ry={p.ry}
                fill={p.fill}
                stroke={PAL.charcoalInk}
                strokeWidth={1.4}
                opacity={0.75}
              />
            ))}

            {/* Muted olive shrubs */}
            <MutedShrub x={135} y={782} scale={1.05} />
            <MutedShrub x={445} y={774} scale={0.78} />
            <MutedShrub x={615} y={806} scale={1.15} />

            {/* Ground opening / carved stone entrance crevice (Hook: what lies beneath!) */}
            <g transform="translate(468, 888)">
              {/* Rim rock slab */}
              <path
                d="M -92 6 C -84 -18, -32 -28, 28 -24 C 76 -20, 102 -4, 96 14 C 86 34, 24 42, -38 36 C -76 32, -98 20, -92 6 Z"
                fill={PAL.dustyBrown}
                stroke={PAL.charcoalInk}
                strokeWidth={3.6}
              />
              {/* Dark recessed pit opening */}
              <path
                d="M -66 4 C -58 -10, -18 -16, 26 -13 C 62 -10, 76 0, 70 11 C 62 24, 18 28, -28 24 C -56 21, -72 13, -66 4 Z"
                fill={PAL.deepNavyDark}
                stroke={PAL.charcoalInk}
                strokeWidth={3.4}
              />
              {/* Faint carved stone steps descending inside */}
              <path
                d="M -32 3 L 22 1 L 18 9 L -36 11 Z"
                fill={PAL.dustyBrownDark}
                opacity={0.75}
              />
              <path
                d="M -20 12 L 28 10 L 24 18 L -24 20 Z"
                fill={PAL.earthDeep}
                opacity={0.7}
              />
              {/* Subtle mysterious amber glimmer from below */}
              <ellipse cx={6} cy={12} rx={58} ry={22} fill="url(#s1-crevice-amber)" />
            </g>

            {/* CHARACTER 01: Enters walking then points down at the ground opening */}
            <ExplorerCharacter
              x={charX}
              y={882}
              scale={1.3}
              facing={1}
              pose="point_down"
              walkPhase={walkPhase}
              pointBlend={pointBlend}
              expression="smile"
              eyeOffsetX={10}
              eyeOffsetY={interpolate(pointBlend, [0, 1], [1, 7])}
            />
          </g>

          {/* === FOREGROUND: Close boulders & dry olive tufts for depth parallax === */}
          <g transform={`translate(${fgParallaxX}, 0)`}>
            {/* Bottom-left foreground boulder */}
            <path
              d="M -55 1290 L -55 980 C -10 955, 58 968, 92 1018 C 122 1062, 134 1145, 128 1290 Z"
              fill={PAL.earthDeep}
              stroke={PAL.charcoalInk}
              strokeWidth={4.5}
            />
            <path
              d="M -30 982 C 12 970, 55 985, 84 1025 L 48 1040 C 20 1008, -10 998, -30 982 Z"
              fill={PAL.dustyBrown}
              opacity={0.55}
            />
            {/* Bottom-right foreground rock */}
            <path
              d="M 775 1290 L 775 955 C 722 948, 668 978, 636 1030 C 608 1076, 598 1160, 608 1290 Z"
              fill={PAL.earthDeep}
              stroke={PAL.charcoalInk}
              strokeWidth={4.5}
            />
            <MutedShrub x={66} y={986} scale={1.15} />
            <MutedShrub x={662} y={975} scale={1.08} />
          </g>
        </g>

        {/* === DOCUMENTARY TITLE OVERLAY (Top safe area — never blocks caption) === */}
        <g
          transform={`translate(360, ${142 + titleY})`}
          opacity={titleOpacity}
        >
          {/* Translucent dark slate documentary plaque for crisp readability */}
          <rect
            x={-232}
            y={-58}
            width={464}
            height={132}
            rx={16}
            fill={PAL.deepNavy}
            opacity={0.78}
            stroke={PAL.amberMain}
            strokeWidth={2}
            strokeOpacity={0.55}
          />
          {/* Top thin amber rule + diamond */}
          <line
            x1={-130}
            y1={-34}
            x2={-16}
            y2={-34}
            stroke={PAL.amberMain}
            strokeWidth={2}
            opacity={0.85}
          />
          <polygon points="0,-40 6,-34 0,-28 -6,-34" fill={PAL.amberMain} />
          <line
            x1={16}
            y1={-34}
            x2={130}
            y2={-34}
            stroke={PAL.amberMain}
            strokeWidth={2}
            opacity={0.85}
          />
          {/* Main title: DERINKUYU */}
          <text
            x={0}
            y={18}
            textAnchor="middle"
            fill={PAL.headWhite}
            fontFamily={SYSTEM_SANS}
            fontSize={52}
            fontWeight={900}
            letterSpacing={6}
          >
            DERINKUYU
          </text>
          {/* Subtitle: kota di bawah tanah */}
          <text
            x={0}
            y={52}
            textAnchor="middle"
            fill={PAL.amberBright}
            fontFamily={SYSTEM_SANS}
            fontSize={22}
            fontWeight={700}
            letterSpacing={2.5}
          >
            kota di bawah tanah
          </text>
        </g>

        <DocumentaryGrainAndVignette idPrefix="s1" vignetteOpacity={0.3} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// SHOT 02 (Frames 60–119): ENV02 LORONG TANGGA BATU MENURUN + SENTER AMBER
// ============================================================================
const SHOT2_BLOCKS = buildStoneBlocks(
  -60,
  40,
  920,
  1120,
  64,
  118,
  [PAL.warmBeige, PAL.warmBeigeDark, PAL.concreteGrey, PAL.deepNavy],
  201,
);

const SHOT2_DUST = Array.from({length: 18}, (_, i) => ({
  baseX: 250 + det(i * 6 + 41) * 380,
  baseY: 420 + det(i * 6 + 42) * 340,
  r: 1.8 + det(i * 6 + 43) * 2.5,
  drift: det(i * 6 + 44) * Math.PI * 2,
}));

const Shot02Stairs: React.FC = () => {
  const frame = useCurrentFrame();

  // Smooth side-tracking descent down the stone staircase
  const progress = interpolate(frame, [0, 59], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Stair geometry: each step moves +72px X, +56px Y
  const stepDx = 72;
  const stepDy = 56;
  const stepsWalked = progress * 2.4;

  // World camera pans opposite to character so explorer stays hero-framed while descending
  const worldShiftX = -stepsWalked * stepDx * 0.65;
  const worldShiftY = -stepsWalked * stepDy * 0.65;

  // Character position in screen space gently advances slightly as well
  const charX = 248 + stepsWalked * stepDx * 0.35;
  const charY = 665 + stepsWalked * stepDy * 0.35;
  const walkPhase = progress * Math.PI * 4.8;

  // Flashlight sweep angle (smooth sine, deterministic)
  const flashlightAngle = Math.sin(frame * 0.13) * 14 + 4;
  const rad = (flashlightAngle * Math.PI) / 180;

  // Compute exact flashlight lens world position matching ExplorerCharacter (torsoLean=9°, bodyBob)
  const charScale = 1.32;
  const bodyBob = -Math.abs(Math.sin(walkPhase)) * 4;
  const leanRad = (9 * Math.PI) / 180;
  const localLensX = 52 + 2 + Math.cos(rad) * 27;
  const localLensY = -86 + Math.sin(rad) * 16 - 2 + Math.sin(rad) * 27;
  // Rotate around torso pivot (0, -56)
  const relX = localLensX;
  const relY = localLensY - -56;
  const rotX = relX * Math.cos(leanRad) - relY * Math.sin(leanRad);
  const rotY = relX * Math.sin(leanRad) + relY * Math.cos(leanRad) - 56 + bodyBob;
  const beamOriginX = charX + rotX * charScale;
  const beamOriginY = charY + rotY * charScale;
  const beamAngle = flashlightAngle + 9;
  const beamRad = (beamAngle * Math.PI) / 180;

  const beamLen = 540;
  const spread = 24; // half-angle degrees
  const a1 = ((beamAngle - spread) * Math.PI) / 180;
  const a2 = ((beamAngle + spread) * Math.PI) / 180;
  const bx1 = beamOriginX + Math.cos(a1) * beamLen;
  const by1 = beamOriginY + Math.sin(a1) * beamLen;
  const bx2 = beamOriginX + Math.cos(a2) * beamLen;
  const by2 = beamOriginY + Math.sin(a2) * beamLen;
  const spotX = beamOriginX + Math.cos(beamRad) * 290;
  const spotY = beamOriginY + Math.sin(beamRad) * 290;

  const fgParallaxX = interpolate(progress, [0, 1], [18, -36]);
  const fgParallaxY = interpolate(progress, [0, 1], [10, -24]);

  return (
    <AbsoluteFill style={{backgroundColor: PAL.deepNavyDark}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <defs>
          {/* Flashlight amber cone gradient */}
          <linearGradient
            id="s2-beam"
            x1={beamOriginX}
            y1={beamOriginY}
            x2={spotX + Math.cos(beamRad) * 220}
            y2={spotY + Math.sin(beamRad) * 220}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={PAL.amberBright} stopOpacity="0.88" />
            <stop offset="38%" stopColor={PAL.amberMain} stopOpacity="0.48" />
            <stop offset="82%" stopColor={PAL.amberDeep} stopOpacity="0.16" />
            <stop offset="100%" stopColor={PAL.amberDeep} stopOpacity="0" />
          </linearGradient>

          {/* Soft amber wall illumination pool */}
          <radialGradient
            id="s2-wall-spot"
            cx={spotX}
            cy={spotY}
            r={230}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={PAL.amberBright} stopOpacity="0.52" />
            <stop offset="55%" stopColor={PAL.amberMain} stopOpacity="0.22" />
            <stop offset="100%" stopColor={PAL.amberMain} stopOpacity="0" />
          </radialGradient>

          {/* Deep navy tunnel darkness outside flashlight */}
          <radialGradient
            id="s2-darkness"
            cx={beamOriginX + Math.cos(beamRad) * 160}
            cy={beamOriginY + Math.sin(beamRad) * 160}
            r={540}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={PAL.deepNavyDark} stopOpacity="0.06" />
            <stop offset="46%" stopColor={PAL.deepNavy} stopOpacity="0.48" />
            <stop offset="100%" stopColor={PAL.deepNavyDark} stopOpacity="0.88" />
          </radialGradient>

          <linearGradient id="s2-tunnel-end" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={PAL.deepNavyMid} stopOpacity="0" />
            <stop offset="75%" stopColor={PAL.deepNavy} stopOpacity="0.8" />
            <stop offset="100%" stopColor={PAL.deepNavyDark} stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* === BACKGROUND + MIDGROUND CARVED STONE TUNNEL === */}
        <g transform={`translate(${worldShiftX}, ${worldShiftY})`}>
          {/* Carved stone block wall */}
          <StoneBlocksLayer
            blocks={SHOT2_BLOCKS}
            strokeColor={PAL.charcoalInk}
            strokeWidth={2.6}
          />

          {/* Recessed arched doorway / corridor opening carved into wall */}
          <g transform="translate(465, 420)">
            <path
              d="M -68 250 L -68 45 C -68 -35, 68 -35, 68 45 L 68 250 Z"
              fill={PAL.deepNavyDark}
              stroke={PAL.charcoalInk}
              strokeWidth={4.5}
            />
            {/* Inner receding arch silhouette */}
            <path
              d="M -44 240 L -44 65 C -44 10, 44 10, 44 65 L 44 240 Z"
              fill={PAL.deepNavyMid}
              opacity={0.55}
            />
            {/* Voussoir arch stones around doorway */}
            <path
              d="M -82 50 C -82 -52, 82 -52, 82 50"
              fill="none"
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
          </g>

          {/* Sloped tunnel ceiling rock overhang */}
          <path
            d="M -120 -60 L 980 -60 L 980 540 L 820 455 Q 520 285 240 165 L -120 45 Z"
            fill={PAL.deepNavy}
            stroke={PAL.charcoalInk}
            strokeWidth={4.5}
          />
          <path
            d="M -100 32 L 245 152 Q 520 272 820 442"
            fill="none"
            stroke={PAL.dustyBrownDark}
            strokeWidth={8}
            opacity={0.45}
          />

          {/* Descending carved stone staircase (12 thick hand-drawn steps) */}
          <g>
            {/* Solid dark stone foundation under stairs */}
            <path
              d="M -120 445 L 900 1245 L 900 1560 L -120 1560 Z"
              fill={PAL.deepNavyDark}
            />
            {Array.from({length: 13}, (_, idx) => {
              const sx = -40 + idx * stepDx;
              const sy = 445 + idx * stepDy;
              return (
                <g key={idx}>
                  {/* Step top tread */}
                  <polygon
                    points={`${sx},${sy} ${sx + stepDx + 16},${sy} ${sx + stepDx + 16},${sy + 18} ${sx},${sy + 18}`}
                    fill={idx % 2 === 0 ? PAL.warmBeige : PAL.warmBeigeDark}
                    stroke={PAL.charcoalInk}
                    strokeWidth={3.2}
                    strokeLinejoin="round"
                  />
                  {/* Step vertical riser */}
                  <polygon
                    points={`${sx},${sy + 18} ${sx + stepDx + 16},${sy + 18} ${sx + stepDx + 16},${sy + stepDy + 26} ${sx},${sy + stepDy + 26}`}
                    fill={PAL.dustyBrownDark}
                    stroke={PAL.charcoalInk}
                    strokeWidth={3.2}
                    strokeLinejoin="round"
                  />
                  {/* Worn edge highlight & ink crack */}
                  <line
                    x1={sx + 8}
                    y1={sy + 6}
                    x2={sx + stepDx - 6}
                    y2={sy + 6}
                    stroke={PAL.warmBeigeLight}
                    strokeWidth={2.4}
                    opacity={0.55}
                    strokeLinecap="round"
                  />
                  <line
                    x1={sx + 20}
                    y1={sy + 26}
                    x2={sx + 28}
                    y2={sy + 42}
                    stroke={PAL.charcoalInk}
                    strokeWidth={1.8}
                    opacity={0.45}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </g>
        </g>

        {/* Deep navy fade into lower-right corridor depths */}
        <rect x={0} y={0} width={720} height={1280} fill="url(#s2-tunnel-end)" />

        {/* Ambient darkness mask centered on flashlight */}
        <rect x={0} y={0} width={720} height={1280} fill="url(#s2-darkness)" />

        {/* Warm amber light pool hitting the carved stone blocks */}
        <circle cx={spotX} cy={spotY} r={230} fill="url(#s2-wall-spot)" />

        {/* CHARACTER 01: Descending stairs holding flashlight */}
        <ExplorerCharacter
          x={charX}
          y={charY}
          scale={charScale}
          facing={1}
          pose="stairs"
          walkPhase={walkPhase}
          expression="curious"
          eyeOffsetX={11}
          eyeOffsetY={4}
          holdingFlashlight
          flashlightAngle={flashlightAngle}
          warmRim
        />

        {/* Amber flashlight beam cone sweeping across stone blocks */}
        <polygon
          points={`${beamOriginX},${beamOriginY - 8} ${bx1},${by1} ${bx2},${by2} ${beamOriginX},${beamOriginY + 8}`}
          fill="url(#s2-beam)"
        />

        {/* Deterministic dust motes illuminated inside the beam */}
        <g>
          {SHOT2_DUST.map((m, i) => {
            const mx = m.baseX + Math.sin(frame * 0.05 + m.drift) * 14;
            const my = m.baseY + Math.cos(frame * 0.04 + m.drift) * 10;
            const dist = Math.hypot(mx - spotX, my - spotY);
            const alpha = interpolate(dist, [0, 210], [0.75, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <circle
                key={i}
                cx={mx}
                cy={my}
                r={m.r}
                fill={PAL.amberBright}
                opacity={alpha}
              />
            );
          })}
        </g>

        {/* === FOREGROUND: Dark stone archway framing the passage === */}
        <g transform={`translate(${fgParallaxX}, ${fgParallaxY})`}>
          {/* Top-left heavy carved arch frame */}
          <path
            d="M -60 -40 L 470 -40 C 315 55, 165 185, 88 395 C 48 505, 36 675, 42 1320 L -60 1320 Z"
            fill={PAL.deepNavyDark}
            stroke={PAL.charcoalInk}
            strokeWidth={5}
          />
          {/* Inner stone edge highlight on foreground arch */}
          <path
            d="M 425 -20 C 280 75, 148 196, 82 395 C 50 490, 38 640, 42 980"
            fill="none"
            stroke={PAL.amberMain}
            strokeWidth={3.5}
            opacity={0.18}
          />
          {/* Bottom-right foreground dark stone corner */}
          <path
            d="M 780 960 C 705 1005, 645 1095, 615 1320 L 780 1320 Z"
            fill={PAL.deepNavyDark}
            stroke={PAL.charcoalInk}
            strokeWidth={4.5}
          />
        </g>

        <DocumentaryGrainAndVignette idPrefix="s2" vignetteOpacity={0.42} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// SHOT 03 (Frames 120–179): ENV03 RUANG BAWAH TANAH (DAPUR + PENYIMPANAN + KAGUM)
// ============================================================================
const SHOT3_BLOCKS = buildStoneBlocks(
  -40,
  180,
  1220,
  790,
  62,
  112,
  [PAL.warmBeige, PAL.warmBeigeDark, PAL.dustyBrownLight, PAL.deepNavy],
  307,
);

const ClayJar: React.FC<{
  x: number;
  y: number;
  scale?: number;
  dark?: boolean;
}> = ({x, y, scale = 1, dark = false}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Amphora / terracotta jar body */}
    <path
      d="M -16 -92 L 16 -92 L 14 -72 C 36 -56, 40 -14, 24 14 L -24 14 C -40 -14, -36 -56, -14 -72 Z"
      fill={dark ? PAL.earthDeep : '#A87654'}
      stroke={PAL.charcoalInk}
      strokeWidth={3.6}
      strokeLinejoin="round"
    />
    {/* Cel-shade right side */}
    <path
      d="M 6 -72 C 26 -54, 30 -14, 16 12 L 24 12 C 38 -14, 34 -54, 14 -72 Z"
      fill={dark ? PAL.deepNavyDark : PAL.dustyBrownDark}
      opacity={0.72}
    />
    {/* Rim */}
    <ellipse
      cx={0}
      cy={-92}
      rx={19}
      ry={5.5}
      fill={dark ? PAL.dustyBrownDark : '#C0906C'}
      stroke={PAL.charcoalInk}
      strokeWidth={3.2}
    />
    {/* Side handles */}
    <path
      d="M -16 -76 C -34 -74, -36 -52, -24 -44"
      fill="none"
      stroke={PAL.charcoalInk}
      strokeWidth={4}
      strokeLinecap="round"
    />
    <path
      d="M 16 -76 C 34 -74, 36 -52, 24 -44"
      fill="none"
      stroke={PAL.charcoalInk}
      strokeWidth={4}
      strokeLinecap="round"
    />
    {/* Decorative clay bands */}
    {!dark && (
      <g stroke={PAL.dustyBrownDark} strokeWidth={2.2} fill="none" opacity={0.65}>
        <path d="M -29 -36 Q 0 -28 29 -36" />
        <path d="M -26 -24 Q 0 -16 26 -24" />
      </g>
    )}
  </g>
);

const GrainSack: React.FC<{
  x: number;
  y: number;
  scale?: number;
  dark?: boolean;
}> = ({x, y, scale = 1, dark = false}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Bulging burlap sack */}
    <path
      d="M -16 -74 L 16 -74 C 14 -58, 42 -44, 44 -10 C 45 10, 32 18, 0 18 C -32 18, -45 10, -44 -10 C -42 -44, -14 -58, -16 -74 Z"
      fill={dark ? PAL.earthDeep : PAL.warmBeigeDark}
      stroke={PAL.charcoalInk}
      strokeWidth={3.6}
      strokeLinejoin="round"
    />
    {/* Top ruffled neck */}
    <path
      d="M -20 -88 L -10 -72 L 10 -72 L 22 -88 L 6 -82 L 0 -90 L -8 -82 Z"
      fill={dark ? PAL.dustyBrownDark : PAL.warmBeige}
      stroke={PAL.charcoalInk}
      strokeWidth={3.2}
      strokeLinejoin="round"
    />
    {/* Rope tie */}
    <rect
      x={-17}
      y={-75}
      width={34}
      height={7}
      rx={3}
      fill={PAL.dustyBrownDark}
      stroke={PAL.charcoalInk}
      strokeWidth={2.6}
    />
    {/* Cross-hatch cloth folds */}
    {!dark && (
      <g stroke={PAL.dustyBrownDark} strokeWidth={1.8} opacity={0.5} strokeLinecap="round">
        <path d="M -26 -22 Q -4 -12 20 -20" fill="none" />
        <path d="M -30 -4 Q 0 6 28 -4" fill="none" />
        <line x1={-16} y1={-40} x2={-22} y2={-26} />
        <line x1={14} y1={-40} x2={22} y2={-26} />
      </g>
    )}
  </g>
);

const OilLamp: React.FC<{x: number; y: number; pulse: number; id: string}> = ({
  x,
  y,
  pulse,
  id,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <defs>
      <radialGradient id={`lamp-${id}`} cx="50%" cy="40%" r="50%">
        <stop offset="0%" stopColor={PAL.amberBright} stopOpacity={0.78 + pulse * 0.12} />
        <stop offset="40%" stopColor={PAL.amberMain} stopOpacity={0.34 + pulse * 0.06} />
        <stop offset="100%" stopColor={PAL.amberMain} stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Warm ambient glow */}
    <circle cx={0} cy={-10} r={145 + pulse * 12} fill={`url(#lamp-${id})`} />
    {/* Clay oil lamp dish */}
    <path
      d="M -16 0 L 18 0 C 16 9, -12 10, -16 0 Z"
      fill={PAL.dustyBrownDark}
      stroke={PAL.charcoalInk}
      strokeWidth={2.6}
    />
    {/* Flame */}
    <path
      d={`M 4 -2 C 0 -12, 3 -22, 8 ${-24 - pulse * 3} C 13 -19, 14 -9, 9 -2 Z`}
      fill={PAL.amberMain}
    />
    <path
      d={`M 6 -3 C 4 -9, 6 -15, 8 ${-16 - pulse * 2} C 10 -13, 11 -7, 8 -3 Z`}
      fill={PAL.amberBright}
    />
  </g>
);

const Shot03Chamber: React.FC = () => {
  const frame = useCurrentFrame();

  // Slow documentary horizontal pan across the underground chamber (kitchen -> explorer -> storage)
  const panX = interpolate(frame, [0, 59], [-20, -370], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fgPanX = interpolate(frame, [0, 59], [0, -490], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Smooth deterministic lamp flame & steam motion (no flicker)
  const lampPulse = Math.sin(frame * 0.22) * 0.5 + 0.5;
  const steamShift = frame * 0.14;
  const charEyeX = interpolate(frame, [0, 28, 59], [-4, 4, 9], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: PAL.deepNavyDark}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <defs>
          <linearGradient id="s3-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.dustyBrown} />
            <stop offset="45%" stopColor={PAL.dustyBrownDark} />
            <stop offset="100%" stopColor={PAL.deepNavyDark} />
          </linearGradient>
          <linearGradient id="s3-vent-air" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.skyMid} stopOpacity="0.34" />
            <stop offset="65%" stopColor={PAL.skyTop} stopOpacity="0.1" />
            <stop offset="100%" stopColor={PAL.skyTop} stopOpacity="0" />
          </linearGradient>
          <radialGradient id="s3-hearth-glow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={PAL.amberBright} stopOpacity="0.88" />
            <stop offset="45%" stopColor={PAL.amberMain} stopOpacity="0.46" />
            <stop offset="100%" stopColor={PAL.amberDeep} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* === PANNING CHAMBER WORLD (1120px wide) === */}
        <g transform={`translate(${panX}, 0)`}>
          {/* Carved stone rear wall */}
          <StoneBlocksLayer
            blocks={SHOT3_BLOCKS}
            strokeColor={PAL.charcoalInk}
            strokeWidth={2.4}
          />

          {/* Subtle cool shadow glaze across rear rock */}
          <rect
            x={-40}
            y={180}
            width={1220}
            height={780}
            fill={PAL.deepNavy}
            opacity={0.34}
          />

          {/* Vaulted carved stone ceiling */}
          <path
            d="M -60 -20 L 1180 -20 L 1180 285 Q 920 215 620 245 Q 320 205 -60 280 Z"
            fill={PAL.earthDeep}
            stroke={PAL.charcoalInk}
            strokeWidth={4.5}
          />
          <path
            d="M -40 265 Q 320 192 620 232 Q 920 202 1160 270"
            fill="none"
            stroke={PAL.dustyBrown}
            strokeWidth={7}
            opacity={0.45}
          />

          {/* Vertical ventilation shaft descending from surface */}
          <g transform="translate(555, 0)">
            <rect
              x={-34}
              y={-10}
              width={68}
              height={265}
              fill={PAL.deepNavyMid}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            <polygon
              points="-30,245 30,245 88,895 -88,895"
              fill="url(#s3-vent-air)"
            />
          </g>

          {/* Stone cavern floor */}
          <path
            d="M -60 882 Q 360 868 720 884 Q 960 894 1180 878 L 1180 1320 L -60 1320 Z"
            fill="url(#s3-floor)"
            stroke={PAL.charcoalInk}
            strokeWidth={4}
          />
          {/* Floor carved flagstone joints */}
          <g stroke={PAL.charcoalInk} strokeWidth={2} opacity={0.35}>
            <line x1={120} y1={882} x2={40} y2={1060} />
            <line x1={380} y1={878} x2={340} y2={1080} />
            <line x1={680} y1={884} x2={720} y2={1080} />
            <line x1={960} y1={886} x2={1040} y2={1060} />
          </g>

          {/* === ZONE A (LEFT): LIVING ARCHWAY & STONE KITCHEN (DAPUR) === */}
          {/* Recessed dark connecting corridor arch */}
          <g transform="translate(88, 610)">
            <path
              d="M -55 272 L -55 30 C -55 -48, 55 -48, 55 30 L 55 272 Z"
              fill={PAL.deepNavyDark}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
          </g>

          {/* Recessed kitchen wall niche with small bowls & oil lamp */}
          <g transform="translate(305, 515)">
            <path
              d="M -78 44 L -78 -20 C -78 -72, 78 -72, 78 -20 L 78 44 Z"
              fill={PAL.deepNavyMid}
              stroke={PAL.charcoalInk}
              strokeWidth={3.8}
            />
            {/* Niche stone sill */}
            <rect
              x={-84}
              y={38}
              width={168}
              height={16}
              rx={3}
              fill={PAL.warmBeigeDark}
              stroke={PAL.charcoalInk}
              strokeWidth={3}
            />
            {/* Small clay bowls on shelf */}
            <path
              d="M -56 38 C -56 20, -24 20, -24 38 Z"
              fill="#A67958"
              stroke={PAL.charcoalInk}
              strokeWidth={2.5}
            />
            <path
              d="M -20 38 C -20 24, 6 24, 6 38 Z"
              fill={PAL.warmBeige}
              stroke={PAL.charcoalInk}
              strokeWidth={2.5}
            />
            {/* Glowing amber oil lamp in kitchen niche */}
            <OilLamp x={44} y={32} pulse={lampPulse} id="kitchen" />
          </g>

          {/* Stone hearth / stove (tungku batu) + cooking pot (periuk) */}
          <g transform="translate(295, 882)">
            {/* Soot darkening on wall above hearth */}
            <ellipse cx={0} cy={-185} rx={72} ry={58} fill={PAL.deepNavyDark} opacity={0.28} />

            {/* Warm ember glow */}
            <circle cx={0} cy={-62} r={160} fill="url(#s3-hearth-glow)" opacity={0.85} />

            {/* Built stone hearth body */}
            <path
              d="M -98 6 L -90 -132 L 90 -132 L 98 6 Z"
              fill={PAL.warmBeigeDark}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            {/* Hearth stone joints */}
            <g stroke={PAL.charcoalInk} strokeWidth={2.4} opacity={0.6}>
              <line x1={-92} y1={-88} x2={92} y2={-88} />
              <line x1={-94} y1={-44} x2={-44} y2={-44} />
              <line x1={44} y1={-44} x2={94} y2={-44} />
              <line x1={-32} y1={-132} x2={-32} y2={-88} />
              <line x1={32} y1={-132} x2={32} y2={-88} />
            </g>
            {/* Hearth firebox opening */}
            <path
              d="M -42 6 L -42 -48 C -42 -78, 42 -78, 42 -48 L 42 6 Z"
              fill={PAL.deepNavyDark}
              stroke={PAL.charcoalInk}
              strokeWidth={3.5}
            />
            {/* Glowing embers & gentle fire tongues */}
            <ellipse cx={0} cy={-6} rx={32} ry={12} fill={PAL.amberDeep} />
            <path
              d={`M -20 -8 C -16 -32, -4 -42, 0 ${-46 - lampPulse * 5} C 8 -38, 18 -26, 20 -8 Z`}
              fill={PAL.amberMain}
            />
            <path
              d={`M -9 -8 C -6 -22, 0 -29, 2 ${-32 - lampPulse * 3} C 7 -24, 11 -16, 10 -8 Z`}
              fill={PAL.amberBright}
            />

            {/* Cooking pot (periuk) sitting on stone hearth */}
            <g transform="translate(0, -132)">
              <path
                d="M -38 -44 L 38 -44 C 46 -22, 42 4, 24 8 L -24 8 C -42 4, -46 -22, -38 -44 Z"
                fill={PAL.beanieDark}
                stroke={PAL.inkBlack}
                strokeWidth={3.8}
              />
              <ellipse
                cx={0}
                cy={-44}
                rx={40}
                ry={8}
                fill={PAL.concreteGrey}
                stroke={PAL.inkBlack}
                strokeWidth={3.2}
              />
              {/* Deterministic rising wisps of steam */}
              <g
                fill="none"
                stroke={PAL.headWhite}
                strokeWidth={3.2}
                strokeLinecap="round"
                opacity={0.42}
              >
                <path
                  d={`M -14 -56 Q ${-22 + Math.sin(steamShift) * 6} -78 ${-10 + Math.cos(steamShift) * 5} -102`}
                />
                <path
                  d={`M 2 -58 Q ${12 + Math.cos(steamShift + 1) * 6} -84 ${-2 + Math.sin(steamShift + 1) * 5} -114`}
                />
                <path
                  d={`M 18 -54 Q ${24 + Math.sin(steamShift + 2) * 5} -76 ${14 + Math.cos(steamShift + 2) * 5} -96`}
                />
              </g>
            </g>
          </g>

          {/* === ZONE B (CENTER): CHARACTER 01 IN AWE (KAGUM) === */}
          <ExplorerCharacter
            x={558}
            y={896}
            scale={1.38}
            facing={1}
            pose="awe"
            walkPhase={frame * 0.14}
            expression="awe"
            eyeOffsetX={charEyeX}
            eyeOffsetY={-2}
            warmRim
          />

          {/* === ZONE C (RIGHT): STORAGE ALCOVE (GUCI + KARUNG + LAMPU MINYAK) === */}
          {/* Carved stone storage alcove */}
          <g transform="translate(892, 520)">
            <path
              d="M -138 118 L -138 -30 C -138 -108, 138 -108, 138 -30 L 138 118 Z"
              fill={PAL.deepNavyMid}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            {/* Upper carved stone shelf */}
            <rect
              x={-136}
              y={24}
              width={272}
              height={16}
              fill={PAL.warmBeigeDark}
              stroke={PAL.charcoalInk}
              strokeWidth={3}
            />
            {/* Lower alcove sill */}
            <rect
              x={-144}
              y={114}
              width={288}
              height={18}
              rx={3}
              fill={PAL.warmBeige}
              stroke={PAL.charcoalInk}
              strokeWidth={3.2}
            />

            {/* Small jars & oil lamp on upper shelf */}
            <ClayJar x={-74} y={14} scale={0.58} />
            <ClayJar x={-22} y={14} scale={0.5} />
            <OilLamp x={62} y={18} pulse={1 - lampPulse} id="storage" />

            {/* Medium jars on lower shelf */}
            <ClayJar x={-82} y={102} scale={0.68} />
            <ClayJar x={-8} y={102} scale={0.74} />
            <GrainSack x={74} y={100} scale={0.72} />
          </g>

          {/* Floor storage cluster: large terracotta jars (guci) + tied grain sacks (karung) */}
          <GrainSack x={775} y={874} scale={1.15} />
          <ClayJar x={875} y={882} scale={1.18} />
          <ClayJar x={968} y={880} scale={0.96} />
          <GrainSack x={1035} y={878} scale={1.08} />
        </g>

        {/* === FOREGROUND: Dark cel-shaded framing jars/sacks with faster pan parallax === */}
        <g transform={`translate(${fgPanX}, 0)`}>
          <ClayJar x={64} y={1030} scale={1.65} dark />
          <GrainSack x={1125} y={1025} scale={1.55} dark />
        </g>

        <DocumentaryGrainAndVignette idPrefix="s3" vignetteOpacity={0.38} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// SHOT 04 (Frames 180–239): ENV04 CROSS-SECTION TANAH BERLAPIS (4 TINGKAT MENYALA)
// ============================================================================
const STRATA_ROCKS = Array.from({length: 44}, (_, i) => ({
  x: 18 + det(i * 5 + 71) * 684,
  y: 285 + det(i * 5 + 72) * 760,
  rx: 4 + det(i * 5 + 73) * 10,
  ry: 2 + det(i * 5 + 74) * 4,
}));

// Tiny minimalist stickman inhabitant silhouettes inside the 4 levels
const TinyInhabitant: React.FC<{
  x: number;
  y: number;
  variant: 'stand' | 'walk' | 'carry';
  opacity: number;
}> = ({x, y, variant, opacity}) => (
  <g transform={`translate(${x}, ${y})`} opacity={opacity}>
    {/* Tiny circle head */}
    <circle cx={0} cy={-26} r={4.6} fill={PAL.charcoalInk} />
    {/* Body line */}
    <line
      x1={0}
      y1={-21}
      x2={0}
      y2={-10}
      stroke={PAL.charcoalInk}
      strokeWidth={3.2}
      strokeLinecap="round"
    />
    {/* Legs */}
    <path
      d={
        variant === 'walk'
          ? 'M 0 -10 L -5 -1 M 0 -10 L 6 -1'
          : 'M 0 -10 L -3.5 -1 M 0 -10 L 3.5 -1'
      }
      stroke={PAL.charcoalInk}
      strokeWidth={2.6}
      strokeLinecap="round"
    />
    {/* Arms */}
    {variant === 'carry' ? (
      <>
        <path
          d="M 0 -18 L 7 -15 M 0 -18 L 6 -21"
          stroke={PAL.charcoalInk}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <circle cx={9} cy={-18} r={3.2} fill={PAL.dustyBrownDark} />
      </>
    ) : (
      <path
        d="M -6 -13 L 0 -18 L 6 -14"
        fill="none"
        stroke={PAL.charcoalInk}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    )}
  </g>
);

const Shot04CrossSection: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Gentle architectural scale zoom-out
  const camScale = interpolate(frame, [0, 59], [1.04, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 4 underground levels lighting up SEQUENTIALLY in warm amber!
  const glow1 = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: {damping: 16, stiffness: 90},
  });
  const glow2 = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: {damping: 16, stiffness: 90},
  });
  const glow3 = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: {damping: 16, stiffness: 90},
  });
  const glow4 = spring({
    frame: Math.max(0, frame - 38),
    fps,
    config: {damping: 16, stiffness: 90},
  });

  const levelColor = (g: number): string =>
    g > 0.08 ? PAL.amberMain : PAL.deepNavyMid;

  return (
    <AbsoluteFill style={{backgroundColor: PAL.deepNavyDark}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <defs>
          <linearGradient id="s4-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.skyTop} />
            <stop offset="100%" stopColor={PAL.skyHorizon} />
          </linearGradient>
          <linearGradient id="s4-chamber-lit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.amberBright} />
            <stop offset="55%" stopColor={PAL.amberMain} />
            <stop offset="100%" stopColor="#C47D34" />
          </linearGradient>
          <linearGradient id="s4-bottom-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.deepNavyDark} stopOpacity="0" />
            <stop offset="100%" stopColor={PAL.deepNavyDark} stopOpacity="0.92" />
          </linearGradient>
        </defs>

        <g transform={`translate(360, 620) scale(${camScale}) translate(-360, -620)`}>
          {/* === TOP SURFACE STRIP: Sky + Cappadocia fairy chimneys === */}
          <rect x={-30} y={-30} width={780} height={295} fill="url(#s4-sky)" />

          {/* Distant mini cones */}
          <RockCone
            x={95}
            baseY={248}
            w={78}
            h={125}
            fill={PAL.warmBeige}
            shade={PAL.dustyBrownLight}
            capFill={PAL.dustyBrownDark}
            outlineW={2.4}
          />
          <RockCone
            x={195}
            baseY={248}
            w={62}
            h={98}
            fill={PAL.warmBeigeLight}
            shade={PAL.warmBeigeDark}
            capFill={PAL.dustyBrown}
            outlineW={2.4}
          />
          <RockCone
            x={525}
            baseY={248}
            w={72}
            h={118}
            fill={PAL.warmBeigeLight}
            shade={PAL.dustyBrownLight}
            capFill={PAL.dustyBrownDark}
            outlineW={2.4}
          />
          <RockCone
            x={625}
            baseY={252}
            w={92}
            h={148}
            fill={PAL.warmBeige}
            shade={PAL.dustyBrown}
            capFill={PAL.earthDeep}
            outlineW={2.4}
          />
          <MutedShrub x={265} y={244} scale={0.62} />
          <MutedShrub x={448} y={246} scale={0.58} />

          {/* === LAYERED EARTH CROSS-SECTION (TANAH BERLAPIS) === */}
          {/* Stratum 1: Topsoil warm beige/dusty brown */}
          <path
            d="M -30 245 Q 180 232 360 246 Q 540 236 750 248 L 750 420 L -30 420 Z"
            fill={PAL.dustyBrownLight}
            stroke={PAL.charcoalInk}
            strokeWidth={3.5}
          />
          {/* Stratum 2: Dusty brown tuff */}
          <path
            d="M -30 398 Q 200 384 410 404 Q 580 416 750 396 L 750 580 L -30 580 Z"
            fill={PAL.dustyBrown}
            stroke={PAL.charcoalInk}
            strokeWidth={2.5}
          />
          {/* Stratum 3: Deep brown earth */}
          <path
            d="M -30 562 Q 190 578 390 558 Q 570 548 750 568 L 750 755 L -30 755 Z"
            fill={PAL.dustyBrownDark}
            stroke={PAL.charcoalInk}
            strokeWidth={2.5}
          />
          {/* Stratum 4: Umber stone */}
          <path
            d="M -30 732 Q 210 718 420 740 Q 590 750 750 728 L 750 935 L -30 935 Z"
            fill={PAL.earthDeep}
            stroke={PAL.charcoalInk}
            strokeWidth={2.5}
          />
          {/* Stratum 5: Deep slate bedrock */}
          <path
            d="M -30 912 Q 240 928 450 906 Q 600 896 750 916 L 750 1320 L -30 1320 Z"
            fill={PAL.deepNavy}
            stroke={PAL.charcoalInk}
            strokeWidth={2.5}
          />

          {/* Deterministic pebbles & strata texture cracks */}
          {STRATA_ROCKS.map((r, i) => (
            <ellipse
              key={i}
              cx={r.x}
              cy={r.y}
              rx={r.rx}
              ry={r.ry}
              fill={i % 2 === 0 ? PAL.charcoalInk : PAL.warmBeigeDark}
              opacity={0.22}
            />
          ))}

          {/* === VERTICAL VENTILATION SHAFT & CONNECTING STAIR TUNNELS === */}
          {/* Main vertical air shaft running from surface through all 4 levels */}
          <rect
            x={344}
            y={238}
            width={32}
            height={688}
            fill={PAL.deepNavyMid}
            stroke={PAL.charcoalInk}
            strokeWidth={3.2}
          />
          <rect
            x={348}
            y={242}
            width={24}
            height={680}
            fill={PAL.amberMain}
            opacity={0.14 + glow4 * 0.2}
          />

          {/* Angled staircase connectors between levels */}
          <g stroke={PAL.charcoalInk} strokeWidth={3.2} strokeLinejoin="round">
            {/* Surface -> Level 1 entry */}
            <polygon
              points="182,240 218,240 250,330 212,330"
              fill={levelColor(glow1)}
              opacity={0.35 + glow1 * 0.65}
            />
            {/* Level 1 -> Level 2 */}
            <polygon
              points="495,412 532,412 480,502 444,502"
              fill={levelColor(glow2)}
              opacity={0.35 + glow2 * 0.65}
            />
            {/* Level 2 -> Level 3 */}
            <polygon
              points="178,582 214,582 258,672 222,672"
              fill={levelColor(glow3)}
              opacity={0.35 + glow3 * 0.65}
            />
            {/* Level 3 -> Level 4 */}
            <polygon
              points="465,752 502,752 456,842 420,842"
              fill={levelColor(glow4)}
              opacity={0.35 + glow4 * 0.65}
            />
          </g>

          {/* === 4 UNDERGROUND LEVELS LIGHTING UP SEQUENTIALLY === */}
          {/* LEVEL 1 (y: 326..414) */}
          <g>
            <path
              d="M 118 414 L 118 358 C 118 328, 286 328, 286 358 L 286 376 L 414 376 L 414 352 C 414 324, 594 324, 594 352 L 594 414 Z"
              fill={PAL.deepNavyMid}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            <path
              d="M 118 414 L 118 358 C 118 328, 286 328, 286 358 L 286 376 L 414 376 L 414 352 C 414 324, 594 324, 594 352 L 594 414 Z"
              fill="url(#s4-chamber-lit)"
              opacity={glow1 * 0.92}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            {/* Tiny silhouettes + storage jars on Level 1 */}
            <TinyInhabitant x={176} y={412} variant="carry" opacity={0.35 + glow1 * 0.65} />
            <TinyInhabitant x={472} y={412} variant="stand" opacity={0.35 + glow1 * 0.65} />
            <TinyInhabitant x={542} y={412} variant="walk" opacity={0.35 + glow1 * 0.65} />
          </g>

          {/* LEVEL 2 (y: 496..584) — CONTAINS SMALL CHARACTER 01! */}
          <g>
            <path
              d="M 88 584 L 88 524 C 88 494, 305 494, 305 524 L 305 544 L 410 544 L 410 520 C 410 492, 628 492, 628 520 L 628 584 Z"
              fill={PAL.deepNavyMid}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            <path
              d="M 88 584 L 88 524 C 88 494, 305 494, 305 524 L 305 544 L 410 544 L 410 520 C 410 492, 628 492, 628 520 L 628 584 Z"
              fill="url(#s4-chamber-lit)"
              opacity={glow2 * 0.92}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            {/* Small faithful CHARACTER 01 on Level 2! */}
            <ExplorerCharacter
              x={196}
              y={581}
              scale={0.31}
              facing={1}
              pose="stand_mini"
              expression="curious"
              warmRim
            />
            {/* Tiny inhabitants on right wing of Level 2 */}
            <TinyInhabitant x={486} y={582} variant="stand" opacity={0.3 + glow2 * 0.7} />
            <TinyInhabitant x={516} y={582} variant="carry" opacity={0.3 + glow2 * 0.7} />
            <TinyInhabitant x={582} y={582} variant="walk" opacity={0.3 + glow2 * 0.7} />
          </g>

          {/* LEVEL 3 (y: 666..754) — Wide gathering hall with pillars */}
          <g>
            <path
              d="M 102 754 L 102 692 C 102 664, 616 664, 616 692 L 616 754 Z"
              fill={PAL.deepNavyMid}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            <path
              d="M 102 754 L 102 692 C 102 664, 616 664, 616 692 L 616 754 Z"
              fill="url(#s4-chamber-lit)"
              opacity={glow3 * 0.92}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            {/* Carved stone pillars */}
            <rect
              x={256}
              y={676}
              width={20}
              height={78}
              fill={PAL.earthDeep}
              stroke={PAL.charcoalInk}
              strokeWidth={3}
            />
            <rect
              x={444}
              y={676}
              width={20}
              height={78}
              fill={PAL.earthDeep}
              stroke={PAL.charcoalInk}
              strokeWidth={3}
            />
            {/* Silhouettes of inhabitants gathering */}
            <TinyInhabitant x={165} y={752} variant="walk" opacity={0.28 + glow3 * 0.72} />
            <TinyInhabitant x={210} y={752} variant="stand" opacity={0.28 + glow3 * 0.72} />
            <TinyInhabitant x={318} y={752} variant="carry" opacity={0.28 + glow3 * 0.72} />
            <TinyInhabitant x={404} y={752} variant="stand" opacity={0.28 + glow3 * 0.72} />
            <TinyInhabitant x={540} y={752} variant="walk" opacity={0.28 + glow3 * 0.72} />
          </g>

          {/* LEVEL 4 (y: 836..924) — Deepest refuge vaults */}
          <g>
            <path
              d="M 142 924 L 142 866 C 142 838, 326 838, 326 866 L 326 882 L 394 882 L 394 866 C 394 838, 578 838, 578 866 L 578 924 Z"
              fill={PAL.deepNavyMid}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            <path
              d="M 142 924 L 142 866 C 142 838, 326 838, 326 866 L 326 882 L 394 882 L 394 866 C 394 838, 578 838, 578 866 L 578 924 Z"
              fill="url(#s4-chamber-lit)"
              opacity={glow4 * 0.92}
              stroke={PAL.charcoalInk}
              strokeWidth={4}
            />
            {/* Silhouettes in deepest refuge */}
            <TinyInhabitant x={208} y={922} variant="stand" opacity={0.25 + glow4 * 0.75} />
            <TinyInhabitant x={264} y={922} variant="carry" opacity={0.25 + glow4 * 0.75} />
            <TinyInhabitant x={458} y={922} variant="stand" opacity={0.25 + glow4 * 0.75} />
            <TinyInhabitant x={516} y={922} variant="walk" opacity={0.25 + glow4 * 0.75} />
          </g>

          {/* === FOREGROUND: Jagged cutaway earth borders on left/right + dark bottom === */}
          <path
            d="M -20 245 L 44 245 L 28 360 L 46 515 L 26 690 L 48 865 L 30 1050 L -20 1050 Z"
            fill={PAL.deepNavyDark}
            opacity={0.52}
          />
          <path
            d="M 740 245 L 676 245 L 692 380 L 674 540 L 694 715 L 672 880 L 690 1050 L 740 1050 Z"
            fill={PAL.deepNavyDark}
            opacity={0.52}
          />
          <rect x={-30} y={950} width={780} height={360} fill="url(#s4-bottom-fade)" />
        </g>

        <DocumentaryGrainAndVignette idPrefix="s4" vignetteOpacity={0.34} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// SHOT 05 (Frames 240–299): CLOSE-UP KARAKTER BINGUNG + TANDA TANYA (CONTINUITY-INDEPENDENT)
// ============================================================================
const SHOT5_BLOCKS = buildStoneBlocks(
  -30,
  -20,
  780,
  1320,
  96,
  165,
  [PAL.warmBeigeDark, PAL.dustyBrownLight, PAL.concreteGrey, PAL.deepNavy],
  503,
);

const Shot05CloseUp: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Gentle settle in first 18 frames, then rock-steady for continuity-independent ending
  const camScale = interpolate(frame, [0, 18], [1.035, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Scratching beanie frames 0..34, then settling smoothly into steady direct gaze at viewer
  const scratchPhase = frame * 0.36;
  const scratchEaseOut = interpolate(frame, [28, 42], [1, 0.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lookAtCamera = interpolate(frame, [26, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Floating + gently pulsing large question mark
  const qPop = spring({
    frame,
    fps,
    config: {damping: 14, stiffness: 120},
  });
  const qFloatY = Math.sin(frame * 0.12) * 8;
  const qPulse = 1 + Math.sin(frame * 0.16) * 0.045;
  const qScale = qPop * qPulse;

  return (
    <AbsoluteFill style={{backgroundColor: PAL.deepNavyDark}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <defs>
          <radialGradient id="s5-amber-key" cx="24%" cy="32%" r="65%">
            <stop offset="0%" stopColor={PAL.amberMain} stopOpacity="0.34" />
            <stop offset="55%" stopColor={PAL.amberDeep} stopOpacity="0.1" />
            <stop offset="100%" stopColor={PAL.deepNavyDark} stopOpacity="0.62" />
          </radialGradient>
          <radialGradient id="s5-q-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={PAL.amberBright} stopOpacity="0.45" />
            <stop offset="58%" stopColor={PAL.amberMain} stopOpacity="0.16" />
            <stop offset="100%" stopColor={PAL.amberMain} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="s5-q-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.amberBright} />
            <stop offset="55%" stopColor={PAL.amberMain} />
            <stop offset="100%" stopColor={PAL.amberDeep} />
          </linearGradient>
        </defs>

        <g transform={`translate(360, 640) scale(${camScale}) translate(-360, -640)`}>
          {/* === BACKGROUND: Close-up carved stone wall === */}
          <StoneBlocksLayer
            blocks={SHOT5_BLOCKS}
            strokeColor={PAL.charcoalInk}
            strokeWidth={3.2}
          />
          {/* Subtle carved relief arch detail on stone behind explorer */}
          <path
            d="M 100 1280 L 100 460 C 100 220, 620 220, 620 460 L 620 1280"
            fill="none"
            stroke={PAL.charcoalInk}
            strokeWidth={6}
            opacity={0.32}
          />
          {/* Moody warm key light + deep navy atmospheric shadows */}
          <rect x={0} y={0} width={720} height={1280} fill="url(#s5-amber-key)" />

          {/* === MIDGROUND: CLOSE-UP CHARACTER 01 (CONFUSED -> STEADY GAZE) === */}
          <ExplorerCloseUp
            x={338}
            y={1064}
            scale={2.48}
            scratchPhase={scratchPhase}
            scratchEaseOut={scratchEaseOut}
            lookAtCamera={lookAtCamera}
          />

          {/* === FLOATING PULSING HAND-DRAWN QUESTION MARK === */}
          <g
            transform={`translate(542, ${272 + qFloatY}) scale(${qScale}) rotate(6)`}
          >
            {/* Soft pulsing amber aura */}
            <circle cx={0} cy={12} r={126} fill="url(#s5-q-glow)" />

            {/* Drop shadow */}
            <g transform="translate(8, 10)" opacity={0.38}>
              <path
                d="M -42 -42 C -42 -96, 48 -98, 52 -46 C 55 -10, 14 4, 12 36 L -16 36 C -16 -4, 22 -18, 20 -44 C 19 -66, -14 -66, -15 -42 Z"
                fill={PAL.deepNavyDark}
              />
              <circle cx={-2} cy={74} r={17} fill={PAL.deepNavyDark} />
            </g>

            {/* Main hand-drawn question mark hook */}
            <path
              d="M -42 -42 C -42 -96, 48 -98, 52 -46 C 55 -10, 14 4, 12 36 L -16 36 C -16 -4, 22 -18, 20 -44 C 19 -66, -14 -66, -15 -42 Z"
              fill="url(#s5-q-fill)"
              stroke={PAL.inkBlack}
              strokeWidth={8.5}
              strokeLinejoin="round"
            />
            {/* Highlight line inside question mark */}
            <path
              d="M -26 -46 C -24 -76, 26 -78, 34 -48"
              fill="none"
              stroke={PAL.headWhite}
              strokeWidth={4.5}
              strokeLinecap="round"
              opacity={0.75}
            />
            {/* Dot */}
            <circle
              cx={-2}
              cy={74}
              r={17}
              fill="url(#s5-q-fill)"
              stroke={PAL.inkBlack}
              strokeWidth={8.5}
            />

            {/* Subtle hand-drawn mystery spark ticks */}
            <g
              stroke={PAL.amberBright}
              strokeWidth={4.5}
              strokeLinecap="round"
              opacity={0.78}
            >
              <line x1={68} y1={-64} x2={84} y2={-74} />
              <line x1={74} y1={-36} x2={92} y2={-36} />
              <line x1={-66} y1={-58} x2={-80} y2={-66} />
            </g>
          </g>

          {/* === FOREGROUND: Soft dark stone edge corners === */}
          <path
            d="M 0 0 L 125 0 C 65 80, 32 180, 0 320 Z"
            fill={PAL.deepNavyDark}
            opacity={0.45}
          />
          <path
            d="M 720 0 L 605 0 C 660 85, 690 185, 720 310 Z"
            fill={PAL.deepNavyDark}
            opacity={0.42}
          />
        </g>

        <DocumentaryGrainAndVignette idPrefix="s5" vignetteOpacity={0.4} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BURNED-IN WORD-BY-WORD KARAOKE CAPTION (ALWAYS ON TOP, Y ~ 1055–1180)
// ============================================================================
const KaraokeCaption: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTime = frame / fps;

  const activePhrase = CAPTION_PHRASES.find(
    (p) => currentTime >= p.showFrom && currentTime < p.showUntil,
  );

  if (!activePhrase) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 1056,
        left: 0,
        width: 720,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 660,
          boxSizing: 'border-box',
          padding: '14px 26px',
          borderRadius: 24,
          backgroundColor: 'rgba(13, 17, 27, 0.80)',
          border: '1.5px solid rgba(255, 255, 255, 0.14)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.48)',
          fontFamily: SYSTEM_SANS,
          fontSize: 29,
          fontWeight: 800,
          lineHeight: 1.34,
          textAlign: 'center',
        }}
      >
        {activePhrase.words.map((item, idx) => {
          const isActive =
            currentTime >= item.start && currentTime < item.end;
          return (
            <React.Fragment key={`${item.word}-${idx}`}>
              {idx > 0 ? ' ' : null}
              <span
                style={{
                  display: 'inline-block',
                  margin: '0 4px',
                  fontFamily: SYSTEM_SANS,
                  fontSize: 29,
                  fontWeight: 800,
                  lineHeight: 1.34,
                  letterSpacing: 0.2,
                  color: isActive ? PAL.amberMain : '#FFFFFF',
                  transform: isActive ? 'scale(1.045)' : 'scale(1)',
                  transformOrigin: 'center center',
                  textShadow: isActive
                    ? '0 2px 12px rgba(242, 180, 84, 0.55), 0 2px 4px rgba(0,0,0,0.85)'
                    : '0 2px 4px rgba(0, 0, 0, 0.85)',
                }}
              >
                {item.word}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN COMPOSITION: DocEngine (300 frames @ 30fps = 10.00s EXACT, 720x1280)
// Sharp documentary multi-cuts across 5 shots x 60 frames (2.0s each)
// ============================================================================
export const DocEngine: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: PAL.deepNavyDark}}>
      {/* Shot 01: 0.0s – 2.0s (frames 0–59) — ENV01 Permukaan Cappadocia + Judul */}
      <Sequence from={0} durationInFrames={60}>
        <Shot01Surface />
      </Sequence>

      {/* Shot 02: 2.0s – 4.0s (frames 60–119) — ENV02 Turun Tangga + Senter Amber */}
      <Sequence from={60} durationInFrames={60}>
        <Shot02Stairs />
      </Sequence>

      {/* Shot 03: 4.0s – 6.0s (frames 120–179) — ENV03 Ruang Bawah Tanah + Dapur + Penyimpanan */}
      <Sequence from={120} durationInFrames={60}>
        <Shot03Chamber />
      </Sequence>

      {/* Shot 04: 6.0s – 8.0s (frames 180–239) — ENV04 Cross-Section 4 Tingkat Menyala Berurutan */}
      <Sequence from={180} durationInFrames={60}>
        <Shot04CrossSection />
      </Sequence>

      {/* Shot 05: 8.0s – 10.0s (frames 240–299) — Close-Up Bingung + Tanda Tanya (Final Stabil) */}
      <Sequence from={240} durationInFrames={60}>
        <Shot05CloseUp />
      </Sequence>

      {/* Burned-in word-by-word karaoke caption always rendered above all shots */}
      <KaraokeCaption />
    </AbsoluteFill>
  );
};
