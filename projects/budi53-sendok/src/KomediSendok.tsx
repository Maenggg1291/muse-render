import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

export const FPS = 30;
// Timing sementara pola #52: 7 bagian (jeda 0.8 dtk antar bagian) 0..55.20 dtk + ekor kartu akhir 1.80 dtk = 57.00 dtk
// Muse akan menggeser RB & SENDOK_TOTAL setelah TTS selesai.
export const SENDOK_TOTAL = 1864; // 57.00 dtk * 30 fps (timing sementara 1:1 sebelum TTS warp)

const CHOREO_TOTAL_SEC = 57.0;
const END_CARD_START = 55.2;

const SCENE_W = 720;
const SCENE_H = 1280;
const CX = SCENE_W / 2;
const CY = SCENE_H / 2;
const FLOOR_BASE_Y = 892;

// World anchors for Sketsa #53 (Dapur Rak Sendok 12->4 -> Ruang Tamu & Teras -> Pintu Kamar Budi -> Meja + Gelas Mi Instan 8 Sendok)
const RAK_SENDOK_X = 68;
const PAPAN_ABSEN_X = 224;
const DAPUR_WALL_END_X = 296;
const SOFA_TAMU_X = 420;
const MEJA_TAMU_X = 516;
const PINTU_KAMAR_X = 650;
const MEJA_BUDI_X = 918;

// ---------------------------------------------------------------------------
// Deterministic math helpers (no Math.random anywhere)
// ---------------------------------------------------------------------------

const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

const smoothstep = (e0: number, e1: number, x: number): number => {
  if (e1 === e0) return x < e0 ? 0 : 1;
  const u = clamp((x - e0) / (e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};

const sampleTrack = (
  t: number,
  keys: ReadonlyArray<readonly [number, number]>
): number => {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const s = smoothstep(t0, t1, t);
      return v0 + (v1 - v0) * s;
    }
  }
  return last[1];
};

const seeded01 = (seed: number): number => {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

// Gently level home floor Y coordinate across Dapur, Ruang Tamu & Kamar Budi
const floorYAt = (x: number): number =>
  FLOOR_BASE_Y + Math.sin(x * 0.0022 - 0.5) * 1.6;

// ---------------------------------------------------------------------------
// Deterministic scene data (wide continuous warm daytime 2.5D home world)
// ---------------------------------------------------------------------------

interface DustMoteSpec {
  readonly x0: number;
  readonly y0: number;
  readonly r: number;
  readonly vx: number;
  readonly vy: number;
  readonly ph: number;
  readonly freq: number;
  readonly tint: string;
}

const SUN_MOTES: ReadonlyArray<DustMoteSpec> = Array.from(
  { length: 30 },
  (_, i) => {
    const tints = ["#fef08a", "#fde68a", "#fed7aa", "#fffbeb"];
    return {
      x0: -260 + seeded01(i * 29 + 1) * 1700,
      y0: 360 + seeded01(i * 37 + 4) * 520,
      r: 2.0 + seeded01(i * 17 + 8) * 2.2,
      vx: (seeded01(i * 13 + 2) - 0.4) * 7,
      vy: 2.5 + seeded01(i * 23 + 6) * 5.5,
      ph: seeded01(i * 41 + 3) * Math.PI * 2,
      freq: 1.4 + seeded01(i * 19 + 5) * 2.0,
      tint: tints[i % tints.length],
    };
  }
);

interface BokehOrb {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly ph: number;
  readonly color: string;
  readonly op: number;
}

const BOKEH_ORBS: ReadonlyArray<BokehOrb> = Array.from(
  { length: 20 },
  (_, i) => {
    const cols = ["#fef08a", "#fde68a", "#fdba74", "#fed7aa"];
    return {
      x: 120 + seeded01(i * 31 + 2) * 960,
      y: 410 + seeded01(i * 19 + 7) * 380,
      r: 14 + seeded01(i * 23 + 5) * 24,
      ph: seeded01(i * 13 + 9) * Math.PI * 2,
      color: cols[i % cols.length],
      op: 0.18 + seeded01(i * 7 + 1) * 0.25,
    };
  }
);

// L4 Mid-near indoor potted plants along lower edges (parallax 1.0)
const L4_POTS: ReadonlyArray<{ x: number; s: number; flip: number }> = [
  { x: -160, s: 0.96, flip: 1 },
  { x: 260, s: 0.86, flip: -1 },
  { x: 640, s: 0.88, flip: 1 },
  { x: 1120, s: 0.96, flip: -1 },
];

// L5 Blurred foreground framing plants (parallax 1.5)
const FG_FROND_CLUSTERS: ReadonlyArray<{
  x: number;
  h: number;
  lean: number;
  leaves: number;
}> = Array.from({ length: 32 }, (_, i) => ({
  x: -1100 + i * 150 + (seeded01(i * 17 + 2) - 0.5) * 34,
  h: 54 + seeded01(i * 23 + 5) * 52,
  lean: (seeded01(i * 11 + 3) - 0.5) * 24,
  leaves: 3 + (i % 2),
}));

// ---------------------------------------------------------------------------
// Character Motion Keyframes (Dapur -> Ruang Tamu & Teras -> Kamar Budi -> Dapur)
// ---------------------------------------------------------------------------

interface EmakSpec {
  readonly id: number;
  readonly xKeys: ReadonlyArray<readonly [number, number]>;
  readonly yOffset: number;
  readonly scale: number;
  readonly tunic: string;
  readonly pants: string;
  readonly hair: string;
  readonly skin: string;
  readonly faceDir: (t: number) => 1 | -1;
}

// Emak (kerudung ungu, tunik pink) — DUA KAKI & DUA LENGAN UTUH SELALU!
// Part 1 (0..8.4): di dapur dekat rak sendok (x=148) heran melihat sendok menyusut 12 -> 4
// Part 2 (9.2..14.8): di x=148 menyimak teori Budi & daftar absen sendok
// Part 3 (15.6..21.6): melangkah mantap ke x=204 mengajak pemeriksaan mendadak seluruh rumah
// Part 4a (22.4..27.4): memeriksa ruang tamu & teras (x=204 -> 468) pakai kaca pembesar
// Part 4b (27.4..31.4): melangkah ke pintu kamar Budi (x=622) lalu membukanya
// Part 5 (32.2..37.8): berdiri curiga di ambang kamar (x=638) saat Budi panik beralasan
// Part 6 (38.6..46.2): maju ke x=682 menunjuk gelas mi instan berisi 8 sendok di bawah meja Budi!
// Part 7 (47.0..55.2): senyum hangat lalu berjalan mengiringi Budi pulang ke dapur (x=682 -> 336)
const EMAK_SPEC: EmakSpec = {
  id: 153,
  xKeys: [
    [0.0, 148],
    [14.8, 148],
    [16.6, 204],
    [21.8, 204],
    [25.0, 442],
    [27.4, 512],
    [29.2, 622],
    [32.2, 638],
    [38.0, 642],
    [39.4, 682],
    [46.8, 682],
    [48.2, 676],
    [53.4, 336],
    [CHOREO_TOTAL_SEC, 332],
  ],
  yOffset: 2,
  scale: 0.92,
  tunic: "#db2777",
  pants: "#4b3d32",
  hair: "#7c3aed",
  skin: "#f2c49e",
  faceDir: (t: number) => (t < 4.6 || t >= 48.0 ? -1 : 1),
};

// Budi (topi merah, baju biru) — DUA KAKI & DUA LENGAN UTUH SELALU!
// Part 1 (0..8.4): di dapur (x=306) menghadap kiri heran melihat rak sendok tinggal 4
// Part 2 (9.2..14.8): di x=308 memegang clipboard daftar absen sendok & mengoceh soal pencuri aneh
// Part 3 (15.6..21.6): di x=336 mendengar ajakan Emak untuk pemeriksaan mendadak
// Part 4a (22.4..27.4): ikut memeriksa ruang tamu & teras (x=336 -> 558)
// Part 4b (27.4..31.4): bergegas ke depan meja kamarnya (x=748) saat pintu kamar dibuka
// Part 5 (32.2..37.8): panik di x=754 menghadap kiri ke Emak sambil melambai beralasan
// Part 6 (38.6..46.2): di x=782 kaget & tersipu melihat gelas mi instan + 8 sendok di bawah mejanya sendiri!
// Part 7 (47.0..55.2): nyengir malu mengambil 8 sendok lalu berjalan balik ke rak dapur (x=782 -> 212)
const BUDI_X_KEYS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 306],
  [8.4, 306],
  [9.2, 308],
  [15.6, 336],
  [21.8, 336],
  [25.2, 536],
  [27.4, 578],
  [29.8, 748],
  [32.2, 754],
  [38.4, 758],
  [39.6, 782],
  [46.8, 782],
  [47.8, 822],
  [48.6, 788],
  [53.2, 212],
  [CHOREO_TOTAL_SEC, 208],
];

// ---------------------------------------------------------------------------
// Reusable Hand Props (NEVER cover faces!)
// ---------------------------------------------------------------------------

// Clipboard Daftar Absen Sendok di tangan Budi (Parts 2-3)
const ClipboardAbsenProp: React.FC<{
  readonly active: number;
  readonly t: number;
}> = ({ active, t }) => {
  if (active <= 0.02) return null;
  const tilt = Math.sin(t * 4.5) * 4;
  return (
    <g opacity={active} transform={`rotate(${tilt.toFixed(1)})`}>
      <rect
        x={-13}
        y={-18}
        width={26}
        height={34}
        rx={3}
        fill="#b45309"
        stroke="#78350f"
        strokeWidth={2}
      />
      <rect x={-10} y={-13} width={20} height={26} rx={1.5} fill="#fffbeb" />
      {/* Klip besi atas */}
      <rect x={-6} y={-20} width={12} height={6} rx={2} fill="#94a3b8" />
      {/* Baris absen mini */}
      <line x1={-7} y1={-6} x2={4} y2={-6} stroke="#334155" strokeWidth={1.6} />
      <line x1={-7} y1={0} x2={4} y2={0} stroke="#334155" strokeWidth={1.6} />
      <line x1={-7} y1={6} x2={3} y2={6} stroke="#dc2626" strokeWidth={1.8} />
      <circle cx={7} cy={6} r={1.8} fill="#dc2626" />
    </g>
  );
};

// Bundel 8 Sendok di tangan Budi saat mengembalikan ke rak dapur di Part 7
const BundelSendokProp: React.FC<{
  readonly active: number;
  readonly t: number;
}> = ({ active, t }) => {
  if (active <= 0.02) return null;
  const sway = Math.sin(t * 8.5) * 4;
  return (
    <g opacity={active} transform={`rotate(${sway.toFixed(1)})`}>
      {[-14, -10, -6, -2, 2, 6, 10, 14].map((deg, idx) => (
        <g key={`bs-${idx}`} transform={`rotate(${deg})`}>
          <rect
            x={-1.5}
            y={-22}
            width={3}
            height={28}
            rx={1.5}
            fill="#e2e8f0"
            stroke="#64748b"
            strokeWidth={1}
          />
          <ellipse
            cx={0}
            cy={-24}
            rx={3.6}
            ry={5.2}
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth={1.1}
          />
        </g>
      ))}
    </g>
  );
};

// Kaca Pembesar Pemeriksaan Mendadak di tangan Emak (Parts 3-4a)
const KacaPembesarProp: React.FC<{
  readonly active: number;
  readonly t: number;
}> = ({ active, t }) => {
  if (active <= 0.02) return null;
  const sweep = Math.sin(t * 5.2) * 8;
  return (
    <g opacity={active} transform={`rotate(${sweep.toFixed(1)})`}>
      <rect
        x={-2.5}
        y={2}
        width={5}
        height={18}
        rx={2.5}
        fill="#78350f"
        stroke="#451a03"
        strokeWidth={1.2}
      />
      <circle
        cx={0}
        cy={-10}
        r={12}
        fill="#bae6fd"
        fillOpacity={0.62}
        stroke="#1e293b"
        strokeWidth={3.2}
      />
      <path
        d="M -5 -14 Q -1 -17, 4 -14"
        fill="none"
        stroke="#ffffff"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Locked Character Budi (topi merah, baju biru, DUA KAKI & DUA LENGAN UTUH)
// ---------------------------------------------------------------------------

interface RedScarfChildProps {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly t: number;
  readonly facing: 1 | -1;
  readonly walkActivity: number;
  readonly panicWave: number;
  readonly holdClipboardAmt: number;
  readonly carrySpoonsAmt: number;
  readonly leanForward: number;
  readonly smileLevel: number;
  readonly confusedAmt: number;
  readonly blushAmt: number;
}

const RedScarfChild: React.FC<RedScarfChildProps> = ({
  x,
  y,
  scale,
  t,
  facing,
  walkActivity,
  panicWave,
  holdClipboardAmt,
  carrySpoonsAmt,
  leanForward,
  smileLevel,
  confusedAmt,
  blushAmt,
}) => {
  const walkPhase = t * 9.2;
  const stepSwing = Math.sin(walkPhase) * 19 * walkActivity;
  const walkBob = Math.abs(Math.sin(walkPhase)) * 6 * walkActivity;

  // Mild forward lean so both legs & both arms stay 100% distinct in all poses
  const bendAngle =
    Math.sin(t * 1.8) * 1.2 +
    leanForward * 7.5 +
    carrySpoonsAmt * 4.5 +
    walkActivity * 3.0;

  // Deterministic eye blink every ~3.4s
  const blinkPhase = (t + 0.7) % 3.4;
  const eyeScaleY =
    confusedAmt > 0.45 || panicWave > 0.45
      ? 1.14
      : blinkPhase > 3.28
      ? 0.14
      : 1;

  // Front arm (anchored at x=-12, y=-64): negative angle reaches FORWARD toward facing direction (+x)
  const frontArmRot =
    carrySpoonsAmt > 0.15
      ? -76 + Math.sin(t * 6.4) * 5 * carrySpoonsAmt
      : holdClipboardAmt > 0.15
      ? -72 + Math.sin(t * 5.8) * 6 * holdClipboardAmt
      : panicWave > 0.15
      ? -114 + Math.sin(t * 14) * 16 * panicWave
      : -24 - leanForward * 12 + Math.sin(t * 2.1) * 2.5;

  // Back arm (anchored at x=+18, y=-64): negative angle extends cleanly OUTSIDE right torso silhouette (DUA LENGAN UTUH SELALU!)
  const backArmRot =
    panicWave > 0.15
      ? -132 - Math.sin(t * 14) * 15 * panicWave
      : holdClipboardAmt > 0.15
      ? -106 + Math.sin(t * 7.5) * 10 * holdClipboardAmt
      : carrySpoonsAmt > 0.15
      ? -48 - Math.sin(walkPhase) * 14 * walkActivity
      : -44 -
        confusedAmt * 18 -
        Math.sin(walkPhase) * 16 * walkActivity +
        Math.sin(t * 1.7) * 2.5;

  return (
    <g transform={`translate(${x.toFixed(2)}, ${y})`}>
      {/* Soft floor shadow */}
      <ellipse
        cx={0}
        cy={4 * scale}
        rx={38 * scale}
        ry={10.5 * scale}
        fill="rgba(2, 6, 23, 0.24)"
      />

      {/* Main character scaled & mirrored by facing */}
      <g
        transform={`translate(0, ${-walkBob * scale}) scale(${
          scale * facing
        }, ${scale})`}
      >
        {/* Back & front legs (DUA KAKI UTUH SELALU di semua pose!) */}
        <g transform={`translate(-12, -56) rotate(${-stepSwing})`}>
          <rect x={-9} y={0} width={18} height={50} rx={8} fill="#ecc09a" />
          <ellipse cx={4} cy={52} rx={15} ry={7} fill="#ecc09a" />
        </g>
        <g transform={`translate(12, -56) rotate(${stepSwing})`}>
          <rect x={-9} y={0} width={18} height={50} rx={8} fill="#f7cfb0" />
          <ellipse cx={4} cy={52} rx={15} ry={7} fill="#f7cfb0" />
        </g>

        {/* Navy shorts */}
        <path
          d="M -27 -88 L 27 -88 L 31 -46 L 4 -46 L 0 -62 L -4 -46 L -31 -46 Z"
          fill="#1f3a5f"
          stroke="#4f3321"
          strokeWidth={2}
        />

        {/* Upper torso + head */}
        <g transform={`translate(0, -84) rotate(${bendAngle})`}>
          {/* Back arm (DUA LENGAN UTUH SELALU!) */}
          <g transform={`translate(18, -64) rotate(${backArmRot})`}>
            <rect
              x={-8}
              y={0}
              width={16}
              height={50}
              rx={8}
              fill="#1d4ed8"
              stroke="#1e3a8a"
              strokeWidth={1.6}
            />
            <circle cx={0} cy={52} r={9} fill="#f0c4a0" />
          </g>

          {/* Blue shirt (locked) */}
          <path
            d="M -28 -76 C -28 -84, 28 -84, 28 -76 L 35 4 C 20 12, -20 12, -35 4 Z"
            fill="#2563eb"
            stroke="#1e40af"
            strokeWidth={2}
          />
          <path
            d="M 6 -76 C 18 -78, 28 -78, 28 -74 L 34 3 C 22 8, 12 9, 6 7 Z"
            fill="#fef08a"
            opacity={0.22}
          />
          <path
            d="M -28 -18 Q 0 -12, 28 -18"
            fill="none"
            stroke="#bfa47e"
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d="M -14 -72 L -18 -20"
            stroke="#e2d2b3"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <path
            d="M -24 -84 Q 0 -72, 24 -84 L 18 -68 Q 0 -60, -18 -68 Z"
            fill="#1e40af"
          />
          <path
            d="M -22 -78 Q 0 -70, 22 -78"
            fill="none"
            stroke="#f25044"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.68}
          />

          {/* Round child head (skin #fdd9bd, short black hair, red cap) */}
          <g transform="translate(0, -132)">
            {/* Comic "?" badge safely ABOVE red cap (NEVER covers face!) */}
            {confusedAmt > 0.15 && (
              <g opacity={confusedAmt} transform="translate(0, -76)">
                <circle
                  cx={0}
                  cy={0}
                  r={14}
                  fill="#1e3a5f"
                  stroke="#fde047"
                  strokeWidth={2.4}
                />
                <text
                  x={0}
                  y={5.5}
                  textAnchor="middle"
                  fontFamily="Arial, sans-serif"
                  fontSize={17}
                  fontWeight={900}
                  fill="#fde047"
                >
                  ?
                </text>
              </g>
            )}

            {/* Comic panic "!" badge safely above cap when panicking */}
            {panicWave > 0.25 && (
              <g opacity={panicWave} transform="translate(0, -78)">
                <circle
                  cx={0}
                  cy={0}
                  r={15}
                  fill="#dc2626"
                  stroke="#fef08a"
                  strokeWidth={2.5}
                />
                <text
                  x={0}
                  y={6}
                  textAnchor="middle"
                  fontFamily="Arial, sans-serif"
                  fontSize={18}
                  fontWeight={900}
                  fill="#ffffff"
                >
                  !
                </text>
              </g>
            )}

            {/* Small bashful sweat drop beside cap when panicking or blushing */}
            {(blushAmt > 0.25 || panicWave > 0.3) && (
              <g
                opacity={Math.max(blushAmt, panicWave)}
                transform="translate(-46, -24)"
              >
                <path
                  d="M 0 -10 C 6 -2, 7 6, 0 9 C -7 6, -6 -2, 0 -10 Z"
                  fill="#38bdf8"
                  stroke="#0284c7"
                  strokeWidth={1.6}
                />
              </g>
            )}

            <circle cx={-38} cy={6} r={9} fill="#f6caa8" />
            <circle cx={38} cy={6} r={9} fill="#f6caa8" />

            <circle
              cx={0}
              cy={0}
              r={42}
              fill="#fdd9bd"
              stroke="#d8a885"
              strokeWidth={2}
            />

            {/* Soft warm indoor sunlight rim highlight */}
            <path
              d="M 16 -38 A 42 42 0 0 1 38 20"
              fill="none"
              stroke="#fef08a"
              strokeWidth={3.6}
              strokeLinecap="round"
              opacity={0.4}
            />

            {/* Short black hair with curved bangs */}
            <path
              d="M -43 -4 C -45 -34, -22 -48, 2 -47 C 28 -46, 45 -30, 43 -2 C 36 -18, 24 -24, 14 -16 C 6 -25, -8 -24, -18 -14 C -27 -21, -36 -15, -43 -4 Z"
              fill="#1f1c24"
            />
            <path d="M -6 -45 C -2 -56, 12 -55, 16 -44" fill="#1f1c24" />

            {/* Budi red cap (locked) */}
            <path
              d="M -43 -14 C -42 -42, -20 -54, 2 -53 C 26 -52, 43 -40, 43 -14 L -43 -14 Z"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth={2}
            />
            <ellipse cx={52} cy={-13} rx={20} ry={6} fill="#991b1b" />

            {/* Rosy cheeks */}
            <ellipse
              cx={-21}
              cy={14}
              rx={7}
              ry={4.2}
              fill="#f49c8e"
              opacity={blushAmt > 0.3 ? 0.92 : 0.6}
            />
            <ellipse
              cx={24}
              cy={14}
              rx={7}
              ry={4.2}
              fill="#f49c8e"
              opacity={blushAmt > 0.3 ? 0.94 : 0.64}
            />

            {/* Big dark eyes with white catchlight + blink */}
            <g transform={`translate(-12, 3) scale(1, ${eyeScaleY})`}>
              <ellipse cx={0} cy={0} rx={6.4} ry={7.8} fill="#1d1a22" />
              <circle cx={2.2} cy={-2.5} r={2.3} fill="#ffffff" />
            </g>
            <g transform={`translate(16, 3) scale(1, ${eyeScaleY})`}>
              <ellipse cx={0} cy={0} rx={6.4} ry={7.8} fill="#1d1a22" />
              <circle cx={2.2} cy={-2.5} r={2.3} fill="#ffffff" />
            </g>

            {/* Mouth expression */}
            {confusedAmt > 0.55 || panicWave > 0.45 ? (
              <ellipse cx={6} cy={22} rx={5.8} ry={7.0} fill="#7d4335" />
            ) : (
              <path
                d={
                  smileLevel > 0.65
                    ? "M -6 19 Q 5 30, 17 18"
                    : smileLevel < 0.25
                    ? "M -3 22 Q 5 18, 13 22"
                    : "M -4 20 Q 5 26, 13 19"
                }
                fill="none"
                stroke="#7d4335"
                strokeWidth={3}
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Front arm (memegang clipboard absen / membawa bundel 8 sendok balik ke dapur!) */}
          <g transform={`translate(-12, -64) rotate(${frontArmRot})`}>
            <rect
              x={-8}
              y={0}
              width={17}
              height={54}
              rx={8}
              fill="#2563eb"
              stroke="#1e40af"
              strokeWidth={1.8}
            />
            <circle cx={0} cy={56} r={9.5} fill="#fdd9bd" />
            {holdClipboardAmt > 0.04 && (
              <g transform={`translate(8, 56) rotate(${-frontArmRot})`}>
                <ClipboardAbsenProp active={holdClipboardAmt} t={t} />
              </g>
            )}
            {carrySpoonsAmt > 0.04 && (
              <g transform={`translate(6, 56) rotate(${-frontArmRot})`}>
                <BundelSendokProp active={carrySpoonsAmt} t={t} />
              </g>
            )}
          </g>
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Locked Character Emak: Kerudung ungu, tunik pink, DUA KAKI & DUA LENGAN UTUH
// Memegang kaca pembesar saat pemeriksaan (Parts 3-4a) & menunjuk bawah meja (Part 6)!
// ---------------------------------------------------------------------------

const EmakFigure: React.FC<{
  readonly spec: EmakSpec;
  readonly t: number;
  readonly inspectAmt: number;
  readonly pointDeskAmt: number;
}> = ({ spec, t, inspectAmt, pointDeskAmt }) => {
  const x = sampleTrack(t, spec.xKeys);
  const xPrev = sampleTrack(t - 0.08, spec.xKeys);
  const vx = (x - xPrev) / 0.08;
  const walkAct = clamp(Math.abs(vx) / 68, 0, 1);
  const y = floorYAt(x) + spec.yOffset;
  const facing = spec.faceDir(t);

  const walkPhase = t * 7.8 + spec.id * 1.9;
  const stepSwing = Math.sin(walkPhase) * 17 * walkAct;
  const bob = Math.abs(Math.sin(walkPhase)) * 5 * walkAct;

  // Emak curiga di Parts 3 & 5, menunjuk punchline di Part 6, senyum hangat di Part 7
  const curigaAmt =
    smoothstep(15.6, 16.2, t) * (1 - smoothstep(21.4, 22.0, t)) +
    smoothstep(32.2, 32.8, t) * (1 - smoothstep(38.0, 38.6, t));
  const explainAmt =
    smoothstep(38.6, 39.2, t) * (1 - smoothstep(46.2, 46.8, t));

  const headNod =
    explainAmt * Math.sin(t * 4.8) * 3.0 +
    curigaAmt * Math.sin(t * 3.4) * 2.2;
  const bend = Math.sin(t * 1.6 + spec.id) * 1.1 + walkAct * 2.4;

  // Deterministic eye blink for Emak
  const blinkPhase = (t + 1.9) % 3.8;
  const eyeScaleY = blinkPhase > 3.68 ? 0.16 : 1;

  // Front arm: memegang kaca pembesar saat pemeriksaan -> menunjuk bawah meja di Part 6!
  const pointBob = pointDeskAmt * Math.sin(t * 7.5) * 6;
  const inspectWave = inspectAmt * Math.sin(t * 5.2) * 10;
  const frontArmRot =
    pointDeskAmt > 0.12
      ? -62 + pointBob
      : inspectAmt > 0.12
      ? -76 + inspectWave
      : -24 + Math.sin(t * 2 + spec.id) * 2.4;

  // Back arm ALWAYS visible outside left torso silhouette (DUA LENGAN UTUH SELALU!)
  const backArmRot =
    38 +
    explainAmt * 22 -
    Math.sin(walkPhase) * 14 * walkAct +
    Math.sin(t * 1.8) * 2.4;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Soft floor shadow */}
      <ellipse
        cx={0}
        cy={4 * spec.scale}
        rx={32 * spec.scale}
        ry={9 * spec.scale}
        fill="rgba(2, 6, 23, 0.26)"
      />

      <g
        transform={`translate(0, ${-bob * spec.scale}) scale(${
          spec.scale * facing
        }, ${spec.scale})`}
      >
        {/* Legs (DUA KAKI UTUH SELALU — memakai sandal rumah Emak!) */}
        <g transform={`translate(-9, -62) rotate(${-stepSwing})`}>
          <rect x={-7} y={0} width={14} height={58} rx={6} fill={spec.pants} />
          <ellipse cx={3} cy={60} rx={12} ry={5} fill="#0ea5e9" />
          <path
            d="M -2 57 L 4 54 L 9 58"
            fill="none"
            stroke="#fef08a"
            strokeWidth={2}
          />
        </g>
        <g transform={`translate(9, -62) rotate(${stepSwing})`}>
          <rect x={-7} y={0} width={14} height={58} rx={6} fill={spec.pants} />
          <ellipse cx={3} cy={60} rx={12} ry={5} fill="#0ea5e9" />
          <path
            d="M -2 57 L 4 54 L 9 58"
            fill="none"
            stroke="#fef08a"
            strokeWidth={2}
          />
        </g>

        {/* Torso & head */}
        <g transform={`translate(0, -60) rotate(${bend})`}>
          {/* Back arm (DUA LENGAN UTUH SELALU) */}
          <g transform={`translate(-21, -76) rotate(${backArmRot})`}>
            <rect
              x={-6.5}
              y={0}
              width={13}
              height={48}
              rx={6}
              fill="#be185d"
              stroke="rgba(0,0,0,0.24)"
              strokeWidth={1.6}
            />
            <circle cx={0} cy={50} r={7.2} fill={spec.skin} />
          </g>

          {/* Pink tunic body (locked) */}
          <path
            d="M -25 -92 L 25 -92 L 30 0 L -30 0 Z"
            fill={spec.tunic}
            stroke="rgba(16, 16, 28, 0.3)"
            strokeWidth={2}
          />
          <path
            d="M -16 -92 Q 0 -84, 16 -92"
            fill="none"
            stroke="rgba(255,245,220,0.34)"
            strokeWidth={3}
          />

          {/* Head */}
          <g transform={`translate(0, -124) rotate(${headNod})`}>
            <circle
              cx={0}
              cy={0}
              r={29}
              fill={spec.skin}
              stroke="#b5896b"
              strokeWidth={1.6}
            />
            {/* Emak purple hijab (locked) */}
            <path
              d="M -36 34 C -42 -24, -18 -40, 0 -40 C 20 -40, 42 -22, 36 36 C 24 22, -24 22, -36 34 Z"
              fill="#7c3aed"
              stroke="#5b21b6"
              strokeWidth={2}
            />
            <ellipse cx={0} cy={-2} rx={22} ry={25} fill={spec.skin} />

            {/* Alis curiga saat inspeksi/menyimak alasan Budi */}
            {curigaAmt > 0.25 && (
              <g
                opacity={clamp(curigaAmt, 0, 1)}
                stroke="#3b1f18"
                strokeWidth={2.2}
                strokeLinecap="round"
              >
                <line x1={-13} y1={-9} x2={-4} y2={-7} />
                <line x1={4} y1={-7} x2={13} y2={-10} />
              </g>
            )}

            {/* Eyes with blink + rosy cheeks */}
            <g transform={`translate(-9, -1) scale(1, ${eyeScaleY})`}>
              <circle cx={0} cy={0} r={3.3} fill="#1d1a22" />
              <circle cx={1} cy={-1} r={1.1} fill="#ffffff" />
            </g>
            <g transform={`translate(9, -1) scale(1, ${eyeScaleY})`}>
              <circle cx={0} cy={0} r={3.3} fill="#1d1a22" />
              <circle cx={1} cy={-1} r={1.1} fill="#ffffff" />
            </g>
            <ellipse
              cx={-14}
              cy={8}
              rx={5}
              ry={3}
              fill="#f49c8e"
              opacity={0.55}
            />
            <ellipse
              cx={15}
              cy={8}
              rx={5}
              ry={3}
              fill="#f49c8e"
              opacity={0.55}
            />

            {/* Expression: senyum hangat / tegas saat punchline */}
            {t >= 46.8 ? (
              <path
                d="M 1 10 Q 9 19, 17 9"
                fill="none"
                stroke="#6b3528"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            ) : t >= 38.6 ? (
              <path
                d="M 2 11 Q 9 16, 16 10"
                fill="none"
                stroke="#6b3528"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M 3 11 Q 9 14, 15 11"
                fill="none"
                stroke="#5c3228"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Front arm (DUA LENGAN UTUH — kaca pembesar di Parts 3-4a / menunjuk bawah meja di Part 6!) */}
          <g transform={`translate(10, -76) rotate(${frontArmRot})`}>
            <rect
              x={-6.5}
              y={0}
              width={13}
              height={50}
              rx={6}
              fill={spec.tunic}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth={1.5}
            />
            <circle cx={0} cy={52} r={7.2} fill={spec.skin} />
            {/* Kaca pembesar saat inspeksi mendadak */}
            {inspectAmt > 0.04 && (
              <g transform={`translate(4, 54) rotate(${-frontArmRot})`}>
                <KacaPembesarProp active={inspectAmt} t={t} />
              </g>
            )}
            {/* Jari telunjuk tegas saat Emak menunjuk gelas mi instan di bawah meja Budi */}
            {pointDeskAmt > 0.15 && (
              <g opacity={pointDeskAmt}>
                <rect
                  x={-2}
                  y={52}
                  width={4.5}
                  height={14}
                  rx={2}
                  fill={spec.skin}
                  stroke="#b5896b"
                  strokeWidth={1}
                />
              </g>
            )}
          </g>
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Hero Prop 1: RAK DAPUR + TEMPAT SENDOK MAKAN (Hitungan terbaca 12 -> 4 -> 12/12!)
// ---------------------------------------------------------------------------

const RakDapurSendokProp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly t: number;
  readonly restoredAmt: number;
  readonly showMystery: number;
}> = ({ x, y, t, restoredAmt, showMystery }) => {
  const bobQ = Math.sin(t * 3.6) * 4;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Meja Counter Dapur / Lemari Bawah */}
      <rect
        x={-84}
        y={-114}
        width={168}
        height={114}
        rx={4}
        fill="#fef3c7"
        stroke="#b45309"
        strokeWidth={2.8}
      />
      {/* Pintu lemari dapur bawah */}
      <rect
        x={-72}
        y={-96}
        width={66}
        height={84}
        rx={4}
        fill="#fde68a"
        stroke="#d97706"
        strokeWidth={2}
      />
      <rect
        x={6}
        y={-96}
        width={66}
        height={84}
        rx={4}
        fill="#fde68a"
        stroke="#d97706"
        strokeWidth={2}
      />
      <circle cx={-16} cy={-54} r={4} fill="#92400e" />
      <circle cx={16} cy={-54} r={4} fill="#92400e" />

      {/* Permukaan meja counter batu terang */}
      <rect
        x={-90}
        y={-124}
        width={180}
        height={14}
        rx={4}
        fill="#cbd5e1"
        stroke="#475569"
        strokeWidth={2.4}
      />

      {/* OVERSIZED READABLE RAK SENDOK MAKAN (12 slot jelas terbaca!) */}
      <g transform="translate(0, -124)">
        {/* Kaki & rangka rak piring/sendok stainless */}
        <rect
          x={-74}
          y={-52}
          width={148}
          height={52}
          rx={8}
          fill="#e0f2fe"
          stroke="#0369a1"
          strokeWidth={3}
        />
        {/* Palang tengah rak sendok */}
        <rect x={-70} y={-28} width={140} height={8} rx={3} fill="#0284c7" />

        {/* 12 Slot Sendok Makan: 4 tersisa (kiri), 8 menyusut satu per satu di awal lalu kembali di Part 7! */}
        {Array.from({ length: 12 }, (_, idx) => {
          const sx = -60 + idx * 11;
          const isAlwaysThere = idx < 4;
          const vanishIdx = idx - 4; // 0..7
          // Hilang satu per satu saat hook 0.5..2.8 dtk!
          const initialFade = isAlwaysThere
            ? 1
            : 1 - smoothstep(0.45 + vanishIdx * 0.26, 0.8 + vanishIdx * 0.26, t);
          const present = isAlwaysThere
            ? 1
            : clamp(Math.max(initialFade, restoredAmt), 0, 1);

          return (
            <g key={`sp-${idx}`} transform={`translate(${sx}, -52)`}>
              {/* Garis putus-putus slot kosong saat sendok hilang */}
              {!isAlwaysThere && present < 0.85 && (
                <g opacity={(1 - present) * 0.72}>
                  <ellipse
                    cx={0}
                    cy={-26}
                    rx={4}
                    ry={7}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth={1.3}
                    strokeDasharray="2.5 2"
                  />
                  <line
                    x1={0}
                    y1={-18}
                    x2={0}
                    y2={20}
                    stroke="#dc2626"
                    strokeWidth={1.3}
                    strokeDasharray="2.5 2"
                  />
                </g>
              )}

              {/* Sendok makan perak mengilap */}
              {present > 0.03 && (
                <g opacity={present}>
                  <rect
                    x={-1.8}
                    y={-18}
                    width={3.6}
                    height={40}
                    rx={1.8}
                    fill="#cbd5e1"
                    stroke="#475569"
                    strokeWidth={1.2}
                  />
                  <ellipse
                    cx={0}
                    cy={-26}
                    rx={4.4}
                    ry={8.2}
                    fill="#f8fafc"
                    stroke="#475569"
                    strokeWidth={1.4}
                  />
                  <ellipse
                    cx={-1.2}
                    cy={-28}
                    rx={1.3}
                    ry={3.4}
                    fill="#ffffff"
                    opacity={0.9}
                  />
                </g>
              )}
            </g>
          );
        })}

        {/* Wadah depan rak sendok dengan label jelas */}
        <rect
          x={-70}
          y={-22}
          width={140}
          height={22}
          rx={5}
          fill="#0284c7"
          stroke="#075985"
          strokeWidth={2}
        />
        <text
          x={0}
          y={-7}
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize={10.5}
          fontWeight={900}
          fill="#ffffff"
          letterSpacing={1}
        >
          RAK SENDOK DAPUR
        </text>

        {/* Lencana Hitungan Sendok: 12 -> 4 lalu 12/12 ✓ */}
        <g transform="translate(0, -108)">
          <rect
            x={-72}
            y={-15}
            width={144}
            height={28}
            rx={14}
            fill={restoredAmt > 0.5 ? "#ecfdf5" : "#fef2f2"}
            stroke={restoredAmt > 0.5 ? "#059669" : "#dc2626"}
            strokeWidth={2.6}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={12.5}
            fontWeight={900}
            fill={restoredAmt > 0.5 ? "#065f46" : "#b91c1c"}
          >
            {restoredAmt > 0.5 ? "SENDOK: 12/12 ✓" : "SENDOK: 12 → 4"}
          </text>
        </g>

        {/* Tanda tanya misteri kecil di kanan atas rak saat Parts 1-2 */}
        {showMystery > 0.04 && (
          <g
            opacity={showMystery}
            transform={`translate(76, ${(-106 + bobQ).toFixed(1)})`}
          >
            <circle
              cx={0}
              cy={0}
              r={15}
              fill="#fef3c7"
              stroke="#dc2626"
              strokeWidth={2.4}
              strokeDasharray="5 3"
            />
            <text
              x={0}
              y={5.5}
              textAnchor="middle"
              fontFamily="Arial, sans-serif"
              fontSize={17}
              fontWeight={900}
              fill="#dc2626"
            >
              ?
            </text>
          </g>
        )}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Hero Prop 2: PAPAN DAFTAR ABSEN SENDOK (muncul bersih di Part 2-3, tidak tutupi wajah!)
// ---------------------------------------------------------------------------

const PapanAbsenSendokProp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly active: number;
}> = ({ x, y, active }) => {
  if (active <= 0.02) return null;
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${(0.84 + 0.16 * active).toFixed(
        3
      )})`}
      opacity={active}
    >
      {/* Papan clipboard kayu */}
      <rect
        x={-54}
        y={-64}
        width={108}
        height={128}
        rx={9}
        fill="#b45309"
        stroke="#78350f"
        strokeWidth={3}
      />
      {/* Klip besi atas */}
      <rect
        x={-22}
        y={-72}
        width={44}
        height={16}
        rx={4}
        fill="#94a3b8"
        stroke="#334155"
        strokeWidth={2}
      />
      {/* Kertas daftar absen */}
      <rect x={-46} y={-54} width={92} height={110} rx={4} fill="#fffbeb" />
      <rect x={-46} y={-54} width={92} height={22} rx={4} fill="#dc2626" />
      <text
        x={0}
        y={-39}
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize={9.5}
        fontWeight={900}
        fill="#ffffff"
      >
        ABSEN SENDOK
      </text>

      {/* Baris absen harian */}
      {[
        { label: "Pagi", val: "✓", col: "#059669", ry: -18 },
        { label: "Siang", val: "✓", col: "#059669", ry: 2 },
        { label: "Malam", val: "?", col: "#dc2626", ry: 22 },
      ].map((row) => (
        <g key={row.label} transform={`translate(0, ${row.ry})`}>
          <text
            x={-38}
            y={4}
            fontFamily="Arial, sans-serif"
            fontSize={10.5}
            fontWeight={700}
            fill="#1e293b"
          >
            {row.label}
          </text>
          <text
            x={34}
            y={4}
            textAnchor="end"
            fontFamily="Arial, sans-serif"
            fontSize={12}
            fontWeight={900}
            fill={row.col}
          >
            {row.val}
          </text>
          <line
            x1={-38}
            y1={10}
            x2={38}
            y2={10}
            stroke="#e2e8f0"
            strokeWidth={1.5}
          />
        </g>
      ))}

      {/* Ringkasan sisa */}
      <rect x={-40} y={36} width={80} height={16} rx={8} fill="#fef2f2" />
      <text
        x={0}
        y={47.5}
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize={9.5}
        fontWeight={900}
        fill="#b91c1c"
      >
        SISA: 4 / 12!
      </text>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Hero Prop 3: PINTU KAMAR BUDI (terbuka mulus saat Emak memeriksanya di Part 4b!)
// ---------------------------------------------------------------------------

const PintuKamarBudiProp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly openAmt: number;
}> = ({ x, y, openAmt }) => {
  // Door swings smoothly inward/sideways revealing Budi's room
  const leafScaleX = 1 - openAmt * 0.72;
  const leafSkewY = openAmt * 10;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Kusen pintu kayu */}
      <rect
        x={-54}
        y={-268}
        width={108}
        height={268}
        rx={4}
        fill="#78350f"
        stroke="#451a03"
        strokeWidth={3}
      />
      {/* Bukaan dalam kamar saat pintu terbuka */}
      <rect x={-44} y={-258} width={88} height={258} fill="#dbeafe" />

      {/* Plakat Nama Kamar di atas kusen pintu (selalu terbaca jelas!) */}
      <g transform="translate(0, -290)">
        <rect
          x={-62}
          y={-15}
          width={124}
          height={28}
          rx={14}
          fill="#eff6ff"
          stroke="#1d4ed8"
          strokeWidth={2.6}
        />
        <text
          x={0}
          y={4}
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize={12.5}
          fontWeight={900}
          fill="#1e3a8a"
        >
          KAMAR BUDI
        </text>
      </g>

      {/* Daun Pintu Kayu (berengsel di sisi kiri x=-44) */}
      <g
        transform={`translate(-44, 0) scale(${leafScaleX.toFixed(
          3
        )}, 1) skewY(${leafSkewY.toFixed(2)})`}
      >
        <rect
          x={0}
          y={-258}
          width={88}
          height={258}
          rx={2}
          fill="#b45309"
          stroke="#78350f"
          strokeWidth={2.8}
        />
        {/* Panel kayu pintu */}
        <rect
          x={12}
          y={-236}
          width={64}
          height={92}
          rx={4}
          fill="#d97706"
          stroke="#92400e"
          strokeWidth={2}
        />
        <rect
          x={12}
          y={-120}
          width={64}
          height={96}
          rx={4}
          fill="#d97706"
          stroke="#92400e"
          strokeWidth={2}
        />
        {/* Stiker bintang kecil khas kamar Budi */}
        <circle cx={44} cy={-190} r={12} fill="#fef08a" stroke="#ca8a04" strokeWidth={2} />
        <text
          x={44}
          y={-185.5}
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize={13}
          fontWeight={900}
          fill="#b45309"
        >
          ★
        </text>
        {/* Gagang pintu kuningan */}
        <circle
          cx={74}
          cy={-124}
          r={6.5}
          fill="#facc15"
          stroke="#854d0e"
          strokeWidth={2}
        />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Hero Prop 4: MEJA KAMAR BUDI + GELAS BEKAS MI INSTAN BERISI 8 SENDOK BERBARIS RAPI!
// ---------------------------------------------------------------------------

const MejaGelasMiInstanProp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly highlightAmt: number;
  readonly spoonsInCupAmt: number;
  readonly t: number;
}> = ({ x, y, highlightAmt, spoonsInCupAmt, t }) => {
  const pulseRing = 1 + Math.sin(t * 7.2) * 0.07;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Bayangan lembut meja di lantai */}
      <ellipse cx={0} cy={6} rx={92} ry={12} fill="rgba(15, 23, 42, 0.22)" />

      {/* Kaki meja belajar kiri & kanan (rongga tengah LEBAR dan TERBUKA JELAS!) */}
      <rect
        x={-80}
        y={-136}
        width={16}
        height={136}
        rx={3}
        fill="#92400e"
        stroke="#451a03"
        strokeWidth={2.2}
      />
      <rect
        x={64}
        y={-136}
        width={16}
        height={136}
        rx={3}
        fill="#92400e"
        stroke="#451a03"
        strokeWidth={2.2}
      />
      {/* Papan atas meja belajar Budi */}
      <rect
        x={-90}
        y={-148}
        width={180}
        height={18}
        rx={4}
        fill="#d97706"
        stroke="#78350f"
        strokeWidth={2.6}
      />

      {/* Detail rapi di atas meja: buku tulis + lampu belajar kecil */}
      <g transform="translate(-44, -148)">
        <rect
          x={-26}
          y={-10}
          width={52}
          height={10}
          rx={2}
          fill="#2563eb"
          stroke="#1e3a8a"
          strokeWidth={1.8}
        />
        <line x1={-22} y1={-5} x2={22} y2={-5} stroke="#dbeafe" strokeWidth={2} />
      </g>
      <g transform="translate(52, -148)">
        <rect x={-12} y={-6} width={24} height={6} rx={3} fill="#334155" />
        <path
          d="M 0 -6 L 4 -38 L -10 -50"
          fill="none"
          stroke="#475569"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <polygon
          points="-22,-44 -4,-58 6,-44"
          fill="#facc15"
          stroke="#a16207"
          strokeWidth={2}
        />
      </g>

      {/* ================================================================ */}
      {/* BAWAH MEJA: GELAS BEKAS MI INSTAN + 8 SENDOK BERBARIS RAPI!      */}
      {/* ================================================================ */}
      <g transform="translate(0, -4)">
        {/* Sorotan emas lembut di bawah meja saat Emak mengungkap punchline (Part 6) */}
        {highlightAmt > 0.04 && (
          <g opacity={highlightAmt} transform={`translate(0, -46) scale(${pulseRing.toFixed(3)})`}>
            <circle cx={0} cy={0} r={66} fill="#fef08a" opacity={0.36} />
            <circle
              cx={0}
              cy={0}
              r={58}
              fill="none"
              stroke="#dc2626"
              strokeWidth={3.6}
              strokeDasharray="9 5"
            />
          </g>
        )}

        {/* 8 SENDOK HILANG BERBARIS RAPI DI DALAM GELAS BEKAS MI INSTAN! */}
        {spoonsInCupAmt > 0.04 && (
          <g opacity={spoonsInCupAmt} transform="translate(0, -46)">
            {[-25, -18, -11, -4, 4, 11, 18, 25].map((sx, idx) => {
              const tilt = (idx - 3.5) * 3.8;
              return (
                <g
                  key={`cup-sp-${idx}`}
                  transform={`translate(${sx}, 0) rotate(${tilt.toFixed(1)})`}
                >
                  {/* Gagang sendok masuk ke gelas */}
                  <rect
                    x={-1.8}
                    y={-28}
                    width={3.6}
                    height={38}
                    rx={1.8}
                    fill="#cbd5e1"
                    stroke="#334155"
                    strokeWidth={1.2}
                  />
                  {/* Kepala sendok perak berkilau rapi */}
                  <ellipse
                    cx={0}
                    cy={-34}
                    rx={4.6}
                    ry={8.6}
                    fill="#f8fafc"
                    stroke="#334155"
                    strokeWidth={1.4}
                  />
                  <ellipse
                    cx={-1.3}
                    cy={-36}
                    rx={1.4}
                    ry={3.5}
                    fill="#ffffff"
                    opacity={0.95}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Badan GELAS BEKAS MI INSTAN (merah-kuning khas, sangat jelas terbaca!) */}
        <polygon
          points="-34,-54 34,-54 25,0 -25,0"
          fill="#fef08a"
          stroke="#b91c1c"
          strokeWidth={2.8}
        />
        {/* Pita merah tengah gelas mi instan */}
        <polygon
          points="-32,-42 32,-42 29,-16 -29,-16"
          fill="#dc2626"
        />
        {/* Bibir gelas atas */}
        <rect
          x={-37}
          y={-59}
          width={74}
          height={8}
          rx={4}
          fill="#ffffff"
          stroke="#b91c1c"
          strokeWidth={2.2}
        />
        {/* Tutup foil gelas mi instan sedikit terlipat ke samping kanan */}
        <path
          d="M 32 -56 Q 48 -64, 52 -46 Q 40 -46, 33 -52 Z"
          fill="#fde68a"
          stroke="#b45309"
          strokeWidth={1.8}
        />
        {/* Teks MI INSTAN terbaca di badan gelas */}
        <text
          x={0}
          y={-25}
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize={10.5}
          fontWeight={900}
          fill="#fef9c3"
          letterSpacing={0.5}
        >
          MI INSTAN
        </text>
      </g>

      {/* Lencana Punchline "8 SENDOK HILANG!" di atas meja saat Part 6 (tidak tutupi wajah atau sendok!) */}
      {highlightAmt > 0.04 && (
        <g opacity={highlightAmt} transform="translate(0, -186)">
          <rect
            x={-78}
            y={-15}
            width={156}
            height={28}
            rx={14}
            fill="#fef2f2"
            stroke="#dc2626"
            strokeWidth={2.8}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={12.5}
            fontWeight={900}
            fill="#b91c1c"
          >
            8 SENDOK HILANG!
          </text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Background Stage Architecture: DAPUR -> RUANG TAMU & TERAS -> KAMAR BUDI
// Dengan bukaan jendela transparan (fillRule="evenodd") agar L1/L2 parallax nyata!
// ---------------------------------------------------------------------------

const RumahInteriorProps: React.FC<{
  readonly t: number;
  readonly showNihilBadge: number;
}> = ({ t, showNihilBadge }) => {
  const baseY = FLOOR_BASE_Y - 10;
  const bobNihil = Math.sin(t * 4.2) * 3;

  return (
    <g>
      {/* ================================================================ */}
      {/* ZONA 1: DINDING DAPUR (-320 .. DAPUR_WALL_END_X) + Jendela Dapur */}
      {/* ================================================================ */}
      <path
        fillRule="evenodd"
        d={`M -320 ${baseY - 430} H ${DAPUR_WALL_END_X} V ${baseY} H -320 Z M 136 ${
          baseY - 360
        } H 254 V ${baseY - 242} H 136 Z`}
        fill="#fef9c3"
        stroke="#ca8a04"
        strokeWidth={2.5}
      />
      {/* Keramik dinding dapur bagian bawah */}
      <rect
        x={-320}
        y={baseY - 160}
        width={DAPUR_WALL_END_X + 320}
        height={160}
        fill="#ecfdf5"
        opacity={0.85}
      />
      {/* Garis nat keramik dapur */}
      {Array.from({ length: 14 }, (_, i) => (
        <line
          key={`kt-${i}`}
          x1={-280 + i * 44}
          y1={baseY - 160}
          x2={-280 + i * 44}
          y2={baseY}
          stroke="#a7f3d0"
          strokeWidth={1.5}
        />
      ))}
      <line
        x1={-320}
        y1={baseY - 160}
        x2={DAPUR_WALL_END_X}
        y2={baseY - 160}
        stroke="#10b981"
        strokeWidth={4}
      />

      {/* Kusen Jendela Dapur (L1 & L2 terlihat nyata di balik kaca!) */}
      <g>
        <rect
          x={136}
          y={baseY - 360}
          width={118}
          height={118}
          fill="#bae6fd"
          fillOpacity={0.18}
          stroke="#92400e"
          strokeWidth={7}
        />
        <line
          x1={195}
          y1={baseY - 360}
          x2={195}
          y2={baseY - 242}
          stroke="#92400e"
          strokeWidth={4}
        />
        <line
          x1={136}
          y1={baseY - 301}
          x2={254}
          y2={baseY - 301}
          stroke="#92400e"
          strokeWidth={4}
        />
      </g>

      {/* ================================================================ */}
      {/* ZONA 2: RUANG TAMU & JENDELA TERAS (DAPUR_WALL_END_X .. 636)     */}
      {/* ================================================================ */}
      <path
        fillRule="evenodd"
        d={`M ${DAPUR_WALL_END_X} ${baseY - 430} H 636 V ${baseY} H ${DAPUR_WALL_END_X} Z M 374 ${
          baseY - 368
        } H 566 V ${baseY - 140} H 374 Z`}
        fill="#ffedd5"
        stroke="#ea580c"
        strokeWidth={2.5}
      />
      {/* Kolom lengkung pemisah Dapur -> Ruang Tamu */}
      <rect
        x={DAPUR_WALL_END_X - 10}
        y={baseY - 430}
        width={20}
        height={430}
        fill="#fed7aa"
        stroke="#b45309"
        strokeWidth={2.2}
      />
      {/* Kusen Jendela Besar Menghadap Teras (L1/L2 taman teras tampak jelas!) */}
      <g>
        <rect
          x={374}
          y={baseY - 368}
          width={192}
          height={228}
          fill="#fef08a"
          fillOpacity={0.12}
          stroke="#92400e"
          strokeWidth={8}
        />
        <line
          x1={470}
          y1={baseY - 368}
          x2={470}
          y2={baseY - 140}
          stroke="#92400e"
          strokeWidth={5}
        />
        {/* Pagar balkon/teras mini tampak di luar jendela */}
        <line
          x1={378}
          y1={baseY - 178}
          x2={562}
          y2={baseY - 178}
          stroke="#78350f"
          strokeWidth={4}
          opacity={0.7}
        />
        {/* Plakat halus RUANG TAMU & TERAS */}
        <g transform={`translate(470, ${baseY - 392})`}>
          <rect
            x={-84}
            y={-13}
            width={168}
            height={24}
            rx={12}
            fill="#fffbeb"
            stroke="#d97706"
            strokeWidth={2}
          />
          <text
            x={0}
            y={3}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={10.5}
            fontWeight={900}
            fill="#92400e"
          >
            RUANG TAMU • TERAS
          </text>
        </g>
      </g>

      {/* Sofa Ruang Tamu */}
      <g transform={`translate(${SOFA_TAMU_X}, ${baseY})`}>
        <rect
          x={-68}
          y={-86}
          width={136}
          height={48}
          rx={10}
          fill="#0f766e"
          stroke="#115e59"
          strokeWidth={2.5}
        />
        <rect
          x={-74}
          y={-52}
          width={148}
          height={40}
          rx={8}
          fill="#14b8a6"
          stroke="#115e59"
          strokeWidth={2.5}
        />
        {/* Bantal sofa hangat */}
        <rect
          x={-48}
          y={-78}
          width={32}
          height={26}
          rx={6}
          fill="#fde047"
          stroke="#ca8a04"
          strokeWidth={1.8}
        />
        <rect
          x={16}
          y={-78}
          width={32}
          height={26}
          rx={6}
          fill="#fb923c"
          stroke="#c2410c"
          strokeWidth={1.8}
        />
        {/* Kaki kayu sofa */}
        <rect x={-64} y={-12} width={10} height={14} rx={2} fill="#78350f" />
        <rect x={54} y={-12} width={10} height={14} rx={2} fill="#78350f" />
      </g>

      {/* Meja Tamu Kecil */}
      <g transform={`translate(${MEJA_TAMU_X}, ${baseY})`}>
        <rect x={-34} y={-38} width={68} height={10} rx={3} fill="#b45309" stroke="#78350f" strokeWidth={2} />
        <rect x={-28} y={-28} width={8} height={28} fill="#78350f" />
        <rect x={20} y={-28} width={8} height={28} fill="#78350f" />
        {/* Toples camilan kecil di atas meja tamu */}
        <rect x={-10} y={-56} width={20} height={18} rx={4} fill="#fef3c7" stroke="#d97706" strokeWidth={1.8} />
        <rect x={-12} y={-60} width={24} height={6} rx={2} fill="#dc2626" />
      </g>

      {/* Lencana Pemeriksaan "CEK SUDUT: NIHIL!" saat Parts 4a */}
      {showNihilBadge > 0.04 && (
        <g
          opacity={showNihilBadge}
          transform={`translate(468, ${(baseY - 122 + bobNihil).toFixed(1)})`}
        >
          <rect
            x={-72}
            y={-15}
            width={144}
            height={28}
            rx={14}
            fill="#0f172a"
            stroke="#facc15"
            strokeWidth={2.4}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={11.5}
            fontWeight={900}
            fill="#fef08a"
          >
            CEK SUDUT: NIHIL!
          </text>
        </g>
      )}

      {/* ================================================================ */}
      {/* ZONA 3: KAMAR BUDI (636 .. 1380) + Jendela Kamar                 */}
      {/* ================================================================ */}
      <path
        fillRule="evenodd"
        d={`M 636 ${baseY - 430} H 1380 V ${baseY} H 636 Z M 844 ${
          baseY - 362
        } H 992 V ${baseY - 246} H 844 Z`}
        fill="#dbeafe"
        stroke="#3b82f6"
        strokeWidth={2.5}
      />
      {/* Lis bawah dinding kamar Budi */}
      <rect
        x={636}
        y={baseY - 12}
        width={744}
        height={12}
        fill="#1e40af"
        opacity={0.35}
      />

      {/* Kusen Jendela Kamar Budi (L1 & L2 parallax tampak di luar!) */}
      <g>
        <rect
          x={844}
          y={baseY - 362}
          width={148}
          height={116}
          fill="#e0f2fe"
          fillOpacity={0.16}
          stroke="#1d4ed8"
          strokeWidth={7}
        />
        <line
          x1={918}
          y1={baseY - 362}
          x2={918}
          y2={baseY - 246}
          stroke="#1d4ed8"
          strokeWidth={4}
        />
        <line
          x1={844}
          y1={baseY - 304}
          x2={992}
          y2={baseY - 304}
          stroke="#1d4ed8"
          strokeWidth={4}
        />
      </g>

      {/* Poster bola / komik kecil di dinding kamar Budi */}
      <g transform={`translate(766, ${baseY - 294})`}>
        <rect
          x={-30}
          y={-36}
          width={60}
          height={72}
          rx={4}
          fill="#fef08a"
          stroke="#1e3a8a"
          strokeWidth={2.5}
        />
        <circle cx={0} cy={-4} r={16} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
        <polygon points="0,-13 8,-6 5,5 -5,5 -8,-6" fill="#0f172a" />
      </g>

      {/* Ujung ranjang kamar Budi di sisi kanan jauh (x=1080) */}
      <g transform={`translate(1090, ${baseY})`}>
        <rect x={-70} y={-74} width={140} height={58} rx={8} fill="#60a5fa" stroke="#1d4ed8" strokeWidth={2.5} />
        <rect x={-64} y={-88} width={44} height={20} rx={8} fill="#ffffff" stroke="#94a3b8" strokeWidth={2} />
        <rect x={-72} y={-106} width={14} height={106} rx={3} fill="#78350f" />
        <rect x={58} y={-84} width={14} height={84} rx={3} fill="#78350f" />
      </g>

      {/* Garis plafon atas rumah yang menyatu rapi */}
      <rect
        x={-340}
        y={baseY - 442}
        width={1760}
        height={16}
        fill="#92400e"
        stroke="#451a03"
        strokeWidth={2}
      />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Dialog Bubbles (WAJIB tiap dialog — teks PERSIS sama dengan naskah.txt!)
// ---------------------------------------------------------------------------

type Speaker = "BUDI" | "EMAK" | "NARASI";

interface DialogSeg {
  readonly who: Speaker;
  readonly start: number;
  readonly end: number;
  readonly chunks: ReadonlyArray<string>;
}

const DIALOG: ReadonlyArray<DialogSeg> = [
  {
    who: "NARASI",
    start: 0.0,
    end: 8.4,
    chunks: [
      "Sebulan ini, sendok makan di rak dapur menyusut dari selusin tinggal empat.",
      "Anehnya, tidak ada yang mengaku mengambil.",
    ],
  },
  {
    who: "BUDI",
    start: 9.2,
    end: 14.8,
    chunks: [
      "Mak, pasti ada pencuri paling aneh sedunia yang cuma mengincar alat makan!",
      "Budi bikin daftar absen sendok tiap habis makan!",
    ],
  },
  {
    who: "EMAK",
    start: 15.6,
    end: 21.6,
    chunks: [
      "Emak juga curiga, Bud.",
      "Ayo adakan pemeriksaan mendadak ke seluruh sudut rumah!",
    ],
  },
  {
    who: "NARASI",
    start: 22.4,
    end: 31.4,
    chunks: [
      "Mereka memeriksa ruang tamu sampai teras.",
      "Semua sudut dicek, tetap nihil.",
      "Lalu Emak melangkah dan membuka pintu kamar Budi.",
    ],
  },
  {
    who: "BUDI",
    start: 32.2,
    end: 37.8,
    chunks: [
      "Eh Mak, kamar Budi tidak usah diperiksa!",
      "Pencuri sendok mana mungkin sembunyi di sini!",
    ],
  },
  {
    who: "EMAK",
    start: 38.6,
    end: 46.2,
    chunks: [
      "Lihat bawah mejamu itu, Bud!",
      "Delapan sendok hilang berbaris rapi di dalam gelas bekas mi instan!",
      "Ternyata pencurinya ya kamu sendiri!",
    ],
  },
  {
    who: "NARASI",
    start: 47.0,
    end: 55.2,
    chunks: [
      "Budi nyengir malu lalu membawa semua sendok ke dapur.",
      "Di rumah kalian, sendok makan biasanya paling sering menghilang dan akhirnya ditemukan di kamar siapa?",
      "Besok: Sosok Berhelm di Depan Gang Setiap Malam.",
    ],
  },
];

const SPEAKER_STYLE: Record<Speaker, { chip: string; border: string }> = {
  BUDI: { chip: "#dc2626", border: "#dc2626" },
  EMAK: { chip: "#7c3aed", border: "#7c3aed" },
  NARASI: { chip: "#1e3a5f", border: "#d9a441" },
};

const DialogBubble: React.FC<{
  readonly t: number;
  readonly budiHead: { x: number; y: number };
  readonly emakHead: { x: number; y: number };
}> = ({ t, budiHead, emakHead }) => {
  if (t >= END_CARD_START) return null;
  const seg = DIALOG.find((s) => t >= s.start && t < s.end);
  if (!seg) return null;
  const totalChars = seg.chunks.reduce((a, c) => a + c.length, 0);
  let acc = seg.start;
  let chunk = seg.chunks[seg.chunks.length - 1];
  let cStart = seg.start;
  let cEnd = seg.end;
  for (const c of seg.chunks) {
    const dur = ((seg.end - seg.start) * c.length) / totalChars;
    if (t >= acc && t < acc + dur) {
      chunk = c;
      cStart = acc;
      cEnd = acc + dur;
      break;
    }
    acc += dur;
  }
  const pop = smoothstep(cStart, cStart + 0.18, t);
  const fade = 1 - smoothstep(cEnd - 0.15, cEnd, t);
  const op = Math.min(pop, fade);
  if (op <= 0.01) return null;
  const scale = 0.82 + 0.18 * pop;
  const lines = Math.max(1, Math.ceil(chunk.length / 26));
  const W = 540;
  const H = lines * 43 + 64;
  const head =
    seg.who === "BUDI" ? budiHead : seg.who === "EMAK" ? emakHead : null;
  const centerX = head
    ? clamp(head.x, W / 2 + 20, SCENE_W - W / 2 - 20)
    : CX;
  const left = centerX - W / 2;
  let top = head ? head.y - H - 118 : 64;
  top = clamp(top, 44, 720);
  const tailBaseX = head ? clamp(head.x, left + 60, left + W - 60) : centerX;
  const st = SPEAKER_STYLE[seg.who];

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: op }}>
      <svg
        width={SCENE_W}
        height={SCENE_H}
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        style={{ position: "absolute", inset: 0 }}
      >
        {head && (
          <polygon
            points={`${tailBaseX - 22},${top + H - 4} ${tailBaseX + 22},${
              top + H - 4
            } ${clamp(head.x, 30, SCENE_W - 30)},${head.y - 8}`}
            fill="#fffdf5"
            stroke={st.border}
            strokeWidth={4}
            strokeLinejoin="round"
          />
        )}
        {head && (
          <rect
            x={tailBaseX - 24}
            y={top + H - 12}
            width={48}
            height={10}
            fill="#fffdf5"
          />
        )}
      </svg>
      <div
        style={{
          position: "absolute",
          left,
          top,
          width: W,
          boxSizing: "border-box",
          backgroundColor:
            seg.who === "NARASI" ? "rgba(255,248,225,0.97)" : "#fffdf5",
          border: `4px solid ${st.border}`,
          borderRadius: 28,
          padding: "30px 30px 22px",
          transform: `scale(${scale})`,
          transformOrigin: head ? `${tailBaseX - left}px ${H}px` : "50% 0%",
          boxShadow: "0 10px 28px rgba(0,0,0,0.45)",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -18,
            left: 26,
            backgroundColor: st.chip,
            color: "#fff",
            fontSize: 24,
            fontWeight: 900,
            letterSpacing: 2,
            padding: "4px 18px",
            borderRadius: 999,
          }}
        >
          {seg.who}
        </div>
        <div
          style={{
            color: "#1c2430",
            fontSize: 35,
            fontWeight: 700,
            lineHeight: 1.23,
            textAlign: "center",
            fontStyle: seg.who === "NARASI" ? "italic" : "normal",
          }}
        >
          {chunk}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Main Composition: KomediSendok (Sketsa #53)
// ---------------------------------------------------------------------------

export const KomediSendok: React.FC<{ offset?: number }> = ({ offset = 0 }) => {
  const frame = useCurrentFrame() + offset;
  const tReal = frame / FPS;

  // Struktur RB/OB warp pola #52 — OB identik pola #52, RB awal = OB; Muse akan menggeser RB & SENDOK_TOTAL setelah TTS selesai
  const OB = [
    0.0, 8.4, 9.2, 14.8, 15.6, 21.6, 22.4, 31.4, 32.2, 37.8, 38.6, 46.2, 47.0,
    55.2, 57.0,
  ];
  const RB = [0.0, 7.96, 8.76, 16.48, 17.28, 22.12, 22.92, 30.92, 31.72, 36.96, 37.76, 45.84, 46.64, 60.4, 62.15];
  let t = OB[OB.length - 1];
  for (let i = 0; i < RB.length - 1; i++) {
    if (tReal <= RB[i + 1]) {
      t =
        OB[i] +
        ((OB[i + 1] - OB[i]) * (tReal - RB[i])) / (RB[i + 1] - RB[i]);
      break;
    }
  }
  const K = 57.0 / 39.0;
  const ct = t / K; // choreo time for continuous camera tracks

  // =========================================================================
  // 1. CONTINUOUS CAMERA CHOREOGRAPHY (NO HARD CUTS)
  //    Part 1 (ct 0..5.7): Dapur — Rak Sendok (12->4), Emak & Budi heran
  //    Part 2 (ct 6.3..10.1): Push-in halus ke Dapur — Budi + Papan Daftar Absen Sendok
  //    Part 3 (ct 10.7..14.8): Pan lembut ke kanan — Emak ajak pemeriksaan mendadak
  //    Part 4a (ct 15.3..18.7): Pan mulus melintasi Ruang Tamu & Teras (cek sudut: nihil!)
  //    Part 4b (ct 18.7..21.5): Pan lanjut ke Pintu Kamar Budi yang terbuka + Kamar Budi
  //    Part 5 (ct 22.0..25.9): Bingkai Kamar Budi — Emak, Budi panik, meja & gelas mi instan di belakang!
  //    Part 6 (ct 26.4..31.6): Bingkai punchline — Emak menunjuk bawah meja (8 sendok di gelas mi instan!)
  //    Part 7 (ct 32.2..39.0): Pan hangat kembali ke Dapur — Budi nyengir malu mengembalikan sendok (12/12 ✓)
  // =========================================================================

  const camZoom = sampleTrack(ct, [
    [0.0, 0.9],
    [5.8, 0.92],
    [10.2, 0.92],
    [15.0, 0.9],
    [18.8, 0.88],
    [22.4, 0.9],
    [26.4, 0.86],
    [32.2, 0.88],
    [36.5, 0.9],
    [39.0, 0.89],
  ]);

  const camX = sampleTrack(ct, [
    [0.0, -258], // Part 1: Dapur (wxCenter ~188: Rak 68, Emak 148, Budi 306)
    [5.8, -252], // Part 2: Dapur + Daftar Absen Sendok (224)
    [10.8, -162], // Part 3: Emak (204) & Budi (336) mulai bergerak
    [15.4, 178], // Part 4a: Ruang Tamu & Teras (wxCenter ~478)
    [18.8, 498], // Part 4b: Pintu Kamar Budi (650) terbuka
    [22.4, 588], // Part 5: Emak (638), Budi panik (754), Meja (918)
    [26.6, 624], // Part 6: Punchline Emak (682), Budi (782), Meja + Gelas Mi Instan 8 Sendok (918)
    [32.2, 592], // Awal Part 7: Budi mengambil 8 sendok
    [36.6, -238], // Akhir Part 7: Kembali ke Rak Dapur (12/12 ✓)
    [39.0, -242],
  ]);

  const camY = sampleTrack(ct, [
    [0.0, 148],
    [6.8, 152],
    [15.6, 148],
    [22.4, 148],
    [28.5, 145],
    [39.0, 144],
  ]);

  // Subtle Dolly-zoom Vertigo divergence during bedroom reveal & punchline
  const vertigo =
    smoothstep(18.5, 22.0, ct) * (1 - smoothstep(27.0, 30.8, ct)) * 0.22;

  // Gentle Orbital parallax sweep in Parts 2-3
  const orbitPhase = interpolate(ct, [6.2, 12.2], [0, Math.PI * 2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });
  const orbitEnvelope =
    smoothstep(6.2, 7.2, ct) * (1 - smoothstep(11.2, 12.2, ct));
  const orbitShift = Math.sin(orbitPhase) * orbitEnvelope * 0.24;

  // =========================================================================
  // 2. WARM SUNNY DAYTIME LIGHTING (SIANG CERAH RUMAH HANGAT)
  // =========================================================================

  const bokehAmt =
    smoothstep(25.8, 27.6, ct) * (1 - smoothstep(34.5, 37.0, ct)) * 0.48;

  const skyTop = "#0284c7";
  const skyMid = "#38bdf8";
  const skyBot = "#fef3c7";

  // =========================================================================
  // 3. PROPS, BUDI & EMAK ACTING STATES
  // =========================================================================

  const showRakMystery =
    smoothstep(0.8, 1.4, t) * (1 - smoothstep(14.8, 15.4, t));
  const rakRestoredAmt = smoothstep(52.0, 53.0, t);

  const showAbsenPanel =
    smoothstep(9.0, 9.6, t) * (1 - smoothstep(14.8, 15.4, t));
  const showNihilBadge =
    smoothstep(24.0, 24.6, t) * (1 - smoothstep(28.0, 28.6, t));

  // Pintu kamar Budi tertutup lalu terbuka mulus di Part 4b (t=28.2..30.6)
  const doorOpenAmt = smoothstep(28.2, 30.6, t);

  // Gelas mi instan berisi 8 sendok disorot di Part 6, lalu Budi ambil di Part 7 (t=47.4..48.2)
  const deskHighlightAmt =
    smoothstep(38.6, 39.4, t) * (1 - smoothstep(46.6, 47.2, t));
  const spoonsInCupAmt = 1 - smoothstep(47.4, 48.2, t);

  // Budi kinematics & acting
  const budiX = sampleTrack(t, BUDI_X_KEYS);
  const budiXPrev = sampleTrack(t - 0.06, BUDI_X_KEYS);
  const budiVx = (budiX - budiXPrev) / 0.06;
  const budiWalkAct = clamp(Math.abs(budiVx) / 72, 0, 1);
  const budiY = floorYAt(budiX) + 8;

  const emakX = sampleTrack(t, EMAK_SPEC.xKeys);

  // Budi menghadap kiri (-1) di Dapur (Parts 1-3), kanan (+1) saat jalan pemeriksaan (Part 4),
  // kiri (-1) ke Emak saat panik (Part 5), kanan (+1) kaget melihat bawah mejanya (Part 6),
  // lalu kiri (-1) jalan balik mengembalikan sendok ke dapur (Part 7)!
  const budiFacing: 1 | -1 =
    t < 21.8
      ? -1
      : t < 29.8
      ? 1
      : t < 39.4
      ? -1
      : t < 48.2
      ? 1
      : -1;

  const budiConfused =
    smoothstep(1.8, 2.6, t) * (1 - smoothstep(8.6, 9.1, t)) * 0.92;
  const budiHoldClipboard =
    smoothstep(9.1, 9.7, t) * (1 - smoothstep(22.0, 22.6, t));
  const budiPanic =
    smoothstep(32.0, 32.6, t) * (1 - smoothstep(38.0, 38.6, t));
  const budiCarrySpoons =
    smoothstep(47.8, 48.4, t) * (1 - smoothstep(52.2, 52.8, t));
  const budiBlush = smoothstep(39.6, 40.6, t);

  const budiLean = budiPanic * 0.18 + budiHoldClipboard * 0.12;

  const budiSmile = sampleTrack(t, [
    [0.0, 0.2],
    [15.6, 0.35],
    [32.2, 0.15],
    [40.0, 0.22],
    [47.0, 0.92], // Nyengir malu di penutup
    [CHOREO_TOTAL_SEC, 0.94],
  ]);

  // Emak memegang kaca pembesar saat pemeriksaan (Parts 3-4a) & menunjuk bawah meja (Part 6)
  const emakInspect =
    smoothstep(16.0, 16.6, t) * (1 - smoothstep(28.0, 28.6, t));
  const emakPointDesk =
    smoothstep(38.6, 39.2, t) * (1 - smoothstep(46.2, 46.8, t));

  // =========================================================================
  // 4. 5-LAYER 2.5D PARALLAX & DIFFERENTIAL DOLLY-ZOOM TRANSFORMS
  // =========================================================================

  const dz = camZoom - 1.0;

  // L1: Far sunny daytime sky, clouds & distant treeline (parallax 0.15, blur 1.2px)
  const sc1 = clamp(1.04 + dz * 0.14 - vertigo * 0.1, 0.94, 1.22);
  const tx1 = -camX * 0.15 - orbitShift * 70;
  const ty1 = -camY * 0.15;

  // L2: Outdoor backyard garden, neighbor roofs & trees visible through windows (parallax 0.35, blur 1.0px -> 3.0px)
  const sc2 = clamp(1.02 + dz * 0.42 - vertigo * 0.4, 0.78, 1.32);
  const tx2 = -camX * 0.35 - orbitShift * 42;
  const ty2 = -camY * 0.35;
  const blur2 = 1.0 + bokehAmt * 2.0;

  // L3: Main sharp stage — Dapur, Ruang Tamu & Teras, Pintu & Kamar Budi (parallax 0.60, blur 0)
  const sc3 = camZoom;
  const tx3 = -camX * 0.6;
  const ty3 = -camY * 0.6;

  // L4: Mid-near indoor potted plants & drifting sunlight dust motes (parallax 1.0, blur 0.25px)
  const sc4 = clamp(1.0 + dz * 1.08 + vertigo * 0.18, 0.62, 2.35);
  const tx4 = -camX * 1.0 + orbitShift * 64;
  const ty4 = -camY * 1.0;

  // L5: Blurred foreground foliage & framing silhouettes (parallax 1.5 horiz, 0.55 vert, blur 3.5px)
  const sc5 = clamp(1.02 + dz * 0.82 + vertigo * 0.36, 0.68, 2.45);
  const tx5 = -camX * 1.5 + orbitShift * 124;
  const ty5 = -camY * 0.55;

  const makeLayerStyle = (
    tx: number,
    ty: number,
    sc: number,
    blurPx: number
  ): React.CSSProperties => ({
    transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(
      2
    )}px, 0) scale(${sc.toFixed(4)})`,
    transformOrigin: `${CX}px ${CY}px`,
    filter: blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
    willChange: "transform",
  });

  const endCardOp = smoothstep(END_CARD_START, END_CARD_START + 0.28, t);

  // =========================================================================
  // RENDER 5-LAYER CONTINUOUS 2.5D VECTOR WORLD
  // =========================================================================

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#38bdf8",
        overflow: "hidden",
      }}
    >
      {/* ================================================================= */}
      {/* L1: FAR SUNNY DAYTIME SKY, CLOUDS & DISTANT TREELINE (parallax .15)*/}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx1, ty1, sc1, 1.2)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="l1DaySky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="56%" stopColor={skyMid} />
              <stop offset="100%" stopColor={skyBot} />
            </linearGradient>
            <radialGradient id="l1SunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.96" />
              <stop offset="48%" stopColor="#fde047" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect
            x={-900}
            y={-900}
            width={3200}
            height={3100}
            fill="url(#l1DaySky)"
          />

          {/* Warm morning/afternoon sun outside the windows */}
          <g transform="translate(520, 420)">
            <circle cx={0} cy={0} r={175} fill="url(#l1SunGlow)" />
            <circle cx={0} cy={0} r={42} fill="#fef08a" />
          </g>

          {/* Drifting bright clouds */}
          <g opacity={0.78}>
            <ellipse
              cx={140 + t * 1.6}
              cy={510}
              rx={120}
              ry={22}
              fill="#ffffff"
            />
            <ellipse
              cx={540 - t * 1.1}
              cy={470}
              rx={140}
              ry={24}
              fill="#f8fafc"
            />
            <ellipse
              cx={880 + t * 1.3}
              cy={520}
              rx={130}
              ry={20}
              fill="#ffffff"
            />
          </g>

          {/* Distant neighborhood trees visible through home windows */}
          {[-120, 120, 340, 560, 790, 1020].map((tx, idx) => (
            <g key={idx} transform={`translate(${tx}, 696)`}>
              <circle cx={0} cy={0} r={88} fill="#166534" opacity={0.58} />
              <circle cx={58} cy={14} r={72} fill="#15803d" opacity={0.52} />
            </g>
          ))}
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L2: OUTDOOR GARDEN, NEIGHBOR ROOFS & TREES (parallax 0.35)        */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx2, ty2, sc2, blur2)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <radialGradient id="l2BokehGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.85" />
              <stop offset="68%" stopColor="#fde047" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Swaying garden trees outside kitchen, teras & bedroom windows */}
          {[-60, 190, 410, 620, 860, 1080].map((tx, idx) => {
            const sway = Math.sin(t * 1.5 + idx * 1.3) * 4;
            return (
              <g key={idx} transform={`translate(${tx + sway}, 572)`}>
                <circle cx={0} cy={0} r={68} fill="#16a34a" opacity={0.82} />
                <circle cx={44} cy={14} r={54} fill="#15803d" opacity={0.82} />
              </g>
            );
          })}

          {/* Neighbor houses & yard wall visible through teras/bedroom windows */}
          {[220, 600, 960].map((hx, idx) => (
            <g key={`nh-${idx}`} transform={`translate(${hx}, 612)`}>
              <rect
                x={-84}
                y={0}
                width={168}
                height={150}
                fill={idx === 1 ? "#fef3c7" : "#fed7aa"}
                stroke="#b45309"
                strokeWidth={2.2}
              />
              <polygon points="-96,0 0,-54 96,0" fill="#c2410c" />
            </g>
          ))}

          {/* Yard greenery strip */}
          <rect x={-700} y={696} width={2800} height={240} fill="#86efac" opacity={0.68} />

          {/* Soft golden bokeh orbs during punchline */}
          {bokehAmt > 0.02 && (
            <g opacity={bokehAmt}>
              {BOKEH_ORBS.map((orb, idx) => {
                const driftY = Math.sin(t * 0.85 + orb.ph) * 9;
                const driftX = Math.cos(t * 0.65 + orb.ph) * 7;
                const pulse = 0.86 + 0.14 * Math.sin(t * 2.4 + orb.ph);
                return (
                  <circle
                    key={idx}
                    cx={orb.x + driftX}
                    cy={orb.y + driftY}
                    r={orb.r * pulse}
                    fill="url(#l2BokehGrad)"
                    opacity={orb.op}
                  />
                );
              })}
            </g>
          )}
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L3: MAIN SHARP STAGE — DAPUR, RUANG TAMU & KAMAR BUDI (parallax.6)*/}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx3, ty3, sc3, 0)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <radialGradient id="l3WarmFloorAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.28" />
              <stop offset="65%" stopColor="#fde68a" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="l3BokehSoft" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.6" />
              <stop offset="65%" stopColor="#fde68a" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Dapur Ceramic Floor (x < DAPUR_WALL_END_X) */}
          <rect
            x={-900}
            y={FLOOR_BASE_Y - 22}
            width={DAPUR_WALL_END_X + 900}
            height={1400}
            fill="#f1f5f9"
          />
          {Array.from({ length: 14 }, (_, col) =>
            Array.from({ length: 6 }, (_, row) => {
              if ((col + row) % 2 !== 0) return null;
              return (
                <rect
                  key={`kit-tile-${col}-${row}`}
                  x={-340 + col * 48}
                  y={FLOOR_BASE_Y - 22 + row * 40}
                  width={48}
                  height={40}
                  fill="#dbeafe"
                  opacity={0.55}
                />
              );
            })
          )}

          {/* Ruang Tamu Warm Tile Floor (DAPUR_WALL_END_X .. 636) */}
          <rect
            x={DAPUR_WALL_END_X}
            y={FLOOR_BASE_Y - 22}
            width={636 - DAPUR_WALL_END_X}
            height={1400}
            fill="#fef3c7"
          />
          {/* Karpet ruang tamu */}
          <ellipse
            cx={468}
            cy={FLOOR_BASE_Y + 34}
            rx={116}
            ry={24}
            fill="#fdba74"
            stroke="#ea580c"
            strokeWidth={2}
            opacity={0.75}
          />

          {/* Kamar Budi Wooden Floor (x >= 636) */}
          <rect
            x={636}
            y={FLOOR_BASE_Y - 22}
            width={1400}
            height={1400}
            fill="#fde68a"
          />
          {Array.from({ length: 12 }, (_, row) => (
            <line
              key={`wood-${row}`}
              x1={636}
              y1={FLOOR_BASE_Y - 12 + row * 28}
              x2={1700}
              y2={FLOOR_BASE_Y - 12 + row * 28}
              stroke="#d97706"
              strokeWidth={1.4}
              opacity={0.35}
            />
          ))}

          {/* Interior Walls, Transparent Windows & Living Room / Bedroom Furniture */}
          <RumahInteriorProps t={t} showNihilBadge={showNihilBadge} />

          {/* Warm indoor sunlight aura */}
          <ellipse
            cx={470}
            cy={FLOOR_BASE_Y + 18}
            rx={440}
            ry={124}
            fill="url(#l3WarmFloorAura)"
            opacity={0.85}
          />

          {/* Hero Prop 1: Rak Dapur + Tempat Sendok Makan (12 -> 4 -> 12/12 ✓) */}
          <RakDapurSendokProp
            x={RAK_SENDOK_X}
            y={FLOOR_BASE_Y - 2}
            t={t}
            restoredAmt={rakRestoredAmt}
            showMystery={showRakMystery}
          />

          {/* Hero Prop 2: Papan Daftar Absen Sendok (muncul bersih di Part 2-3, tidak tutupi wajah!) */}
          <PapanAbsenSendokProp
            x={PAPAN_ABSEN_X}
            y={FLOOR_BASE_Y - 144}
            active={showAbsenPanel}
          />

          {/* Hero Prop 3: Pintu Kamar Budi ("KAMAR BUDI", terbuka mulus di Part 4b!) */}
          <PintuKamarBudiProp
            x={PINTU_KAMAR_X}
            y={FLOOR_BASE_Y - 2}
            openAmt={doorOpenAmt}
          />

          {/* Hero Prop 4: Meja Kamar Budi + Gelas Bekas Mi Instan Berisi 8 Sendok Berbaris Rapi! */}
          <MejaGelasMiInstanProp
            x={MEJA_BUDI_X}
            y={FLOOR_BASE_Y - 2}
            highlightAmt={deskHighlightAmt}
            spoonsInCupAmt={spoonsInCupAmt}
            t={t}
          />

          {/* Emak (kerudung ungu, tunik pink, DUA KAKI & DUA LENGAN UTUH!) */}
          <EmakFigure
            spec={EMAK_SPEC}
            t={t}
            inspectAmt={emakInspect}
            pointDeskAmt={emakPointDesk}
          />

          {/* Budi (topi merah, baju biru, DUA KAKI & DUA LENGAN UTUH!) */}
          <RedScarfChild
            x={budiX}
            y={budiY}
            scale={0.68}
            t={t}
            facing={budiFacing}
            walkActivity={budiWalkAct}
            panicWave={budiPanic}
            holdClipboardAmt={budiHoldClipboard}
            carrySpoonsAmt={budiCarrySpoons}
            leanForward={budiLean}
            smileLevel={budiSmile}
            confusedAmt={budiConfused}
            blushAmt={budiBlush}
          />

          {bokehAmt > 0.03 && (
            <g opacity={bokehAmt * 0.5}>
              {BOKEH_ORBS.slice(0, 10).map((orb, idx) => {
                const bx =
                  520 + (orb.x - 120) * 0.6 + Math.sin(t * 0.7 + orb.ph) * 8;
                const by =
                  520 + (orb.y - 410) * 0.68 + Math.cos(t * 0.9 + orb.ph) * 6;
                return (
                  <circle
                    key={idx}
                    cx={bx}
                    cy={by}
                    r={orb.r * 0.6}
                    fill="url(#l3BokehSoft)"
                    opacity={orb.op * 0.8}
                  />
                );
              })}
            </g>
          )}
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L4: MID-NEAR DEPTH ELEMENTS (parallax 1.0, blur 0.25px)           */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx4, ty4, sc4, 0.25)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <radialGradient id="l4MoteGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#fef08a" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Indoor potted plants along foreground lower edges */}
          {L4_POTS.map((p, idx) => (
            <g
              key={idx}
              transform={`translate(${p.x}, 1076) scale(${p.s * p.flip}, ${
                p.s
              })`}
            >
              <ellipse
                cx={0}
                cy={6}
                rx={32}
                ry={8}
                fill="rgba(2, 6, 23, 0.22)"
              />
              <polygon
                points="-24,-44 24,-44 18,4 -18,4"
                fill="#c2410c"
                stroke="#431407"
                strokeWidth={2}
              />
              <rect
                x={-28}
                y={-52}
                width={56}
                height={10}
                rx={3}
                fill="#ea580c"
                stroke="#431407"
                strokeWidth={1.8}
              />
              <path
                d="M 0 -50 Q -32 -88, -38 -116 Q -10 -94, 0 -50 Z"
                fill="#15803d"
              />
              <path
                d="M 0 -50 Q 28 -92, 36 -118 Q 8 -92, 0 -50 Z"
                fill="#16a34a"
              />
              <path
                d="M 0 -50 Q -6 -104, 2 -134 Q 14 -98, 0 -50 Z"
                fill="#22c55e"
              />
            </g>
          ))}

          {/* Floating warm indoor sunlight dust motes */}
          {SUN_MOTES.map((dm, idx) => {
            const age = t + dm.ph;
            const px = dm.x0 + dm.vx * t + Math.sin(age * 0.9) * 14;
            const py = dm.y0 + ((dm.vy * t) % 240) + Math.cos(age * 1.1) * 10;
            const blink =
              0.24 + 0.76 * (0.5 + 0.5 * Math.sin(t * dm.freq + dm.ph));
            const op = blink * 0.46;
            if (op < 0.03) return null;
            return (
              <g key={idx} transform={`translate(${px}, ${py})`} opacity={op}>
                <circle cx={0} cy={0} r={dm.r * 2.8} fill="url(#l4MoteGlow)" />
                <circle cx={0} cy={0} r={dm.r * 0.8} fill={dm.tint} />
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L5: FOREGROUND (parallax 1.5, blur 3.5px): blurred foliage        */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx5, ty5, sc5, 3.5)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <rect
            x={-1800}
            y={1224}
            width={6200}
            height={800}
            fill="#1e293b"
            opacity={0.4}
          />

          {FG_FROND_CLUSTERS.map((cl, idx) => {
            const sway = Math.sin(t * 1.5 + idx * 0.9) * 7;
            return (
              <g key={idx} transform={`translate(${cl.x}, 1236)`}>
                {Array.from({ length: cl.leaves }, (_, bIdx) => {
                  const spread = (bIdx - (cl.leaves - 1) / 2) * 24;
                  const bh = cl.h * (0.78 + (bIdx % 2) * 0.25);
                  const tipX = spread + cl.lean + sway;
                  return (
                    <path
                      key={bIdx}
                      d={`M ${spread - 10} 24 Q ${
                        spread + tipX * 0.35
                      } ${-bh * 0.5}, ${tipX} ${-bh} Q ${
                        spread + tipX * 0.55 + 10
                      } ${-bh * 0.45}, ${spread + 10} 24 Z`}
                      fill="#166534"
                      opacity={0.68}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Soft foreground upper hanging plant accents */}
          <g fill="none" stroke="#14532d" strokeLinecap="round" opacity={0.48}>
            {[-480, 480, 1460, 2420].map((bx, idx) => {
              const dir = idx % 2 === 0 ? 1 : -1;
              const sway = Math.sin(t * 1.3 + idx) * 6;
              return (
                <g key={idx} transform={`translate(${bx}, -135)`}>
                  <path
                    d={`M 0 0 Q ${dir * 105} ${46 + sway}, ${dir * 210} ${
                      86 + sway * 1.2
                    }`}
                    strokeWidth={12}
                  />
                  <ellipse
                    cx={dir * 145}
                    cy={64 + sway}
                    rx={26}
                    ry={11}
                    transform={`rotate(${dir * 20} ${dir * 145} ${64 + sway})`}
                    fill="#15803d"
                    stroke="none"
                  />
                  <ellipse
                    cx={dir * 202}
                    cy={86 + sway * 1.2}
                    rx={24}
                    ry={10}
                    transform={`rotate(${dir * 14} ${dir * 202} ${
                      86 + sway * 1.2
                    })`}
                    fill="#15803d"
                    stroke="none"
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </AbsoluteFill>

      {/* Kartu Akhir CTA: Judul Sketsa + "Ceritain di komentar!" + Teaser Berikutnya */}
      {t >= END_CARD_START && (
        <AbsoluteFill
          style={{
            backgroundColor: "rgba(15,23,42,0.92)",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: 56,
            opacity: endCardOp,
            fontFamily: "Arial, sans-serif",
          }}
        >
          <div
            style={{
              backgroundColor: "#dc2626",
              color: "#fff7e0",
              fontSize: 24,
              fontWeight: 900,
              letterSpacing: 2,
              padding: "8px 24px",
              borderRadius: 999,
              marginBottom: 26,
              border: "3px solid #ffd66b",
            }}
          >
            SKETSA #53 • BUDI &amp; EMAK
          </div>
          <div
            style={{
              color: "#ffd66b",
              fontSize: 48,
              fontWeight: 900,
              lineHeight: 1.16,
            }}
          >
            Sendok Dapur Hilang Satu per Satu
          </div>
          <div
            style={{
              backgroundColor: "#7c3aed",
              color: "#ffffff",
              fontSize: 34,
              fontWeight: 900,
              lineHeight: 1.25,
              marginTop: 32,
              padding: "14px 32px",
              borderRadius: 20,
              border: "3px solid #ffd66b",
              boxShadow: "0 10px 26px rgba(0,0,0,0.45)",
            }}
          >
            Ceritain di komentar!
          </div>
          <div
            style={{
              color: "#e2e8f0",
              fontSize: 28,
              fontWeight: 700,
              lineHeight: 1.35,
              marginTop: 28,
            }}
          >
            Besok: Sosok Berhelm di Depan Gang Setiap Malam
          </div>
        </AbsoluteFill>
      )}

      {/* ================================================================= */}
      {/* CINEMATIC VIGNETTE (WARM HOMEY DAYTIME MOOD)                      */}
      {/* ================================================================= */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        >
          <defs>
            <radialGradient id="edgeVignette" cx="50%" cy="48%" r="72%">
              <stop offset="56%" stopColor="#020617" stopOpacity="0" />
              <stop offset="100%" stopColor="#020617" stopOpacity={0.22} />
            </radialGradient>
            <radialGradient id="warmSunKiss" cx="58%" cy="34%" r="68%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect
            x={0}
            y={0}
            width={SCENE_W}
            height={SCENE_H}
            fill="url(#edgeVignette)"
          />
          <rect
            x={0}
            y={0}
            width={SCENE_W}
            height={SCENE_H}
            fill="url(#warmSunKiss)"
            opacity={0.72}
          />
        </svg>
      </AbsoluteFill>

      <DialogBubble
        t={t}
        budiHead={{
          x: CX + tx3 + sc3 * (budiX - CX),
          y: CY + ty3 + sc3 * (budiY - 178 - CY),
        }}
        emakHead={{
          x: CX + tx3 + sc3 * (emakX - CX),
          y: CY + ty3 + sc3 * (floorYAt(emakX) + EMAK_SPEC.yOffset - 208 - CY),
        }}
      />

      {t < 3.2 && (
        <div
          style={{
            position: "absolute",
            bottom: 44,
            left: 36,
            backgroundColor: "#dc2626",
            color: "#fff",
            fontFamily: "Arial, sans-serif",
            fontSize: 30,
            fontWeight: 900,
            padding: "10px 22px",
            borderRadius: 999,
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            opacity:
              Math.min(1, t / 0.4) *
              (t > 2.7 ? Math.max(0, (3.2 - t) / 0.5) : 1),
          }}
        >
          Sketsa #53
        </div>
      )}
    </AbsoluteFill>
  );
};
