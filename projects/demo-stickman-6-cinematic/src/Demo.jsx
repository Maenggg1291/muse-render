import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import captions from './captions.json';

// ============================================================================
// Deterministic PRNG & Math Helpers (No Math.random / Date.now)
// ============================================================================
const hash01 = (seed) => {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const lerp = (a, b, t) => a + (b - a) * t;

const mixHex = (hexA, hexB, t) => {
  const k = clamp01(t);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, k));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, k));
  const bl = Math.round(lerp(a & 255, b & 255, k));
  return `rgb(${r}, ${g}, ${bl})`;
};

// ============================================================================
// Locked Visual Palette & Typography
// ============================================================================
const FONT_STACK = "'Segoe UI', system-ui, sans-serif";

const PALETTE = {
  ink: '#151922',
  inkSoft: '#222A3A',
  indigoDeep: '#0C1426',
  indigoNight: '#16233F',
  indigoMid: '#213358',
  indigoStone: '#1A2742',
  stoneDark: '#121B30',
  stoneMid: '#253552',
  stoneWarm: '#4D4138',
  seaDeep: '#0B2F39',
  seaTeal: '#14505C',
  seaLight: '#1E6B78',
  foam: '#DCE9EC',
  foamSoft: '#A9C5CC',
  amber: '#FFB84D',
  amberHot: '#FFF0C2',
  amberDeep: '#D97B1E',
  mustard: '#E8A81C',
  mustardShadow: '#B97C0E',
  mustardHi: '#F6C653',
  tealCap: '#123F49',
  tealCapCuff: '#1B5764',
  tealScarf: '#175B67',
  tealScarfHi: '#247786',
  offWhite: '#E9E3D5',
  offWhiteShade: '#ADB4BE',
  redBand: '#8E2B2A',
  redBandShade: '#5C191C',
  boot: '#5E3822',
  bootSole: '#331D11',
  headWhite: '#F7F9FB',
  headShade: '#C4D1DF',
  dawnOrange: '#F39468',
  dawnPink: '#E57482',
};

// ============================================================================
// Character C01: "Bara" (Reusable Character Sheet Contract)
// Oversized white round head with pale blue-grey right shading, thick dark
// outline, solid black oval eyes, expressive black mouth, thin black stick
// limbs, white mitten hands, brown boots, mustard raincoat with 2 dark buttons,
// fluttering teal knitted scarf, dark teal knit cap.
// NO cape, NO beard, NO glasses, NO hat brim, NO hair tuft, NO extra fingers.
// ============================================================================
const Bara = ({
  x = 0,
  y = 0,
  scale = 1,
  facing = 1,
  expression = 'determined', // 'worried' | 'determined' | 'relieved'
  pose = 'climb', // 'climb' | 'wave' | 'idle'
  walkPhase = 0,
  windPhase = 0,
  lookUp = 0, // 0..1
  wavePhase = 0, // 0..1 (0 = down, >0 = waving)
  holdingLantern = false,
  lanternSwing = 0, // degrees
  amberRim = 0, // 0..1 warm bounce light on head/coat
  idPrefix = 'bara',
}) => {
  // Climbing kinematics
  const stride = pose === 'climb' ? Math.sin(walkPhase) : 0;
  const oppStride = pose === 'climb' ? Math.sin(walkPhase + Math.PI) : 0;
  const frontLift = pose === 'climb' ? Math.max(0, Math.cos(walkPhase)) : 0;
  const backLift = pose === 'climb' ? Math.max(0, Math.cos(walkPhase + Math.PI)) : 0;

  const bodyLean =
    pose === 'climb' ? 9 + Math.sin(walkPhase * 2) * 2.2 : pose === 'wave' ? -2 : 0;
  const bodyBob = pose === 'climb' ? -Math.abs(Math.sin(walkPhase)) * 8 : 0;

  // Leg joint coordinates (origin 0,0 = waist/hip)
  const hipY = 24;
  // Back leg
  const bKneeX = pose === 'climb' ? -8 + oppStride * 18 : -9;
  const bKneeY = pose === 'climb' ? 56 - oppStride * 10 - backLift * 18 : 66;
  const bFootX = pose === 'climb' ? -14 + oppStride * 26 : -11;
  const bFootY = pose === 'climb' ? 96 - oppStride * 15 - backLift * 24 : 106;
  const bBootRot = pose === 'climb' ? -8 + backLift * 24 : 0;

  // Front leg
  const fKneeX = pose === 'climb' ? 10 + stride * 18 : 10;
  const fKneeY = pose === 'climb' ? 56 - stride * 10 - frontLift * 18 : 66;
  const fFootX = pose === 'climb' ? 6 + stride * 28 : 12;
  const fFootY = pose === 'climb' ? 96 - stride * 15 - frontLift * 24 : 106;
  const fBootRot = pose === 'climb' ? -6 + frontLift * 22 : 0;

  // Back arm
  const shY = -36;
  const bElbowX = pose === 'climb' ? -26 - stride * 12 : -22;
  const bElbowY = pose === 'climb' ? -10 - stride * 10 : 2;
  const bHandX = pose === 'climb' ? -40 - stride * 16 : -26;
  const bHandY = pose === 'climb' ? 12 - stride * 18 : 26;

  // Front arm (holding lantern OR waving OR idle)
  let fElbowX = 24;
  let fElbowY = 0;
  let fHandX = 32;
  let fHandY = 24;

  if (holdingLantern) {
    const reachBob = Math.sin(walkPhase) * 5;
    fElbowX = 32;
    fElbowY = -12 + reachBob * 0.4;
    fHandX = 64;
    fHandY = -20 + reachBob;
  } else if (pose === 'wave') {
    const raise = clamp01(wavePhase * 3);
    const wag = Math.sin(wavePhase * Math.PI * 3.5) * 16 * Math.sin(clamp01(wavePhase) * Math.PI);
    fElbowX = lerp(22, 34, raise);
    fElbowY = lerp(2, -48, raise);
    fHandX = lerp(26, 46 + wag, raise);
    fHandY = lerp(26, -86 + Math.abs(wag) * 0.15, raise);
  } else if (pose === 'climb') {
    fElbowX = 24 + stride * 12;
    fElbowY = -8 + stride * 8;
    fHandX = 38 + stride * 16;
    fHandY = 14 - stride * 12;
  }

  // Scarf flutter waves
  const w1 = Math.sin(windPhase) * 11;
  const w2 = Math.cos(windPhase * 1.35 + 0.8) * 14;
  const w3 = Math.sin(windPhase * 1.7 + 1.6) * 9;

  // Head tilt & gaze
  const headRot = -lookUp * 11 + (pose === 'climb' ? Math.sin(walkPhase) * 2.2 : 0);
  const eyeShiftX = 6 + lookUp * 2;
  const eyeShiftY = -lookUp * 5.5;

  const headClipId = `${idPrefix}-head-clip`;
  const coatClipId = `${idPrefix}-coat-clip`;

  return (
    <g transform={`translate(${x}, ${y + bodyBob}) scale(${scale * facing}, ${scale})`}>
      <defs>
        <clipPath id={headClipId}>
          <circle cx="0" cy="-94" r="39" />
        </clipPath>
        <clipPath id={coatClipId}>
          <path d="M -21 -44 L 21 -44 L 35 36 Q 0 44 -34 36 Z" />
        </clipPath>
      </defs>

      <g transform={`rotate(${bodyLean}, 0, 20)`}>
        {/* Back scarf tail (fluttering in wind) */}
        <path
          d={`M -16 -46 C -42 ${-44 + w1 * 0.6}, -64 ${-54 + w2}, -88 ${-36 + w1}
              L -83 ${-22 + w1} C -60 ${-36 + w2 * 0.85}, -38 ${-30 + w1 * 0.5}, -14 -34 Z`}
          fill={PALETTE.tealScarf}
          stroke={PALETTE.ink}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />

        {/* Back Arm (thin stick + white mitten) */}
        <path
          d={`M -16 ${shY} Q ${bElbowX} ${bElbowY} ${bHandX} ${bHandY}`}
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <g transform={`translate(${bHandX}, ${bHandY})`}>
          <ellipse
            cx="0"
            cy="0"
            rx="9.5"
            ry="8.5"
            fill={PALETTE.headWhite}
            stroke={PALETTE.ink}
            strokeWidth="3.6"
          />
          <circle
            cx="7"
            cy="-3"
            r="3.8"
            fill={PALETTE.headWhite}
            stroke={PALETTE.ink}
            strokeWidth="3"
          />
        </g>

        {/* Back Leg (thin stick + brown boot) */}
        <path
          d={`M -10 ${hipY} L ${bKneeX} ${bKneeY} L ${bFootX} ${bFootY}`}
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g transform={`translate(${bFootX}, ${bFootY}) rotate(${bBootRot})`}>
          <path
            d="M -9 -6 L 5 -6 L 8 4 L 21 5 C 25 6, 25 14, 19 15 L -11 15 L -11 -2 Z"
            fill={PALETTE.boot}
            stroke={PALETTE.ink}
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path d="M -10 12 L 22 12" stroke={PALETTE.bootSole} strokeWidth="3.5" strokeLinecap="round" />
        </g>

        {/* Front Leg (thin stick + brown boot) */}
        <path
          d={`M 10 ${hipY} L ${fKneeX} ${fKneeY} L ${fFootX} ${fFootY}`}
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g transform={`translate(${fFootX}, ${fFootY}) rotate(${fBootRot})`}>
          <path
            d="M -9 -6 L 5 -6 L 8 4 L 22 5 C 26 6, 26 14, 20 15 L -11 15 L -11 -2 Z"
            fill={PALETTE.boot}
            stroke={PALETTE.ink}
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path d="M -10 12 L 23 12" stroke={PALETTE.bootSole} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 6 6 Q 13 6 17 8" stroke="#855538" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>

        {/* Mustard-Yellow Raincoat Body (A-line, NO cape, 2 dark buttons) */}
        <g>
          <path
            d="M -21 -44 L 21 -44 L 35 36 Q 0 44 -34 36 Z"
            fill={PALETTE.mustard}
            stroke={PALETTE.ink}
            strokeWidth="4.8"
            strokeLinejoin="round"
          />
          {/* Soft cel shading inside coat */}
          <g clipPath={`url(#${coatClipId})`}>
            <path d="M -38 -48 L -4 -48 L -14 48 L -40 48 Z" fill={PALETTE.mustardShadow} opacity="0.65" />
            {amberRim > 0.01 && (
              <path
                d="M 10 -48 L 40 -48 L 44 48 L 16 48 Z"
                fill={PALETTE.mustardHi}
                opacity={0.55 * amberRim}
              />
            )}
            {/* Subtle hem stitch & seam */}
            <path
              d="M 4 -42 L 6 39"
              stroke={PALETTE.ink}
              strokeWidth="2.4"
              opacity="0.45"
              strokeLinecap="round"
            />
            <path
              d="M -32 30 Q 0 38 33 30"
              fill="none"
              stroke={PALETTE.mustardShadow}
              strokeWidth="2.6"
              opacity="0.6"
            />
          </g>
          {/* Re-stroke outer outline crisp */}
          <path
            d="M -21 -44 L 21 -44 L 35 36 Q 0 44 -34 36 Z"
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth="4.8"
            strokeLinejoin="round"
          />
          {/* Exactly TWO dark buttons */}
          <circle cx="11" cy="-12" r="4.3" fill={PALETTE.ink} />
          <circle cx="12.5" cy="11" r="4.3" fill={PALETTE.ink} />
        </g>

        {/* Teal Knitted Scarf Wrap & Front Tail */}
        <g>
          {/* Fluttering front scarf tail */}
          <path
            d={`M -6 -40 C -34 ${-34 + w3 * 0.7}, -58 ${-24 + w1}, -78 ${-4 + w2 * 0.8}
                L -67 ${8 + w2 * 0.8} C -48 ${-8 + w1 * 0.9}, -26 ${-20 + w3 * 0.5}, 2 -28 Z`}
            fill={PALETTE.tealScarfHi}
            stroke={PALETTE.ink}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          {/* Knit stripes on scarf tail */}
          <path
            d={`M -48 ${-21 + w1 * 0.7} L -41 ${-11 + w1 * 0.7} M -62 ${-12 + w2 * 0.6} L -54 ${-2 + w2 * 0.6}`}
            stroke={PALETTE.tealCap}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Neck collar wrap */}
          <path
            d="M -25 -52 Q 0 -41 25 -52 L 27 -37 Q 0 -27 -27 -37 Z"
            fill={PALETTE.tealScarf}
            stroke={PALETTE.ink}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          <path
            d="M -13 -45 L -14 -35 M 0 -43 L 0 -33 M 13 -45 L 14 -35"
            stroke={PALETTE.tealCap}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Oversized White Round Head + Knit Cap + Face */}
        <g transform={`rotate(${headRot}, 0, -54)`}>
          {/* Base round head */}
          <circle cx="0" cy="-94" r="39" fill={PALETTE.headWhite} />

          {/* Pale blue-grey right-side cel shading (per character contract) */}
          <g clipPath={`url(#${headClipId})`}>
            <path
              d="M 10 -138 C 36 -128, 46 -98, 38 -64 C 28 -48, 8 -46, -2 -52
                 C 14 -62, 22 -84, 18 -110 C 16 -122, 12 -130, 10 -138 Z"
              fill={PALETTE.headShade}
            />
            {amberRim > 0.01 && (
              <path
                d="M 24 -116 C 42 -102, 42 -72, 20 -55 C 31 -74, 31 -98, 24 -116 Z"
                fill={PALETTE.amber}
                opacity={0.48 * amberRim}
              />
            )}
          </g>

          {/* Thick black head outline */}
          <circle
            cx="0"
            cy="-94"
            r="39"
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth="5"
          />

          {/* Face Expressions (solid black oval eyes / crescent when relieved) */}
          <g transform={`translate(${eyeShiftX}, ${eyeShiftY})`}>
            {expression === 'relieved' ? (
              <>
                {/* Crescent smiling eyes */}
                <path
                  d="M -15 -92 Q -9 -100 -3 -92"
                  fill="none"
                  stroke={PALETTE.ink}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 7 -92 Q 13 -100 19 -92"
                  fill="none"
                  stroke={PALETTE.ink}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                {/* Soft smile */}
                <path
                  d="M -5 -76 Q 3 -68 12 -76"
                  fill="none"
                  stroke={PALETTE.ink}
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                {/* Solid black oval eyes */}
                <ellipse cx="-9" cy="-93" rx="4.2" ry="6.2" fill={PALETTE.ink} />
                <ellipse cx="12" cy="-93" rx="4.2" ry="6.2" fill={PALETTE.ink} />

                {expression === 'worried' ? (
                  <>
                    {/* Raised worried brows */}
                    <path
                      d="M -16 -104 Q -9 -109 -3 -107"
                      fill="none"
                      stroke={PALETTE.ink}
                      strokeWidth="3.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 6 -107 Q 12 -109 19 -104"
                      fill="none"
                      stroke={PALETTE.ink}
                      strokeWidth="3.4"
                      strokeLinecap="round"
                    />
                    {/* Small 'o' mouth */}
                    <ellipse
                      cx="2"
                      cy="-75"
                      rx="4.2"
                      ry="5"
                      fill="none"
                      stroke={PALETTE.ink}
                      strokeWidth="3.5"
                    />
                  </>
                ) : (
                  <>
                    {/* Determined angled brows */}
                    <path
                      d="M -16 -106 L -3 -101"
                      fill="none"
                      stroke={PALETTE.ink}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 19 -106 L 6 -101"
                      fill="none"
                      stroke={PALETTE.ink}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                    />
                    {/* Firm flat mouth */}
                    <path
                      d="M -5 -75 L 10 -76"
                      fill="none"
                      stroke={PALETTE.ink}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </>
            )}
          </g>

          {/* Dark Teal Knit Cap (snug dome + ribbed cuff, NO brim, NO hair tuft) */}
          <path
            d="M -37 -104 C -36 -139, -15 -149, 2 -148 C 20 -147, 36 -134, 37 -104
               Q 0 -114 -37 -104 Z"
            fill={PALETTE.tealCap}
            stroke={PALETTE.ink}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          {/* Subtle cap shading */}
          <path
            d="M 6 -147 C 21 -144, 34 -132, 35 -107 Q 22 -111 12 -111 C 14 -128, 12 -140, 6 -147 Z"
            fill="#0B2A32"
            opacity="0.55"
          />
          {/* Ribbed cuff band */}
          <path
            d="M -40 -106 Q 0 -119 40 -106 L 38 -95 Q 0 -107 -38 -95 Z"
            fill={PALETTE.tealCapCuff}
            stroke={PALETTE.ink}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          {/* Knit rib texture lines */}
          <path
            d="M -26 -109 L -25 -99 M -12 -112 L -12 -102 M 2 -113 L 2 -103 M 16 -112 L 16 -102 M 28 -109 L 27 -99"
            stroke={PALETTE.ink}
            strokeWidth="2.1"
            opacity="0.48"
            strokeLinecap="round"
          />
        </g>

        {/* Front Arm (thin stick + white mitten + optional swinging lantern) */}
        <path
          d={`M 16 ${shY} Q ${fElbowX} ${fElbowY} ${fHandX} ${fHandY}`}
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth="6.5"
          strokeLinecap="round"
        />

        {/* Swinging Storm Lantern */}
        {holdingLantern && (
          <g transform={`translate(${fHandX}, ${fHandY}) rotate(${lanternSwing})`}>
            {/* Wire handle */}
            <path
              d="M -8 2 C -11 14, 11 14, 8 2"
              fill="none"
              stroke={PALETTE.ink}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Lantern cap */}
            <path
              d="M -13 18 L 13 18 L 8 11 L -8 11 Z"
              fill="#2B3242"
              stroke={PALETTE.ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Glowing glass chamber */}
            <rect
              x="-11"
              y="18"
              width="22"
              height="26"
              rx="4"
              fill={PALETTE.amber}
              stroke={PALETTE.ink}
              strokeWidth="3.2"
            />
            {/* Bright flame core */}
            <ellipse cx="0" cy="31" rx="5.5" ry="9" fill={PALETTE.amberHot} />
            <ellipse cx="0" cy="33" rx="3" ry="5" fill="#FFFFFF" opacity="0.9" />
            {/* Vertical lantern guard bars */}
            <line x1="-5" y1="18" x2="-5" y2="44" stroke={PALETTE.ink} strokeWidth="2.2" />
            <line x1="5" y1="18" x2="5" y2="44" stroke={PALETTE.ink} strokeWidth="2.2" />
            {/* Lantern base */}
            <path
              d="M -14 44 L 14 44 L 16 51 L -16 51 Z"
              fill="#2B3242"
              stroke={PALETTE.ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Front White Mitten Hand */}
        <g transform={`translate(${fHandX}, ${fHandY})`}>
          <ellipse
            cx="0"
            cy="0"
            rx="9.5"
            ry="8.5"
            fill={PALETTE.headWhite}
            stroke={PALETTE.ink}
            strokeWidth="3.6"
          />
          <circle
            cx="-6.5"
            cy="-3.5"
            r="3.8"
            fill={PALETTE.headWhite}
            stroke={PALETTE.ink}
            strokeWidth="3"
          />
        </g>
      </g>
    </g>
  );
};

// ============================================================================
// Deterministic Diagonal Storm Rain Component
// ============================================================================
const Rain = ({ frame, intensity = 1, count = 88, opacity = 0.65 }) => {
  if (intensity <= 0.01 || opacity <= 0.01) return null;
  const visibleCount = Math.round(count * clamp01(intensity));
  const drops = [];
  const wrapH = 1480;
  const wrapW = 920;

  for (let i = 0; i < visibleCount; i++) {
    const r1 = hash01(i * 17 + 3);
    const r2 = hash01(i * 31 + 11);
    const r3 = hash01(i * 47 + 23);
    const layer = i % 3; // 0 = far, 1 = mid, 2 = near
    const speed = layer === 2 ? 42 : layer === 1 ? 30 : 21;
    const dxPerFrame = -speed * 0.28;
    const dyPerFrame = speed;
    const len = (layer === 2 ? 54 : layer === 1 ? 38 : 24) * (0.75 + r3 * 0.5);
    const strokeW = layer === 2 ? 2.1 : layer === 1 ? 1.45 : 0.95;
    const dropAlpha = (layer === 2 ? 0.55 : layer === 1 ? 0.38 : 0.24) * opacity;

    const rawX = (r1 * wrapW + frame * dxPerFrame) % wrapW;
    const x = rawX < 0 ? rawX + wrapW - 100 : rawX - 100;
    const y = ((r2 * wrapH + frame * dyPerFrame) % wrapH) - 100;

    drops.push(
      <line
        key={i}
        x1={x}
        y1={y}
        x2={x - len * 0.28}
        y2={y + len}
        stroke={PALETTE.foam}
        strokeWidth={strokeW}
        strokeLinecap="round"
        opacity={dropAlpha}
      />
    );
  }

  return <g>{drops}</g>;
};

// ============================================================================
// Illustrated Churning Sea Waves Component
// ============================================================================
const Waves = ({ frame, calm = 0, dawnAmount = 0, beamReflection = 0, lightning = 0 }) => {
  const t = frame / 30;
  const ampScale = lerp(1.0, 0.45, calm);
  const speedScale = lerp(1.0, 0.58, calm);

  const buildWavePath = (baseY, amp, freq, phase, step = 28) => {
    let d = `M -40 1320 L -40 ${baseY}`;
    for (let x = -40; x <= 780; x += step) {
      const y =
        baseY +
        Math.sin(x * freq + phase) * amp +
        Math.cos(x * freq * 1.9 - phase * 0.7) * (amp * 0.42);
      d += ` L ${x} ${y.toFixed(1)}`;
    }
    d += ' L 780 1320 Z';
    return d;
  };

  const buildCrestPath = (baseY, amp, freq, phase, step = 28) => {
    let d = '';
    for (let x = -40; x <= 780; x += step) {
      const y =
        baseY +
        Math.sin(x * freq + phase) * amp +
        Math.cos(x * freq * 1.9 - phase * 0.7) * (amp * 0.42);
      d += x === -40 ? `M ${x} ${y.toFixed(1)}` : ` L ${x} ${y.toFixed(1)}`;
    }
    return d;
  };

  const rows = [
    {
      y: 678,
      amp: 7 * ampScale,
      freq: 0.017,
      phase: t * 2.0 * speedScale,
      fill: mixHex('#0E3B46', '#195462', dawnAmount),
      foamOp: 0.35,
    },
    {
      y: 726,
      amp: 11 * ampScale,
      freq: 0.015,
      phase: -t * 2.3 * speedScale + 1.4,
      fill: mixHex('#14505C', '#1D6572', dawnAmount),
      foamOp: 0.55,
    },
    {
      y: 786,
      amp: 15 * ampScale,
      freq: 0.013,
      phase: t * 2.7 * speedScale + 2.8,
      fill: mixHex('#0F434E', '#175966', dawnAmount),
      foamOp: 0.72,
    },
    {
      y: 862,
      amp: 20 * ampScale,
      freq: 0.0115,
      phase: -t * 3.0 * speedScale + 0.6,
      fill: '#0C3540',
      foamOp: 0.82,
    },
    {
      y: 952,
      amp: 24 * ampScale,
      freq: 0.01,
      phase: t * 3.3 * speedScale + 4.1,
      fill: '#092832',
      foamOp: 0.88,
    },
  ];

  return (
    <g>
      {/* Horizon water base */}
      <rect
        x="-40"
        y="654"
        width="800"
        height="660"
        fill={mixHex('#0C313B', '#174854', dawnAmount)}
      />

      {/* Dawn & Lighthouse amber water shimmer near horizon */}
      {(dawnAmount > 0.02 || beamReflection > 0.02) && (
        <g opacity={Math.max(dawnAmount * 0.55, beamReflection * 0.45)}>
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
            const ry = 668 + idx * 24;
            const rw = 160 + (idx % 3) * 55 + Math.sin(t * 2.4 + idx) * 20;
            const rx = 180 + Math.sin(t * 1.5 + idx * 1.3) * 35;
            return (
              <ellipse
                key={idx}
                cx={rx}
                cy={ry}
                rx={rw * 0.5}
                ry={3.2 + idx * 0.45}
                fill={dawnAmount > 0.3 ? PALETTE.dawnOrange : PALETTE.amber}
                opacity={0.42 - idx * 0.045}
              />
            );
          })}
        </g>
      )}

      {/* Layered illustrated wave bands with dark ink outlines & foam crests */}
      {rows.map((row, idx) => {
        const waveD = buildWavePath(row.y, row.amp, row.freq, row.phase);
        const crestD = buildCrestPath(row.y, row.amp, row.freq, row.phase);
        const underCrestD = buildCrestPath(row.y + 8, row.amp * 0.85, row.freq, row.phase + 0.25);

        return (
          <g key={idx}>
            <path d={waveD} fill={row.fill} />
            {/* Cel highlight band under crest */}
            <path
              d={underCrestD}
              fill="none"
              stroke={PALETTE.seaLight}
              strokeWidth={4 + idx * 0.7}
              opacity={0.32 + lightning * 0.35}
            />
            {/* Organic foam crest */}
            <path
              d={crestD}
              fill="none"
              stroke={PALETTE.foam}
              strokeWidth={2.5 + idx * 0.85}
              strokeLinecap="round"
              strokeDasharray={idx < 2 ? '36 22 14 18' : '64 20 26 16'}
              opacity={row.foamOp}
            />
            {/* Hand-drawn charcoal ink contour */}
            <path
              d={crestD}
              fill="none"
              stroke={PALETTE.ink}
              strokeWidth={2.2 + idx * 0.45}
              opacity="0.72"
            />
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// Distant Small Ship Component
// ============================================================================
const Ship = ({ x, y, pitchDeg, scale = 1, wakeStrength = 0, frame }) => {
  const t = frame / 30;
  const lanternPulse = 0.82 + Math.sin(t * 7.2) * 0.18;

  return (
    <g transform={`translate(${x}, ${y}) rotate(${pitchDeg}) scale(${scale})`}>
      {/* Wake foam trail when turning toward harbor */}
      {wakeStrength > 0.02 && (
        <g opacity={wakeStrength * 0.75}>
          <path
            d={`M -34 10 Q -65 ${13 + Math.sin(t * 5) * 2.5}, -98 11`}
            fill="none"
            stroke={PALETTE.foam}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="16 8 10 8"
          />
          <path
            d={`M -30 14 Q -58 ${19 + Math.cos(t * 4.5) * 2}, -84 17`}
            fill="none"
            stroke={PALETTE.foamSoft}
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      )}

      {/* Mast & rigging */}
      <line x1="-2" y1="-2" x2="-2" y2="-38" stroke={PALETTE.ink} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="-2" y1="-34" x2="-22" y2="-6" stroke={PALETTE.ink} strokeWidth="1.2" opacity="0.7" />
      <line x1="-2" y1="-34" x2="26" y2="-6" stroke={PALETTE.ink} strokeWidth="1.2" opacity="0.7" />

      {/* Cabin wheelhouse */}
      <path
        d="M -18 -3 L -16 -17 L 8 -17 L 12 -3 Z"
        fill="#1E2C42"
        stroke={PALETTE.ink}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Tiny warm cabin windows */}
      <rect x="-11" y="-13" width="6" height="5" rx="1" fill={PALETTE.amber} opacity={lanternPulse} />
      <rect x="-1" y="-13" width="6" height="5" rx="1" fill={PALETTE.amber} opacity={lanternPulse} />

      {/* Hull */}
      <path
        d="M -32 -4 L 34 -4 L 25 11 L -26 11 Z"
        fill="#192334"
        stroke={PALETTE.ink}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M -29 2 L 30 2" stroke="#7A2A2A" strokeWidth="2.2" opacity="0.85" />

      {/* Tiny masthead lantern glow */}
      <circle cx="-2" cy="-39" r="9" fill={PALETTE.amber} opacity={0.28 * lanternPulse} />
      <circle cx="-2" cy="-39" r="2.8" fill={PALETTE.amberHot} opacity={lanternPulse} />
    </g>
  );
};

// ============================================================================
// ENV-01: Stormy Cliff Lighthouse Scene (Shared by Shot 1 & Shot 3)
// ============================================================================
const LighthouseScene = ({ mode = 'storm' }) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = localFrame / fps;

  const isDawn = mode === 'dawn';

  // Camera transforms
  let camScale = 1.0;
  let camX = 0;
  let camY = 0;

  if (!isDawn) {
    // Shot 1 (0.0 - 3.0s): Slow aerial push-in 1.0 -> 1.12
    const p = interpolate(localFrame, [0, 89], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.sin),
    });
    camScale = lerp(1.0, 1.12, p);
    camX = lerp(6, -18, p);
    camY = lerp(12, -24, p);
  } else {
    // Shot 3 (6.5 - 10.0s): Slow dolly-out 1.15 -> 1.0, locking completely at t = 9.0s (localFrame = 75)
    const p = interpolate(localFrame, [0, 75], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    camScale = lerp(1.15, 1.0, p);
    camX = lerp(-24, 0, p);
    camY = lerp(38, 0, p);
  }

  // Lightning in Shot 1: exact 2-frame distant flash at ~1.2s (frames 36, 37)
  const lightningStrength = !isDawn
    ? localFrame === 36
      ? 1.0
      : localFrame === 37
      ? 0.55
      : 0
    : 0;

  // Lighthouse lamp intensity & beam angle
  // Note: in SVG, +180deg is left horizontal, +150deg sweeps down-left across the sea toward the ship
  let lampIntensity = 0;
  let beamAngleDeg = 162;

  if (!isDawn) {
    // Shot 1: Lamp flickers 2x then dies completely at 2.2s (frame 66)
    lampIntensity = interpolate(
      localFrame,
      [0, 42, 46, 49, 53, 56, 59, 62, 65, 66, 89],
      [0.95, 0.9, 0.14, 0.82, 0.78, 0.08, 0.65, 0.12, 0.28, 0.0, 0.0],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    beamAngleDeg = 164 + Math.sin(lt * 1.15) * 14;
  } else {
    // Shot 3: Ignites brightly at ~6.8s (localFrame = 9), majestic steady sweep over the sea
    lampIntensity = interpolate(
      localFrame,
      [0, 6, 9, 13, 19, 104],
      [0.06, 0.16, 0.95, 1.18, 1.0, 1.0],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    // Sweeps across sky & ocean toward the ship without ever pointing down at captions
    const sweep = interpolate(localFrame, [9, 104], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    beamAngleDeg = 166 - Math.sin(sweep * Math.PI * 1.15 + 0.15) * 17;
  }

  // Dawn glow progression in Shot 3
  const dawnAmount = isDawn
    ? interpolate(localFrame, [0, 82], [0.06, 0.92], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.quad),
      })
    : 0;

  // Rain intensity
  const rainIntensity = isDawn
    ? interpolate(localFrame, [0, 80], [0.58, 0.12], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1.0;

  const rainOpacity = isDawn
    ? interpolate(localFrame, [0, 85], [0.52, 0.14], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0.72;

  // Ship motion
  const shipX = isDawn
    ? interpolate(localFrame, [10, 104], [126, 252], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.sin),
      })
    : 148 + Math.sin(lt * 0.9) * 10;

  const shipBob = isDawn
    ? Math.sin(lt * 2.1) * lerp(4.5, 2.0, dawnAmount)
    : Math.sin(lt * 2.9) * 6.5;

  const shipPitch = isDawn
    ? Math.sin(lt * 2.1 + 0.5) * lerp(6.5, 2.2, dawnAmount)
    : Math.sin(lt * 2.9 + 0.4) * 9.5 + Math.cos(lt * 4.5) * 2.4;

  const shipY = (isDawn ? 692 : 696) + shipBob;

  // Bara wave on lighthouse balcony in Shot 3: waves once around 7.4s–8.6s (localFrame 27..63), then calm
  const baraWavePhase = isDawn
    ? interpolate(localFrame, [27, 63], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  const baraPose = isDawn && localFrame >= 27 && localFrame <= 65 ? 'wave' : 'idle';

  // Lighthouse anchor coordinates
  const lhX = 486;
  const lampY = 398;

  // Cloud drift
  const cloudDrift = isDawn ? lt * 10 : lt * 20;

  // Foreground sea spray cycles
  const spray1 = (Math.sin(lt * 2.6) + 1) * 0.5;
  const spray2 = (Math.sin(lt * 3.1 + 2.1) + 1) * 0.5;

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.indigoDeep, overflow: 'hidden' }}>
      <svg
        width="720"
        height="1280"
        viewBox="0 0 720 1280"
        style={{
          transform: `translate(${camX}px, ${camY}px) scale(${camScale})`,
          transformOrigin: '430px 540px',
        }}
      >
        <defs>
          {/* Sky gradient */}
          <linearGradient id="lh-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mixHex('#0A1224', '#13203C', dawnAmount)} />
            <stop offset="48%" stopColor={mixHex('#16233F', '#23365A', dawnAmount)} />
            <stop offset="82%" stopColor={mixHex('#1D3252', '#52496A', dawnAmount)} />
            <stop offset="100%" stopColor={mixHex('#223D59', '#9E5E6B', dawnAmount)} />
          </linearGradient>

          {/* Thin orange-pink dawn glow gradient at horizon */}
          <radialGradient id="lh-dawn" cx="35%" cy="100%" r="72%">
            <stop offset="0%" stopColor={PALETTE.amber} stopOpacity={0.68 * dawnAmount} />
            <stop offset="32%" stopColor={PALETTE.dawnOrange} stopOpacity={0.56 * dawnAmount} />
            <stop offset="62%" stopColor={PALETTE.dawnPink} stopOpacity={0.34 * dawnAmount} />
            <stop offset="100%" stopColor={PALETTE.indigoNight} stopOpacity="0" />
          </radialGradient>

          {/* Lighthouse rotating amber beam gradient */}
          <linearGradient id="lh-beam" x1="0" y1="0.5" x2="1" y2="0.5">
            <stop offset="0%" stopColor={PALETTE.amberHot} stopOpacity="0.92" />
            <stop offset="22%" stopColor={PALETTE.amber} stopOpacity="0.58" />
            <stop offset="65%" stopColor={PALETTE.amber} stopOpacity="0.18" />
            <stop offset="100%" stopColor={PALETTE.amber} stopOpacity="0" />
          </linearGradient>

          {/* Lamp halo glow */}
          <radialGradient id="lh-lamp-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={PALETTE.amberHot} stopOpacity="0.95" />
            <stop offset="35%" stopColor={PALETTE.amber} stopOpacity="0.45" />
            <stop offset="100%" stopColor={PALETTE.amber} stopOpacity="0" />
          </radialGradient>

          {/* Keeper hut window glow */}
          <radialGradient id="lh-hut-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={PALETTE.amber} stopOpacity="0.72" />
            <stop offset="55%" stopColor={PALETTE.amberDeep} stopOpacity="0.22" />
            <stop offset="100%" stopColor={PALETTE.amberDeep} stopOpacity="0" />
          </radialGradient>

          {/* Haze gradient between sea & cliff */}
          <linearGradient id="lh-haze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PALETTE.foam} stopOpacity="0" />
            <stop offset="50%" stopColor={PALETTE.foam} stopOpacity="0.16" />
            <stop offset="100%" stopColor={PALETTE.indigoNight} stopOpacity="0" />
          </linearGradient>

          {/* Subtle hand-drawn brush/hatch texture pattern */}
          <pattern id="lh-hatch" width="16" height="16" patternUnits="userSpaceOnUse">
            <path
              d="M 0 16 L 16 0 M -4 4 L 4 -4 M 12 20 L 20 12"
              stroke={PALETTE.ink}
              strokeWidth="0.9"
              opacity="0.14"
            />
          </pattern>

          {/* Lighthouse tower stripe clip */}
          <clipPath id="lh-tower-clip">
            <path d="M 454 456 L 518 456 L 538 742 L 434 742 Z" />
          </clipPath>
        </defs>

        {/* 1. Sky Background */}
        <rect x="-60" y="-60" width="840" height="760" fill="url(#lh-sky)" />

        {/* Subtle Dawn Glow on Horizon (Shot 3) */}
        {dawnAmount > 0.01 && (
          <rect x="-60" y="340" width="840" height="340" fill="url(#lh-dawn)" />
        )}

        {/* Distant Lightning Bolt & Sky Flash (Shot 1, 2 frames only) */}
        {lightningStrength > 0 && (
          <g>
            <rect
              x="-60"
              y="-60"
              width="840"
              height="740"
              fill="#DCEEFF"
              opacity={0.34 * lightningStrength}
            />
            <path
              d="M 186 48 L 168 134 L 194 148 L 154 252 L 176 266 L 138 386"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={lightningStrength}
            />
            <path
              d="M 168 134 L 134 186 L 142 222 M 154 252 L 192 310"
              fill="none"
              stroke="#E6F4FF"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={lightningStrength * 0.85}
            />
          </g>
        )}

        {/* 2. Layered Illustrated Storm Clouds */}
        <g opacity={lerp(0.95, 0.72, dawnAmount)}>
          {/* Back cloud deck */}
          <path
            d={`M ${-80 - (cloudDrift % 140)} 210
                Q ${40 - (cloudDrift % 140)} 155, ${160 - (cloudDrift % 140)} 188
                Q ${290 - (cloudDrift % 140)} 135, ${430 - (cloudDrift % 140)} 178
                Q ${580 - (cloudDrift % 140)} 140, ${720 - (cloudDrift % 140)} 185
                Q ${830 - (cloudDrift % 140)} 160, ${920 - (cloudDrift % 140)} 210
                L 920 340 L -80 340 Z`}
            fill={mixHex('#1A2A4A', '#2B3E61', dawnAmount)}
            stroke={PALETTE.ink}
            strokeWidth="3.5"
          />
          {/* Lower brooding storm cloud puffs with cel undersides */}
          <g transform={`translate(${-(cloudDrift * 0.65) % 90}, 0)`}>
            <path
              d="M -60 315 C 10 245, 115 240, 175 282 C 235 235, 345 245, 395 294
                 C 455 250, 565 258, 625 298 C 685 262, 775 268, 840 312
                 L 840 370 L -60 370 Z"
              fill={mixHex('#121E37', '#21314F', dawnAmount)}
              stroke={PALETTE.ink}
              strokeWidth="4"
            />
            {/* Dawn warm cloud rim highlight in Shot 3 */}
            {dawnAmount > 0.08 && (
              <path
                d="M 10 335 Q 160 315 310 340 Q 480 320 690 346"
                fill="none"
                stroke={PALETTE.dawnOrange}
                strokeWidth="4"
                opacity={0.32 * dawnAmount}
              />
            )}
          </g>
        </g>

        {/* Distant dark headland silhouette */}
        <path
          d="M -40 662 Q 70 618 175 636 Q 250 612 340 650 L 340 672 L -40 672 Z"
          fill="#101B32"
          stroke={PALETTE.ink}
          strokeWidth="3"
        />

        {/* 3. Churning Teal Sea & Distant Ship */}
        <Waves
          frame={localFrame + (isDawn ? 195 : 0)}
          calm={dawnAmount}
          dawnAmount={dawnAmount}
          beamReflection={lampIntensity}
          lightning={lightningStrength}
        />

        <Ship
          x={shipX}
          y={shipY}
          pitchDeg={shipPitch}
          scale={isDawn ? 0.96 : 0.92}
          wakeStrength={isDawn ? clamp01((localFrame - 10) / 30) : 0}
          frame={localFrame + (isDawn ? 195 : 0)}
        />

        {/* Atmospheric sea-mist haze layer */}
        <rect x="-40" y="590" width="800" height="190" fill="url(#lh-haze)" />

        {/* 4. Volumetric Sweeping Lighthouse Light Beam (behind foreground rocks, above captions) */}
        {lampIntensity > 0.01 && (
          <g transform={`translate(${lhX}, ${lampY})`}>
            {/* Primary wide sweeping cone */}
            <g transform={`rotate(${beamAngleDeg})`} opacity={Math.min(1, lampIntensity)}>
              <polygon
                points="0,-14 680,-125 680,105 0,14"
                fill="url(#lh-beam)"
              />
              <polygon
                points="0,-7 620,-58 620,44 0,7"
                fill="url(#lh-beam)"
                opacity="0.7"
              />
            </g>
            {/* Secondary counter-beam (back lobe of Fresnel lens) */}
            <g transform={`rotate(${beamAngleDeg + 180})`} opacity={Math.min(1, lampIntensity) * 0.6}>
              <polygon points="0,-12 340,-75 340,65 0,12" fill="url(#lh-beam)" />
            </g>
            {/* Warm atmospheric bloom around lantern room */}
            <circle
              cx="0"
              cy="0"
              r={120 * (0.85 + 0.15 * lampIntensity)}
              fill="url(#lh-lamp-halo)"
              opacity={0.78 * Math.min(1.15, lampIntensity)}
            />
          </g>
        )}

        {/* 5. Midground Cliff, Keeper's Cottage & Striped Lighthouse */}
        <g>
          {/* Rocky Cliff Mass */}
          <path
            d="M 272 1080 L 302 885 L 336 780 L 372 742 L 424 722 L 568 720
               L 652 738 L 760 765 L 760 1120 Z"
            fill="#19243B"
            stroke={PALETTE.ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Cliff cel-shaded sunlit/wet stone planes */}
          <path
            d="M 336 780 L 372 742 L 428 730 L 448 815 L 405 910 L 348 935 L 302 885 Z"
            fill="#243554"
            stroke={PALETTE.ink}
            strokeWidth="3.2"
          />
          <path
            d="M 448 815 L 552 792 L 620 865 L 598 980 L 425 995 Z"
            fill="#131C30"
          />
          {/* Hand-drawn rock hatch texture on cliff */}
          <path
            d="M 302 885 L 372 742 L 652 738 L 740 1020 L 285 1040 Z"
            fill="url(#lh-hatch)"
          />
          {/* Craggy ink line details on cliff */}
          <path
            d="M 358 806 L 418 796 M 332 855 L 395 845 M 462 848 L 534 832 M 568 892 L 642 878"
            stroke={PALETTE.ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Small Keeper's Cottage with ONE Warm Glowing Window */}
          <g transform="translate(362, 686)">
            {/* Soft warm spill onto surrounding rocks */}
            <circle cx="38" cy="34" r="56" fill="url(#lh-hut-glow)" />
            {/* Chimney */}
            <rect
              x="12"
              y="-14"
              width="12"
              height="26"
              fill="#1E2B44"
              stroke={PALETTE.ink}
              strokeWidth="3.2"
            />
            {/* Cottage stone walls */}
            <path
              d="M 4 16 L 74 16 L 76 62 L 2 62 Z"
              fill="#2B3952"
              stroke={PALETTE.ink}
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            {/* Right shadow side of cottage */}
            <path d="M 52 16 L 74 16 L 76 62 L 54 62 Z" fill="#182236" />
            {/* Pitched dark roof */}
            <path
              d="M -6 20 L 39 -8 L 84 20 Z"
              fill="#182133"
              stroke={PALETTE.ink}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* ONE warm glowing window */}
            <rect
              x="28"
              y="28"
              width="18"
              height="20"
              rx="2"
              fill={PALETTE.amber}
              stroke={PALETTE.ink}
              strokeWidth="3"
            />
            {/* Window mullions */}
            <line x1="37" y1="28" x2="37" y2="48" stroke={PALETTE.ink} strokeWidth="2.2" />
            <line x1="28" y1="38" x2="46" y2="38" stroke={PALETTE.ink} strokeWidth="2.2" />
            {/* Cottage door */}
            <rect
              x="56"
              y="34"
              width="12"
              height="27"
              rx="2"
              fill="#121927"
              stroke={PALETTE.ink}
              strokeWidth="2.6"
            />
          </g>

          {/* Tall Striped Lighthouse Tower */}
          <g>
            {/* Stone plinth base */}
            <path
              d="M 426 728 L 546 728 L 552 752 L 420 752 Z"
              fill="#26344D"
              stroke={PALETTE.ink}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />

            {/* Main tapered tower with alternating off-white & deep red bands */}
            <g clipPath="url(#lh-tower-clip)">
              <rect x="424" y="454" width="124" height="292" fill={PALETTE.offWhite} />
              {/* Deep red bands */}
              <rect x="424" y="504" width="124" height="58" fill={PALETTE.redBand} />
              <rect x="424" y="618" width="124" height="62" fill={PALETTE.redBand} />

              {/* Cylindrical painted cel shadow on right side of tower */}
              <path
                d="M 494 454 L 548 454 L 548 748 L 502 748 Z"
                fill="#111C33"
                opacity="0.46"
              />
              {/* Subtle mid-shadow transition */}
              <path
                d="M 480 454 L 496 454 L 504 748 L 486 748 Z"
                fill="#182744"
                opacity="0.2"
              />
              {/* Subtle warm dawn/lamp highlight on left edge */}
              <path
                d="M 432 454 L 460 454 L 448 748 L 428 748 Z"
                fill={PALETTE.amberHot}
                opacity={0.08 + dawnAmount * 0.14 + lightningStrength * 0.25}
              />
              {/* Organic ink band dividers */}
              <line x1="424" y1="504" x2="548" y2="504" stroke={PALETTE.ink} strokeWidth="3.2" />
              <line x1="424" y1="562" x2="548" y2="562" stroke={PALETTE.ink} strokeWidth="3.2" />
              <line x1="424" y1="618" x2="548" y2="618" stroke={PALETTE.ink} strokeWidth="3.2" />
              <line x1="424" y1="680" x2="548" y2="680" stroke={PALETTE.ink} strokeWidth="3.2" />
              {/* Subtle hatch texture */}
              <rect x="424" y="454" width="124" height="292" fill="url(#lh-hatch)" />
            </g>

            {/* Tower crisp outer charcoal outline */}
            <path
              d="M 454 456 L 518 456 L 538 742 L 434 742 Z"
              fill="none"
              stroke={PALETTE.ink}
              strokeWidth="5"
              strokeLinejoin="round"
            />

            {/* Small dark vertical tower windows */}
            {[524, 584, 646].map((wy, i) => (
              <rect
                key={i}
                x="478"
                y={wy}
                width="12"
                height="18"
                rx="4"
                fill="#111A2C"
                stroke={PALETTE.ink}
                strokeWidth="3"
              />
            ))}

            {/* Gallery Corbel / Balcony Deck */}
            <path
              d="M 440 456 L 532 456 L 546 440 L 426 440 Z"
              fill="#2B374E"
              stroke={PALETTE.ink}
              strokeWidth="4.2"
              strokeLinejoin="round"
            />

            {/* Lantern Room Base Drum */}
            <rect
              x="456"
              y="418"
              width="60"
              height="22"
              fill={PALETTE.redBandShade}
              stroke={PALETTE.ink}
              strokeWidth="4"
            />

            {/* Glass Lantern Room */}
            <rect
              x="458"
              y="376"
              width="56"
              height="42"
              fill={lampIntensity > 0.02 ? PALETTE.amber : '#18243B'}
              stroke={PALETTE.ink}
              strokeWidth="4"
            />
            {/* Bright Fresnel lamp core when lit */}
            {lampIntensity > 0.02 && (
              <g opacity={Math.min(1, lampIntensity)}>
                <ellipse cx="486" cy="397" rx="18" ry="15" fill={PALETTE.amberHot} />
                <ellipse cx="486" cy="397" rx="9" ry="9" fill="#FFFFFF" />
              </g>
            )}
            {/* Glass mullions */}
            <line x1="476" y1="376" x2="476" y2="418" stroke={PALETTE.ink} strokeWidth="2.8" />
            <line x1="496" y1="376" x2="496" y2="418" stroke={PALETTE.ink} strokeWidth="2.8" />
            <line x1="458" y1="397" x2="514" y2="397" stroke={PALETTE.ink} strokeWidth="2.2" />

            {/* Conical Lighthouse Roof & Finial */}
            <path
              d="M 450 378 L 486 336 L 522 378 Z"
              fill={PALETTE.redBand}
              stroke={PALETTE.ink}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path d="M 486 336 L 522 378 L 494 378 Z" fill={PALETTE.redBandShade} opacity="0.6" />
            <circle cx="486" cy="332" r="5.5" fill={PALETTE.ink} />
            <line x1="486" y1="327" x2="486" y2="310" stroke={PALETTE.ink} strokeWidth="3.2" strokeLinecap="round" />

            {/* C01 Bara visible on the lighthouse balcony in Shot 3 (waving once then still) */}
            {isDawn && (
              <Bara
                x={440}
                y={404}
                scale={0.3}
                facing={-1}
                expression="relieved"
                pose={baraPose}
                wavePhase={baraWavePhase}
                windPhase={lt * 5.2}
                amberRim={0.85}
                idPrefix="lh-bara"
              />
            )}

            {/* Iron Balcony Railing (drawn in front of Bara's legs) */}
            <g stroke={PALETTE.ink} strokeWidth="3.2" strokeLinecap="round">
              <line x1="425" y1="421" x2="547" y2="421" />
              {[428, 443, 458, 473, 488, 503, 518, 533, 544].map((rx) => (
                <line key={rx} x1={rx} y1="421" x2={rx} y2="440" />
              ))}
            </g>
          </g>
        </g>

        {/* 6. Crashing White Foam Spray on Mid/Foreground Rocks */}
        <g opacity={lerp(0.88, 0.55, dawnAmount)}>
          {/* Left-center rock splash */}
          <g transform={`translate(275, ${915 - spray1 * 28}) scale(${0.85 + spray1 * 0.25})`}>
            <path
              d="M -38 22 C -30 -18, -8 -36, 12 -18 C 28 -44, 56 -24, 54 10 C 72 4, 78 28, 56 38 L -34 38 Z"
              fill={PALETTE.foam}
              stroke={PALETTE.ink}
              strokeWidth="3"
              opacity={0.78}
            />
          </g>
          {/* Right rock splash */}
          <g transform={`translate(620, ${958 - spray2 * 22}) scale(${0.8 + spray2 * 0.22})`}>
            <path
              d="M -45 20 C -34 -22, -4 -30, 16 -12 C 36 -34, 62 -16, 62 24 Z"
              fill={PALETTE.foam}
              stroke={PALETTE.ink}
              strokeWidth="3"
              opacity={0.72}
            />
          </g>
        </g>

        {/* 7. Foreground Dark Wet Rocks (framing bottom corners, dark backdrop for captions) */}
        <g>
          {/* Bottom-left jagged wet rock */}
          <path
            d="M -60 935 L 28 960 L 106 1018 L 195 1045 L 280 1120 L 340 1320 L -60 1320 Z"
            fill="#0D1422"
            stroke={PALETTE.ink}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path
            d="M -30 950 L 28 960 L 98 1020 L 42 1065 L -40 1040 Z"
            fill="#1B2940"
            opacity="0.65"
          />
          {/* Bottom-right jagged wet rock */}
          <path
            d="M 780 945 L 675 975 L 598 1030 L 495 1072 L 420 1165 L 365 1320 L 780 1320 Z"
            fill="#0B111E"
            stroke={PALETTE.ink}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path
            d="M 675 975 L 598 1030 L 652 1062 L 750 1020 Z"
            fill="#18263D"
            opacity="0.62"
          />
          {/* Low dark rock sill bridging bottom edge for clean caption contrast */}
          <path
            d="M -60 1125 Q 190 1078 360 1112 Q 550 1076 780 1120 L 780 1330 L -60 1330 Z"
            fill="#090F1B"
            stroke={PALETTE.ink}
            strokeWidth="4.5"
          />
          {/* Wet highlight rim strokes on rocks */}
          <path
            d="M 28 964 L 104 1020 M 672 978 L 602 1031"
            stroke={PALETTE.foamSoft}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity={0.35 + lampIntensity * 0.2}
          />
        </g>

        {/* 8. Diagonal Storm Rain */}
        <Rain
          frame={localFrame + (isDawn ? 195 : 0)}
          intensity={rainIntensity}
          count={96}
          opacity={rainOpacity}
        />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// ENV-02: Interior Spiral Staircase Cutaway Scene (Shot 2: 3.0s - 6.5s)
// Curved stone tower walls, central column, spiral stone steps scrolling down
// to convey rapid climbing, periodic rain-streaked round windows, illuminated
// ONLY by Bara's swinging warm amber lantern.
// ============================================================================
const StairScene = () => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = localFrame / fps;

  // Energetic climbing cadence: ~2.75 steps per second along diagonal flight
  const stepsPerSec = 2.75;
  const stepProgress = lt * stepsPerSec;
  const stepFrac = stepProgress - Math.floor(stepProgress);
  const stepIndexBase = Math.floor(stepProgress);
  const walkPhase = stepProgress * Math.PI;

  // Diagonal ascending stone stair geometry (lower-left -> upper-right)
  const runX = 82;
  const riseY = 44;
  const depthX = 116;
  const depthY = 40;
  const anchorX = 332;
  const anchorY = 718;
  const stairSlope = -riseY / runX; // ~ -0.537 (ascending right-up)

  // Vertical wall/column scroll matched to climb rate
  const verticalScroll = stepProgress * riseY;

  // Occasional upward glances toward top of tower
  const glance1 = interpolate(lt, [0.75, 1.05, 1.38, 1.65], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const glance2 = interpolate(lt, [2.25, 2.55, 2.95, 3.25], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lookUp = Math.max(glance1, glance2);

  // Subtle organic tracking camera micro-sway
  const camSwayX = Math.sin(lt * 1.9) * 4.5;
  const camSwayY = Math.sin(walkPhase * 2) * 3.0;

  // Bara centered in frame, physically stepping on the diagonal stone treads
  const baraScale = 1.32;
  const baraX = 342;
  const baraY = 582;

  // Exact local -> world helper mirroring Bara's body lean & bob for lantern + boot shadows
  const localBodyBob = -Math.abs(Math.sin(walkPhase)) * 8;
  const bodyLeanDeg = 9 + Math.sin(walkPhase * 2) * 2.2;
  const leanRad = (bodyLeanDeg * Math.PI) / 180;
  const cosL = Math.cos(leanRad);
  const sinL = Math.sin(leanRad);
  const toWorld = (lx, ly) => {
    const dy = ly - 20;
    const rx = lx * cosL - dy * sinL;
    const ry = lx * sinL + dy * cosL + 20;
    return {
      x: baraX + rx * baraScale,
      y: baraY + (localBodyBob + ry) * baraScale,
    };
  };

  // Swinging lantern angle & exact world center of lantern flame for lighting pool
  const lanternSwing = Math.sin(walkPhase - 0.7) * 14 + Math.cos(lt * 4.2) * 2.5;
  const totalLanternRad = ((lanternSwing + bodyLeanDeg) * Math.PI) / 180;
  const reachBobLocal = Math.sin(walkPhase) * 5;
  const handWorld = toWorld(64, -20 + reachBobLocal);
  const lightX = handWorld.x - Math.sin(totalLanternRad) * 38 * baraScale;
  const lightY = handWorld.y + Math.cos(totalLanternRad) * 38 * baraScale;
  const flicker = 0.94 + Math.sin(lt * 19.3) * 0.035 + Math.cos(lt * 11.7) * 0.025;

  // Boot world coordinates for grounded contact shadows on the stone treads
  const stride = Math.sin(walkPhase);
  const oppStride = Math.sin(walkPhase + Math.PI);
  const frontLift = Math.max(0, Math.cos(walkPhase));
  const backLift = Math.max(0, Math.cos(walkPhase + Math.PI));
  const bFootXLocal = -14 + oppStride * 26;
  const bFootYLocal = 96 - oppStride * 15 - backLift * 24;
  const fFootXLocal = 6 + stride * 28;
  const fFootYLocal = 96 - stride * 15 - frontLift * 24;
  const bBootWorld = toWorld(bFootXLocal + 5, bFootYLocal + 14);
  const fBootWorld = toWorld(fFootXLocal + 5, fFootYLocal + 14);

  // Curved back stone wall courses scrolling downward
  const wallScroll = verticalScroll * 0.92;
  const courseH = 68;
  const firstCourse = Math.floor(-wallScroll / courseH) - 2;
  const stoneCourses = [];
  for (let c = firstCourse; c < firstCourse + 24; c++) {
    const cy = c * courseH + wallScroll;
    if (cy < -90 || cy > 1360) continue;
    const isAlt = ((c % 2) + 2) % 2 === 1;
    stoneCourses.push({ c, cy, isAlt });
  }

  // Foggy/misty round porthole windows passing clearly on the exposed upper-left wall
  const portholeConfigs = [
    { id: 'win-1', x: 204, baseY: 255 },
    { id: 'win-2', x: 252, baseY: -205 },
  ];
  const portholes = portholeConfigs
    .map((cfg) => ({
      id: cfg.id,
      x: cfg.x,
      y: cfg.baseY + wallScroll,
    }))
    .filter((w) => w.y > -110 && w.y < 760);

  // Diagonal stone steps ascending from lower-left (x ~ 58) up-right to central column (x ~ 548)
  const diagSteps = [];
  for (let k = -6; k <= 5; k++) {
    const stepOff = k - stepFrac;
    const cx = anchorX + stepOff * runX;
    const cy = anchorY - stepOff * riseY;
    const sx = cx + depthX * 0.5;
    const sy = cy + depthY * 0.5;
    const distToLight = Math.hypot(cx - lightX, cy - lightY);
    const warmFactor = clamp01(1 - distToLight / 410);
    diagSteps.push({
      id: stepIndexBase + k,
      k,
      cx,
      cy,
      sx,
      sy,
      warmFactor,
    });
  }

  // Build continuous sawtooth stone stair underside mass path
  let soffitPath = '';
  if (diagSteps.length > 0) {
    const first = diagSteps[0];
    soffitPath = `M ${first.sx - runX} ${first.sy + riseY}`;
    for (let i = 0; i < diagSteps.length; i++) {
      const st = diagSteps[i];
      soffitPath += ` L ${st.sx} ${st.sy + riseY} L ${st.sx} ${st.sy} L ${st.sx + runX} ${st.sy}`;
    }
    const last = diagSteps[diagSteps.length - 1];
    soffitPath += ` L ${last.sx + runX} 1360 L -40 1360 Z`;
  }

  // Back-side spiral steps visible wrapping behind the right side of the central column
  const colStepH = 56;
  const firstBackStep = Math.floor(-verticalScroll / colStepH) - 2;
  const backSpiralSteps = [];
  for (let b = firstBackStep; b < firstBackStep + 26; b++) {
    const by = b * colStepH + verticalScroll;
    if (by < -80 || by > 1360) continue;
    backSpiralSteps.push({ b, by });
  }

  // Central spiral stone column mortar rings scrolling down
  const colRingH = 72;
  const firstColRing = Math.floor(-verticalScroll / colRingH) - 2;
  const colRings = [];
  for (let r = firstColRing; r < firstColRing + 22; r++) {
    const ry = r * colRingH + verticalScroll;
    if (ry < -80 || ry > 1360) continue;
    colRings.push({ r, ry });
  }

  // Handrail mounting brackets scrolling diagonally down-left along back wall
  const bracketSpacing = runX * 2;
  const bracketShift = (stepProgress * runX) % bracketSpacing;
  const railBrackets = [];
  for (let i = -2; i <= 5; i++) {
    const bx = 100 + i * bracketSpacing - bracketShift;
    const by = anchorY - 122 + (bx - anchorX) * stairSlope;
    if (bx >= 50 && bx <= 548) {
      railBrackets.push({ i, bx, by });
    }
  }

  // Subtle dust/wind motes drifting in the warm lantern pool
  const motes = [];
  for (let m = 0; m < 18; m++) {
    const rx = hash01(m * 19 + 5);
    const ry = hash01(m * 37 + 13);
    const mx = lightX + (rx - 0.5) * 320 + Math.sin(lt * 2.2 + m) * 18;
    const my = ((ry * 520 + verticalScroll * 0.5) % 520) + (lightY - 260);
    const d = Math.hypot(mx - lightX, my - lightY);
    const op = clamp01(1 - d / 240) * 0.52;
    if (op > 0.04) {
      motes.push(
        <circle
          key={m}
          cx={mx}
          cy={my}
          r={1.6 + hash01(m * 7) * 1.8}
          fill={PALETTE.amberHot}
          opacity={op}
        />
      );
    }
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#0A101E', overflow: 'hidden' }}>
      <svg
        width="720"
        height="1280"
        viewBox="0 0 720 1280"
        style={{
          transform: `translate(${camSwayX}px, ${camSwayY}px) scale(1.03)`,
          transformOrigin: '360px 640px',
        }}
      >
        <defs>
          {/* Warm amber lantern light pool */}
          <radialGradient
            id="st-lantern-pool"
            cx={lightX}
            cy={lightY}
            r={415 * flicker}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={PALETTE.amberHot} stopOpacity="0.60" />
            <stop offset="24%" stopColor={PALETTE.amber} stopOpacity="0.38" />
            <stop offset="56%" stopColor={PALETTE.amberDeep} stopOpacity="0.16" />
            <stop offset="100%" stopColor={PALETTE.indigoDeep} stopOpacity="0" />
          </radialGradient>

          {/* Darkness mask outside lantern pool (lighting primarily from Bara's lantern) */}
          <radialGradient
            id="st-dark-vignette"
            cx={lightX}
            cy={lightY}
            r={510 * flicker}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#070C17" stopOpacity="0" />
            <stop offset="44%" stopColor="#080F1E" stopOpacity="0.14" />
            <stop offset="76%" stopColor="#070D1A" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#050912" stopOpacity="0.90" />
          </radialGradient>

          {/* Curved inner stone cylinder shading */}
          <linearGradient id="st-inner-wall" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0F182B" />
            <stop offset="28%" stopColor="#1D2D4A" />
            <stop offset="72%" stopColor="#192742" />
            <stop offset="100%" stopColor="#0B1222" />
          </linearGradient>

          {/* Central spiral stone column cylindrical shading */}
          <linearGradient id="st-column-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#464E63" />
            <stop offset="26%" stopColor="#2B3954" />
            <stop offset="68%" stopColor="#162137" />
            <stop offset="100%" stopColor="#0B111F" />
          </linearGradient>

          {/* Foggy porthole condensation mist gradient */}
          <radialGradient id="st-window-mist" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#3B6284" stopOpacity="0.68" />
            <stop offset="55%" stopColor="#223F60" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#A9C5CC" stopOpacity="0.48" />
          </radialGradient>

          {/* Stair under-structure shadow gradient */}
          <linearGradient id="st-soffit-grad" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#162136" />
            <stop offset="35%" stopColor="#0D1424" />
            <stop offset="100%" stopColor="#070B14" />
          </linearGradient>

          {/* Clip main diagonal stair flight neatly between left cutaway wall & central column */}
          <clipPath id="st-flight-clip">
            <rect x="58" y="-40" width="490" height="1360" />
          </clipPath>

          {/* Subtle stone brush grain */}
          <pattern id="st-grain" width="18" height="18" patternUnits="userSpaceOnUse">
            <path
              d="M 0 18 L 18 0 M -4 6 L 6 -4"
              stroke={PALETTE.ink}
              strokeWidth="1"
              opacity="0.14"
            />
          </pattern>
        </defs>

        {/* 1. Curved Interior Stone Back Wall */}
        <rect x="52" y="-40" width="618" height="1360" fill="url(#st-inner-wall)" />

        {/* Scrolling curved stone brick courses */}
        <g stroke={PALETTE.ink} strokeWidth="2.6" fill="none" opacity="0.54">
          {stoneCourses.map(({ c, cy, isAlt }) => {
            const offset = isAlt ? 56 : 0;
            return (
              <g key={c}>
                <path d={`M 56 ${cy + 10} Q 340 ${cy - 14} 664 ${cy + 10}`} />
                {[108, 220, 336, 452, 562].map((vx, i) => {
                  const xPos = vx + offset - (vx + offset > 618 ? 550 : 0);
                  const shadeTone = hash01(c * 13 + i * 7) > 0.55;
                  return (
                    <g key={i}>
                      {shadeTone && (
                        <rect
                          x={xPos + 3}
                          y={cy + 3}
                          width="96"
                          height={courseH - 8}
                          fill="#121C31"
                          opacity="0.28"
                          stroke="none"
                        />
                      )}
                      <line x1={xPos} y1={cy} x2={xPos} y2={cy + courseH} />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* 2. Foggy/Misty Round Porthole Windows Passing on Exposed Upper-Left Wall */}
        {portholes.map((win) => (
          <g key={win.id} transform={`translate(${win.x}, ${win.y})`}>
            {/* Subtle cool stormy ambient halo around misty porthole */}
            <circle cx="0" cy="0" r="66" fill="#3B6284" opacity="0.16" />
            {/* Deep stone reveal recess */}
            <circle cx="0" cy="0" r="48" fill="#0E1729" stroke={PALETTE.ink} strokeWidth="4.5" />
            <circle cx="3" cy="3" r="41" fill="#182741" opacity="0.7" />
            {/* Stormy indigo-teal glass */}
            <circle cx="0" cy="0" r="36" fill="#18304F" stroke={PALETTE.ink} strokeWidth="3.5" />
            {/* Foggy condensation layer & misty rim */}
            <circle cx="0" cy="0" r="35" fill="url(#st-window-mist)" />
            <ellipse cx="-10" cy="-12" rx="19" ry="13" fill={PALETTE.foamSoft} opacity="0.26" />
            <ellipse cx="12" cy="14" rx="16" ry="10" fill={PALETTE.foam} opacity="0.20" />
            {/* Diagonal storm rain streaks & droplets on outside of glass */}
            <g stroke={PALETTE.foam} strokeWidth="2.1" strokeLinecap="round" opacity="0.72">
              <line x1="-13" y1="-22" x2="-21" y2="2" />
              <line x1="6" y1="-24" x2="-4" y2="7" />
              <line x1="20" y1="-11" x2="11" y2="15" />
              <line x1="-3" y1="6" x2="-10" y2="24" />
            </g>
            {/* Round iron cross mullions */}
            <line x1="-36" y1="0" x2="36" y2="0" stroke={PALETTE.ink} strokeWidth="3.4" />
            <line x1="0" y1="-36" x2="0" y2="36" stroke={PALETTE.ink} strokeWidth="3.4" />
            <circle cx="0" cy="0" r="36" fill="none" stroke={PALETTE.ink} strokeWidth="4.2" />
          </g>
        ))}

        {/* 3. Diagonal Wall Handrail Mounted on Back Stone Wall (Parallel to Ascending Stairs) */}
        <g>
          {railBrackets.map(({ i, bx, by }) => (
            <g key={i}>
              <circle cx={bx} cy={by + 10} r="5.5" fill="#232A38" stroke={PALETTE.ink} strokeWidth="2.8" />
              <line
                x1={bx}
                y1={by + 10}
                x2={bx}
                y2={by}
                stroke={PALETTE.ink}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          ))}
          <line
            x1="56"
            y1={anchorY - 122 + (56 - anchorX) * stairSlope}
            x2="550"
            y2={anchorY - 122 + (550 - anchorX) * stairSlope}
            stroke={PALETTE.ink}
            strokeWidth="10"
            strokeLinecap="round"
          />
          <line
            x1="56"
            y1={anchorY - 122 + (56 - anchorX) * stairSlope}
            x2="550"
            y2={anchorY - 122 + (550 - anchorX) * stairSlope}
            stroke="#51463E"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>

        {/* 4. Dark Stairwell Void & Back Spiral Steps Wrapping Behind Central Column (Right Side) */}
        <rect x="620" y="-40" width="52" height="1360" fill="#090E1B" />
        <g opacity="0.72">
          {backSpiralSteps.map(({ b, by }) => (
            <path
              key={`back-${b}`}
              d={`M 624 ${by - 18} L 672 ${by - 4} L 672 ${by + 20} L 624 ${by + 6} Z`}
              fill="#141F35"
              stroke={PALETTE.ink}
              strokeWidth="3.2"
            />
          ))}
        </g>

        {/* 5. Central Vertical Spiral Stone Column (Visible on Right Side) */}
        <g>
          <rect
            x="544"
            y="-40"
            width="90"
            height="1360"
            fill="url(#st-column-grad)"
            stroke={PALETTE.ink}
            strokeWidth="5"
          />
          {/* Warm amber lantern bounce along left edge of central column */}
          <ellipse
            cx="548"
            cy={lightY}
            rx="34"
            ry="245"
            fill={PALETTE.amber}
            opacity="0.28"
          />
          {/* Column curved stone drum mortar rings scrolling down */}
          {colRings.map(({ r, ry }) => (
            <path
              key={r}
              d={`M 544 ${ry} Q 589 ${ry + 11} 634 ${ry}`}
              fill="none"
              stroke={PALETTE.ink}
              strokeWidth="3"
              opacity="0.68"
            />
          ))}
          <rect x="544" y="-40" width="90" height="1360" fill="url(#st-grain)" />
          {/* Re-stroke column edges crisp */}
          <line x1="544" y1="-40" x2="544" y2="1320" stroke={PALETTE.ink} strokeWidth="5" />
          <line x1="634" y1="-40" x2="634" y2="1320" stroke={PALETTE.ink} strokeWidth="5" />
        </g>

        {/* 6. Ascending Diagonal Stone Steps (3/4 Perspective: Bright Lit Top Treads + Dark Vertical Risers) */}
        <g clipPath="url(#st-flight-clip)">
          {/* Solid dark stone stair soffit / underside mass beneath the sawtooth profile */}
          <path
            d={soffitPath}
            fill="url(#st-soffit-grad)"
            stroke={PALETTE.ink}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          {/* Subtle diagonal stone stringer highlight under sawtooth edge */}
          <line
            x1="56"
            y1={anchorY + 86 + (56 - anchorX) * stairSlope}
            x2="552"
            y2={anchorY + 86 + (552 - anchorX) * stairSlope}
            stroke="#1F2E49"
            strokeWidth="3.2"
            opacity="0.6"
          />
          <path d={soffitPath} fill="url(#st-grain)" opacity="0.8" />

          {/* Individual 3/4 stone steps drawn from highest (back) to lowest (front) */}
          {[...diagSteps].reverse().map(({ id, sx, sy, warmFactor }) => {
            // Bright warm-lit stone top tread vs deep shadowed vertical riser
            const treadFill = mixHex('#2D4061', '#9E7347', warmFactor * 0.88);
            const riserFill = mixHex('#10192B', '#272026', warmFactor * 0.45);
            const sideFill = mixHex('#141F35', '#34292B', warmFactor * 0.35);

            // Tread parallelogram corners (nosing at front-left -> meets next riser at right)
            const flX = sx;
            const flY = sy;
            const frX = sx + runX;
            const frY = sy;
            const brX = frX - depthX;
            const brY = frY - depthY;
            const blX = flX - depthX;
            const blY = flY - depthY;

            // Vertical riser of THIS step dropping down from front-left/back-left edge
            const risBotFrontY = flY + riseY;
            const risBotBackY = blY + riseY;

            return (
              <g key={id}>
                {/* Dark vertical riser face (facing left toward lower stairs) */}
                <path
                  d={`M ${blX} ${blY} L ${flX} ${flY} L ${flX} ${risBotFrontY} L ${blX} ${risBotBackY} Z`}
                  fill={riserFill}
                  stroke={PALETTE.ink}
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                {/* Subtle shadow band under overhanging stone nosing */}
                <path
                  d={`M ${blX + 2} ${blY + 5} L ${flX - 2} ${flY + 5}`}
                  stroke="#080D18"
                  strokeWidth="5"
                  opacity="0.72"
                />

                {/* Front cutaway stone slab thickness on near edge */}
                <path
                  d={`M ${flX} ${flY} L ${frX} ${frY} L ${frX} ${frY + 14} L ${flX} ${flY + 14} Z`}
                  fill={sideFill}
                  stroke={PALETTE.ink}
                  strokeWidth="3.6"
                  strokeLinejoin="round"
                />

                {/* Bright top tread surface catching warm lantern light */}
                <path
                  d={`M ${blX} ${blY} L ${brX} ${brY} L ${frX} ${frY} L ${flX} ${flY} Z`}
                  fill={treadFill}
                  stroke={PALETTE.ink}
                  strokeWidth="4"
                  strokeLinejoin="round"
                />

                {/* Subtle stone wear / masonry crack across tread */}
                <path
                  d={`M ${(blX + brX) * 0.52} ${(blY + brY) * 0.52} L ${(flX + frX) * 0.48} ${(flY + frY) * 0.48}`}
                  stroke={PALETTE.ink}
                  strokeWidth="2"
                  opacity="0.32"
                />

                {/* Warm amber highlight along lit tread nosing edge */}
                {warmFactor > 0.1 && (
                  <path
                    d={`M ${blX + 8} ${blY + 2} L ${flX - 6} ${flY - 1} L ${frX - 10} ${frY - 1}`}
                    fill="none"
                    stroke={warmFactor > 0.55 ? PALETTE.amberHot : PALETTE.amber}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    opacity={warmFactor * 0.72}
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* 7. Warm Ambient Lantern Pool Illuminating Steps, Wall & Bara */}
        <rect x="46" y="-40" width="628" height="1360" fill="url(#st-lantern-pool)" />

        {/* 8. Grounded Contact Shadows Directly Under Bara's Boots on the Stone Treads */}
        <g>
          {/* Back boot contact shadow */}
          <ellipse
            cx={bBootWorld.x}
            cy={bBootWorld.y + 1 + backLift * 20}
            rx={lerp(27, 17, backLift)}
            ry={lerp(8.5, 5, backLift)}
            fill="#060A13"
            opacity={lerp(0.68, 0.24, backLift)}
          />
          {/* Front boot contact shadow */}
          <ellipse
            cx={fBootWorld.x}
            cy={fBootWorld.y + 1 + frontLift * 20}
            rx={lerp(27, 17, frontLift)}
            ry={lerp(8.5, 5, frontLift)}
            fill="#060A13"
            opacity={lerp(0.68, 0.24, frontLift)}
          />
        </g>

        {/* 9. C01 Bara Centered in Frame Climbing Rapidly with Swinging Lantern */}
        <Bara
          x={baraX}
          y={baraY}
          scale={baraScale}
          facing={1}
          expression="determined"
          pose="climb"
          walkPhase={walkPhase}
          windPhase={lt * 8.2}
          lookUp={lookUp}
          holdingLantern
          lanternSwing={lanternSwing}
          amberRim={0.95}
          idPrefix="st-bara"
        />

        {/* Floating warm motes inside lantern glow */}
        <g>{motes}</g>

        {/* Lantern core additive bloom */}
        <circle
          cx={lightX}
          cy={lightY}
          r={88 * flicker}
          fill={PALETTE.amber}
          opacity="0.24"
        />

        {/* 10. Lighting Darkness Vignette (Dark Cinematic, Main Light From Bara's Lantern) */}
        <rect x="-20" y="-40" width="760" height="1360" fill="url(#st-dark-vignette)" />

        {/* 11. Foreground Cutaway Stone Wall Cross-Section Framing (Left & Right) */}
        <g>
          {/* Left thick cutaway masonry edge */}
          <path
            d="M -30 -40 L 66 -40 L 56 180 L 68 410 L 52 670 L 66 920 L 54 1160 L 66 1320 L -30 1320 Z"
            fill="#0B111E"
            stroke={PALETTE.ink}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          {/* Right thick cutaway masonry edge */}
          <path
            d="M 750 -40 L 662 -40 L 672 200 L 660 450 L 674 710 L 662 970 L 672 1320 L 750 1320 Z"
            fill="#0B111E"
            stroke={PALETTE.ink}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          {/* Subtle cutaway block joint lines */}
          {[140, 320, 500, 680, 860, 1040].map((by) => (
            <g key={by} stroke="#1D2A42" strokeWidth="2.5" opacity="0.55">
              <line x1="0" y1={by} x2="56" y2={by + 8} />
              <line x1="668" y1={by + 12} x2="720" y2={by + 4} />
            </g>
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// Burned-in Word-by-Word Captions (from captions.json)
// Groups: 0-3, 4-10, 11-16, 17-21 (active from first.start to last.end + 0.25s)
// ============================================================================
const CAPTION_GROUPS = [
  [0, 3],
  [4, 10],
  [11, 16],
  [17, 21],
];

const Captions = ({ frame, fps }) => {
  const t = frame / fps;

  let activeGroup = null;
  for (const [startIdx, endIdx] of CAPTION_GROUPS) {
    const first = captions[startIdx];
    const last = captions[endIdx];
    if (!first || !last) continue;
    if (t >= first.start && t <= last.end + 0.25) {
      activeGroup = captions.slice(startIdx, endIdx + 1);
      break;
    }
  }

  if (!activeGroup) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 110,
        display: 'flex',
        justifyContent: 'center',
        paddingLeft: 40,
        paddingRight: 40,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 640,
          backgroundColor: 'rgba(10, 16, 30, 0.80)',
          border: '1.5px solid rgba(220, 233, 236, 0.16)',
          borderRadius: 24,
          padding: '15px 24px',
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          rowGap: 6,
        }}
      >
        {activeGroup.map((item, idx) => {
          const isActive = t >= item.start && t < item.end;
          const isPassed = t >= item.end;

          const color = isActive
            ? PALETTE.amber
            : isPassed
            ? '#FFFFFF'
            : 'rgba(255, 255, 255, 0.45)';

          return (
            <span
              key={`${item.word}-${idx}`}
              style={{
                fontFamily: FONT_STACK,
                fontSize: 38,
                fontWeight: 800,
                lineHeight: 1.2,
                color,
                display: 'inline-block',
                margin: '0 0.22em',
                whiteSpace: 'nowrap',
                transform: isActive ? 'scale(1.05)' : 'scale(1)',
                transformOrigin: 'center',
                textShadow: isActive
                  ? '0 2px 14px rgba(255, 184, 77, 0.45)'
                  : '0 2px 6px rgba(0, 0, 0, 0.55)',
              }}
            >
              {item.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// Persistent Top Header Label & Subtle Illustrated Paper Texture Overlay
// ============================================================================
const TopLabel = () => (
  <div
    style={{
      position: 'absolute',
      top: 54,
      left: 0,
      right: 0,
      textAlign: 'center',
      pointerEvents: 'none',
      fontFamily: FONT_STACK,
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: '0.24em',
      textTransform: 'uppercase',
      color: 'rgba(255, 255, 255, 0.70)',
      textShadow: '0 2px 10px rgba(7, 12, 24, 0.85)',
    }}
  >
    STICKMAN CINEMATIC · DEMO 6
  </div>
);

const IllustratedOverlay = () => (
  <svg
    width="720"
    height="1280"
    viewBox="0 0 720 1280"
    style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
  >
    <defs>
      <pattern id="paper-dots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="4" cy="6" r="0.8" fill="#DCE9EC" opacity="0.04" />
        <circle cx="16" cy="14" r="0.7" fill="#0B111E" opacity="0.05" />
        <path d="M 0 24 L 24 0" stroke="#DCE9EC" strokeWidth="0.5" opacity="0.025" />
      </pattern>
      <radialGradient id="cine-vignette" cx="50%" cy="48%" r="72%">
        <stop offset="62%" stopColor="#070C17" stopOpacity="0" />
        <stop offset="100%" stopColor="#050912" stopOpacity="0.42" />
      </radialGradient>
    </defs>
    <rect width="720" height="1280" fill="url(#paper-dots)" />
    <rect width="720" height="1280" fill="url(#cine-vignette)" />
  </svg>
);

// ============================================================================
// Main Composition: StickmanCinematicDemo (720x1280, 30fps, 300 frames = 10s)
// Hard cuts (CUT TO):
//   Shot 1: 0.0–3.0s  (frames 0..89)   EXTREME WIDE push-in ENV-01 storm
//   Shot 2: 3.0–6.5s  (frames 90..194) MEDIUM TRACKING ENV-02 spiral stairs
//   Shot 3: 6.5–10.0s (frames 195..299) WIDE dolly-out ENV-01 dawn + lamp ON
// ============================================================================
export const Demo = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.indigoDeep,
        fontFamily: FONT_STACK,
        overflow: 'hidden',
      }}
    >
      {/* Shot 1: 0.0s – 3.0s (frames 0..89) */}
      <Sequence from={0} durationInFrames={90}>
        <LighthouseScene mode="storm" />
      </Sequence>

      {/* Shot 2: 3.0s – 6.5s (frames 90..194) */}
      <Sequence from={90} durationInFrames={105}>
        <StairScene />
      </Sequence>

      {/* Shot 3: 6.5s – 10.0s (frames 195..299) */}
      <Sequence from={195} durationInFrames={105}>
        <LighthouseScene mode="dawn" />
      </Sequence>

      {/* Subtle illustrated grain & atmospheric vignette */}
      <IllustratedOverlay />

      {/* Persistent top label */}
      <TopLabel />

      {/* Burned-in word-by-word captions on top of all visuals */}
      <Captions frame={frame} fps={fps} />
    </AbsoluteFill>
  );
};

export default Demo;
