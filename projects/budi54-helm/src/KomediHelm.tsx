import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

export const FPS = 30;
// Timing sementara pola #52: 7 bagian (jeda 0.8 dtk antar bagian) 0..55.20 dtk + ekor kartu akhir 1.80 dtk = 57.00 dtk
// Muse akan menggeser RB & HELM_TOTAL setelah TTS selesai.
export const HELM_TOTAL = 1834; // 57.00 dtk * 30 fps (RB awal = OB sebelum TTS warp)

const CHOREO_TOTAL_SEC = 57.0;
const END_CARD_START = 55.2;

const SCENE_W = 720;
const SCENE_H = 1280;
const CX = SCENE_W / 2;
const CY = SCENE_H / 2;
const FLOOR_BASE_Y = 892;

// World anchors for Sketsa #54 (Teras Malam + Lampu Teras -> Sudut Jalan -> Mulut Gang Malam + Motor Berhelm)
const LAMPU_TERAS_X = 228;
const TERAS_EDGE_X = 318;
const SUDUT_JALAN_X = 432;
const MULUT_GANG_X = 472;
const LAMPU_JALAN_X = 768;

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

// Gently level teras, sudut jalan & gang floor Y coordinate
const floorYAt = (x: number): number =>
  FLOOR_BASE_Y + Math.sin(x * 0.0022 - 0.5) * 2.0;

// ---------------------------------------------------------------------------
// Deterministic scene data (wide continuous 2.5D night teras & mulut gang world)
// ---------------------------------------------------------------------------

interface NightStarSpec {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly ph: number;
  readonly freq: number;
}

const NIGHT_STARS: ReadonlyArray<NightStarSpec> = Array.from(
  { length: 36 },
  (_, i) => ({
    x: -380 + seeded01(i * 31 + 3) * 1850,
    y: 40 + seeded01(i * 19 + 7) * 390,
    r: 1.5 + seeded01(i * 23 + 11) * 2.4,
    ph: seeded01(i * 13 + 5) * Math.PI * 2,
    freq: 1.2 + seeded01(i * 17 + 2) * 2.2,
  })
);

interface FireflyMoteSpec {
  readonly x0: number;
  readonly y0: number;
  readonly r: number;
  readonly vx: number;
  readonly vy: number;
  readonly ph: number;
  readonly freq: number;
  readonly tint: string;
}

const NIGHT_MOTES: ReadonlyArray<FireflyMoteSpec> = Array.from(
  { length: 28 },
  (_, i) => {
    const tints = ["#fef08a", "#fde68a", "#bae6fd", "#fed7aa"];
    return {
      x0: -260 + seeded01(i * 29 + 1) * 1720,
      y0: 380 + seeded01(i * 37 + 4) * 520,
      r: 1.9 + seeded01(i * 17 + 8) * 2.2,
      vx: (seeded01(i * 13 + 2) - 0.45) * 7,
      vy: 2 + seeded01(i * 23 + 6) * 5.2,
      ph: seeded01(i * 41 + 3) * Math.PI * 2,
      freq: 1.5 + seeded01(i * 19 + 5) * 2.3,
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
    const cols = ["#fef08a", "#fde047", "#93c5fd", "#fdba74"];
    return {
      x: 110 + seeded01(i * 31 + 2) * 740,
      y: 410 + seeded01(i * 19 + 7) * 380,
      r: 14 + seeded01(i * 23 + 5) * 24,
      ph: seeded01(i * 13 + 9) * Math.PI * 2,
      color: cols[i % cols.length],
      op: 0.16 + seeded01(i * 7 + 1) * 0.24,
    };
  }
);

// L4 Mid-near potted teras & roadside plants along lower edges (parallax 1.0)
const L4_POTS: ReadonlyArray<{ x: number; s: number; flip: number }> = [
  { x: -150, s: 1.0, flip: 1 },
  { x: 52, s: 0.88, flip: -1 },
  { x: 750, s: 0.9, flip: 1 },
  { x: 1020, s: 0.96, flip: -1 },
];

// L5 Blurred foreground night foliage & fronds (parallax 1.5)
const FG_FROND_CLUSTERS: ReadonlyArray<{
  x: number;
  h: number;
  lean: number;
  leaves: number;
}> = Array.from({ length: 30 }, (_, i) => ({
  x: -1200 + i * 142 + (seeded01(i * 17 + 2) - 0.5) * 36,
  h: 58 + seeded01(i * 23 + 5) * 58,
  lean: (seeded01(i * 11 + 3) - 0.5) * 26,
  leaves: 3 + (i % 2),
}));

// ---------------------------------------------------------------------------
// Character Motion Keyframes (Teras Malam, Sudut Jalan & Mulut Gang)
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
// Part 1 (0..8.4): di teras kiri (x=150), menyalakan saklar lampu teras pada t=4.2
// Part 2 (9.2..14.8): melangkah mendekat ke x=196 mendengarkan teori Budi
// Part 3 (15.6..21.6): santai/skeptis di x=212 menenangkan Budi ("Halah, jangan heboh dulu, Bud.")
// Part 4 (22.4..31.4): tetap di teras (x=218) mengawasi ke arah mulut gang
// Part 5 (32.2..37.8): maju ke tepi teras (x=256) saat Budi menyorot motor
// Part 6 (38.6..46.2): di tepi teras (x=266) TEPUK JIDAT sambil menjelaskan itu tetangga blok belakang!
// Part 7 (47.0..55.2): di teras (x=268) senyum geli melihat Budi nyengir malu
const EMAK_SPEC: EmakSpec = {
  id: 154,
  xKeys: [
    [0.0, 150],
    [8.4, 154],
    [10.2, 196],
    [15.6, 208],
    [17.0, 214],
    [22.4, 216],
    [31.4, 222],
    [34.0, 256],
    [38.6, 266],
    [47.0, 268],
    [CHOREO_TOTAL_SEC, 268],
  ],
  yOffset: 2,
  scale: 0.92,
  tunic: "#db2777",
  pants: "#4b3d32",
  hair: "#7c3aed",
  skin: "#f2c49e",
  faceDir: () => 1,
};

// Budi (topi merah, baju biru) — DUA KAKI & DUA LENGAN UTUH SELALU!
// Part 1 (0..8.4): di halaman/depan teras (x=326, menghadap kanan ke mulut gang) heran lihat sosok berhelm tancap gas saat lampu teras menyala
// Part 2 (9.2..14.8): di x=352 menghadap kiri ke Emak yakin diawasi, lalu melangkah ke sudut jalan (x=414) bawa senter besar + peluit
// Part 3 (15.6..21.6): berjaga siaga di sudut jalan (x=414) menghadap kanan/kiri sambil bawa senter besar + peluit
// Part 4 (22.4..31.4): motor berhelm datang lagi -> t=26.2..29.2 Budi BERLARI CEPAT dari x=414 ke x=512 menyorotkan senter besar!
// Part 5 (32.2..37.8): berdiri tegas di x=512 menyorotkan senter besar & mengangkat peluit bertanya mau cari siapa
// Part 6 (38.6..46.2): mundur setengah langkah (x=482) kaget saat kaca helm dibuka & Emak tepuk jidat
// Part 7 (47.0..55.2): di x=474 nyengir malu berpipi merah menurunkan senter
const BUDI_X_KEYS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 326],
  [8.6, 326],
  [9.8, 350],
  [13.4, 356],
  [15.2, 414],
  [26.0, 414],
  [28.8, 512], // Berlari cepat dari sudut jalan ke depan motor!
  [37.8, 512],
  [39.8, 482],
  [47.0, 474],
  [CHOREO_TOTAL_SEC, 474],
];

// ---------------------------------------------------------------------------
// Reusable Hand Props for Budi (NEVER cover faces!)
// ---------------------------------------------------------------------------

// Senter Besar di tangan depan Budi (dengan kerucut cahaya sorot terang!)
const SenterBesarProp: React.FC<{
  readonly active: number;
  readonly beamOn: number;
  readonly t: number;
}> = ({ active, beamOn, t }) => {
  if (active <= 0.02) return null;
  const beamPulse = 0.88 + Math.sin(t * 16) * 0.08;
  return (
    <g opacity={active}>
      {/* Kerucut sinar terang senter besar (mengarah ke depan/+x saat menyala!) */}
      {beamOn > 0.04 && (
        <g opacity={beamOn * beamPulse}>
          <polygon
            points="30,-6 245,-92 245,86 30,8"
            fill="url(#senterBeamGrad)"
          />
          <polygon
            points="30,-3 188,-46 188,44 30,5"
            fill="#fef9c3"
            opacity={0.32}
          />
        </g>
      )}
      {/* Gagang senter besar (hitam-kuning tegas agar mudah dibaca di layar HP) */}
      <rect
        x={-14}
        y={-8}
        width={30}
        height={16}
        rx={5}
        fill="#1e293b"
        stroke="#0f172a"
        strokeWidth={2.2}
      />
      <rect
        x={-6}
        y={-6}
        width={12}
        height={12}
        rx={2}
        fill="#facc15"
      />
      {/* Tombol merah senter */}
      <rect x={2} y={-11} width={7} height={4} rx={1.5} fill="#ef4444" />
      {/* Kepala reflektor besar senter */}
      <path
        d="M 16 -9 L 29 -15 L 29 15 L 16 9 Z"
        fill="#f59e0b"
        stroke="#92400e"
        strokeWidth={2.2}
      />
      {/* Lensa depan senter */}
      <ellipse
        cx={29.5}
        cy={0}
        rx={4}
        ry={13}
        fill={beamOn > 0.2 ? "#fef9c3" : "#cbd5e1"}
        stroke="#78350f"
        strokeWidth={1.6}
      />
    </g>
  );
};

// Peluit di tangan belakang Budi (bertali biru-kuning, terlihat jelas terpisah dari badan!)
const PeluitProp: React.FC<{
  readonly active: number;
  readonly blowCue: number;
  readonly t: number;
}> = ({ active, blowCue, t }) => {
  if (active <= 0.02) return null;
  const swing = Math.sin(t * 7.5) * 6;
  return (
    <g opacity={active} transform={`rotate(${swing.toFixed(1)})`}>
      {/* Tali lanyard kuning melingkar */}
      <path
        d="M -2 -4 C -10 -14, 12 -18, 8 -4"
        fill="none"
        stroke="#facc15"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {/* Badan peluit perak-biru */}
      <circle
        cx={0}
        cy={4}
        r={8.5}
        fill="#38bdf8"
        stroke="#0369a1"
        strokeWidth={2}
      />
      <rect
        x={5}
        y={-1}
        width={12}
        height={7}
        rx={2.5}
        fill="#0284c7"
        stroke="#0f172a"
        strokeWidth={1.6}
      />
      <circle cx={-1} cy={4} r={3} fill="#e0f2fe" />
      {/* Garis gelombang kecil saat siaga tegas */}
      {blowCue > 0.2 && (
        <g opacity={blowCue} stroke="#fef08a" strokeWidth={2.2} fill="none">
          <path d="M 21 -4 Q 26 2, 21 8" strokeLinecap="round" />
          <path d="M 26 -7 Q 32 2, 26 11" strokeLinecap="round" />
        </g>
      )}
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
  readonly runSprint: number;
  readonly holdGearAmt: number;
  readonly shineFlashlightAmt: number;
  readonly alertWave: number;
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
  runSprint,
  holdGearAmt,
  shineFlashlightAmt,
  alertWave,
  leanForward,
  smileLevel,
  confusedAmt,
  blushAmt,
}) => {
  // Faster stride when sprinting toward the motorcycle in Part 4!
  const walkPhase = t * (9.4 + runSprint * 5.2);
  const stepSwing = Math.sin(walkPhase) * (19 + runSprint * 13) * walkActivity;
  const walkBob = Math.abs(Math.sin(walkPhase)) * (6 + runSprint * 5) * walkActivity;

  // Mild forward lean so BOTH legs & BOTH arms stay 100% distinct in all poses (including running!)
  const bendAngle =
    Math.sin(t * 1.8) * 1.1 +
    leanForward * 7.5 +
    runSprint * 8.5 +
    shineFlashlightAmt * 4.0 +
    walkActivity * 2.5;

  // Deterministic eye blink every ~3.4s
  const blinkPhase = (t + 0.7) % 3.4;
  const eyeScaleY =
    confusedAmt > 0.45 || alertWave > 0.45 || shineFlashlightAmt > 0.45
      ? 1.14
      : blinkPhase > 3.28
      ? 0.14
      : 1;

  // Front arm (anchored at x=-12, y=-64): negative angle reaches FORWARD toward facing direction (+x)
  // Holds Senter Besar forward cleanly without crossing face!
  const frontArmRot =
    shineFlashlightAmt > 0.12
      ? -84 + Math.sin(t * 6.5) * 4 * shineFlashlightAmt
      : holdGearAmt > 0.15
      ? -56 + Math.sin(t * 4.5) * 4
      : alertWave > 0.15
      ? -106 + Math.sin(t * 13) * 12 * alertWave
      : -24 - leanForward * 10 + Math.sin(t * 2.1) * 2.5;

  // Back arm (anchored at x=-20, y=-64): POSITIVE angle extends cleanly OUTSIDE back torso silhouette!
  // Holds Peluit clearly visible even while running & shining flashlight (DUA LENGAN UTUH SELALU!)
  const backArmRot =
    runSprint > 0.25
      ? 42 + Math.sin(walkPhase) * 20
      : alertWave > 0.15
      ? 48 + Math.sin(t * 11) * 10 * alertWave
      : shineFlashlightAmt > 0.15
      ? 38 + Math.sin(t * 5.2) * 6
      : holdGearAmt > 0.15
      ? 32 + Math.sin(t * 3.0) * 4
      : 36 +
        confusedAmt * 14 +
        Math.sin(walkPhase) * 16 * walkActivity +
        Math.sin(t * 1.7) * 2.5;

  return (
    <g transform={`translate(${x.toFixed(2)}, ${y})`}>
      {/* Soft floor shadow */}
      <ellipse
        cx={0}
        cy={4 * scale}
        rx={(38 + runSprint * 8) * scale}
        ry={10.5 * scale}
        fill="rgba(2, 6, 23, 0.36)"
      />

      {/* Running speed lines behind Budi when sprinting in Part 4 */}
      {runSprint > 0.2 && (
        <g opacity={runSprint * 0.72} stroke="#bae6fd" strokeWidth={2.6} strokeLinecap="round">
          <line x1={-66} y1={-92} x2={-42} y2={-92} />
          <line x1={-76} y1={-68} x2={-46} y2={-68} />
          <line x1={-62} y1={-44} x2={-38} y2={-44} />
        </g>
      )}

      {/* Main character scaled & mirrored by facing */}
      <g
        transform={`translate(0, ${-walkBob * scale}) scale(${
          scale * facing
        }, ${scale})`}
      >
        {/* Back & front legs (DUA KAKI UTUH SELALU di semua pose, termasuk saat berlari!) */}
        <g transform={`translate(-13, -56) rotate(${(-stepSwing - runSprint * 10).toFixed(1)})`}>
          <rect x={-9} y={0} width={18} height={50} rx={8} fill="#ecc09a" />
          <ellipse cx={4} cy={52} rx={15} ry={7} fill="#ecc09a" />
        </g>
        <g transform={`translate(13, -56) rotate(${(stepSwing + runSprint * 12).toFixed(1)})`}>
          <rect x={-9} y={0} width={18} height={50} rx={8} fill="#f7cfb0" />
          <ellipse cx={4} cy={52} rx={15} ry={7} fill="#f7cfb0" />
        </g>

        {/* Navy shorts */}
        <path
          d="M -27 -88 L 27 -88 L 31 -46 L 4 -46 L 0 -62 L -4 -46 L -31 -46 Z"
          fill="#1f3a5f"
          stroke="#0f172a"
          strokeWidth={2}
        />

        {/* Upper torso + head */}
        <g transform={`translate(0, -84) rotate(${bendAngle.toFixed(2)})`}>
          {/* Back arm (DUA LENGAN UTUH SELALU — membawa peluit saat siaga/berlari!) */}
          <g transform={`translate(-20, -64) rotate(${backArmRot.toFixed(1)})`}>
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
            {holdGearAmt > 0.04 && (
              <g transform={`translate(0, 56) rotate(${(-backArmRot).toFixed(1)})`}>
                <PeluitProp
                  active={holdGearAmt}
                  blowCue={alertWave}
                  t={t}
                />
              </g>
            )}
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
            opacity={0.18}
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

            {/* Comic alert "!" badge safely above cap in Parts 2 & 5 */}
            {alertWave > 0.25 && (
              <g opacity={alertWave} transform="translate(0, -78)">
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

            {/* Small bashful sweat drop beside cap when blushing in Parts 6-7 */}
            {blushAmt > 0.25 && (
              <g opacity={blushAmt} transform="translate(-46, -22)">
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

            {/* Soft night-lamp rim highlight */}
            <path
              d="M 16 -38 A 42 42 0 0 1 38 20"
              fill="none"
              stroke="#fef08a"
              strokeWidth={3.4}
              strokeLinecap="round"
              opacity={0.34}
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
            {confusedAmt > 0.55 || alertWave > 0.45 ? (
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

          {/* Front arm (anchored at x=+12, y=-64 -> reaches forward cleanly holding Senter Besar!) */}
          <g transform={`translate(12, -64) rotate(${frontArmRot.toFixed(1)})`}>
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
            {holdGearAmt > 0.04 && (
              <g transform={`translate(8, 56) rotate(${(-frontArmRot).toFixed(1)})`}>
                <SenterBesarProp
                  active={holdGearAmt}
                  beamOn={shineFlashlightAmt}
                  t={t}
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
// Locked Character Emak: Kerudung ungu, tunik pink, DUA KAKI & DUA LENGAN UTUH
// Pose TEPUK JIDAT di teras saat punchline Part 6 (TIDAK menutupi mata/wajah!)
// ---------------------------------------------------------------------------

const EmakFigure: React.FC<{
  readonly spec: EmakSpec;
  readonly t: number;
  readonly facepalmAmt: number;
  readonly switchReachAmt: number;
}> = ({ spec, t, facepalmAmt, switchReachAmt }) => {
  const x = sampleTrack(t, spec.xKeys);
  const xPrev = sampleTrack(t - 0.08, spec.xKeys);
  const vx = (x - xPrev) / 0.08;
  const walkAct = clamp(Math.abs(vx) / 68, 0, 1);
  const y = floorYAt(x) + spec.yOffset;
  const facing = spec.faceDir(t);

  const walkPhase = t * 7.8 + spec.id * 1.9;
  const stepSwing = Math.sin(walkPhase) * 17 * walkAct;
  const bob = Math.abs(Math.sin(walkPhase)) * 5 * walkAct;

  // Emak santai/skeptis di Part 3, tepuk jidat di Part 6, senyum geli di Part 7
  const skeptisAmt =
    smoothstep(15.6, 16.2, t) * (1 - smoothstep(21.0, 21.6, t));

  const headNod =
    facepalmAmt * (-4 + Math.sin(t * 5.2) * 3.0) +
    skeptisAmt * Math.sin(t * 3.4) * 2.5;
  const bend = Math.sin(t * 1.6 + spec.id) * 1.1 + walkAct * 2.4;

  // Deterministic eye blink for Emak
  const blinkPhase = (t + 1.9) % 3.8;
  const eyeScaleY = blinkPhase > 3.68 ? 0.16 : 1;

  // Front arm: reach light switch in Part 1, relaxed wave in Part 3, TEPUK JIDAT in Part 6
  const calmWave = skeptisAmt * Math.sin(t * 6.2) * 15;
  const frontArmRot =
    switchReachAmt > 0.12
      ? -102 * switchReachAmt - 24 * (1 - switchReachAmt)
      : -24 + calmWave + Math.sin(t * 2 + spec.id) * 2.4;

  // Back arm ALWAYS visible outside left torso silhouette (DUA LENGAN UTUH SELALU!)
  const backArmRot =
    38 +
    facepalmAmt * 18 -
    Math.sin(walkPhase) * 14 * walkAct +
    Math.sin(t * 1.8) * 2.4;

  const slapBob = Math.sin(t * 9.0) * 2.5 * facepalmAmt;
  // Continuous interpolation for Emak's front arm elbow & hand when raising to TEPUK JIDAT
  const restRad = (frontArmRot * Math.PI) / 180;
  const restElbowX = 12 - Math.sin(restRad) * 25;
  const restElbowY = -76 + Math.cos(restRad) * 25;
  const restHandX = 12 - Math.sin(restRad) * 52;
  const restHandY = -76 + Math.cos(restRad) * 52;
  const fpElbowX = restElbowX + (44 - restElbowX) * facepalmAmt;
  const fpElbowY = restElbowY + (-102 - restElbowY) * facepalmAmt;
  const fpHandX = restHandX + (20 - restHandX) * facepalmAmt;
  const fpHandY = restHandY + (-142 + slapBob - restHandY) * facepalmAmt;

  return (
    <g transform={`translate(${x.toFixed(2)}, ${y})`}>
      {/* Soft floor shadow */}
      <ellipse
        cx={0}
        cy={4 * spec.scale}
        rx={32 * spec.scale}
        ry={9 * spec.scale}
        fill="rgba(2, 6, 23, 0.34)"
      />

      <g
        transform={`translate(0, ${-bob * spec.scale}) scale(${
          spec.scale * facing
        }, ${spec.scale})`}
      >
        {/* Legs (DUA KAKI UTUH SELALU — memakai sandal rumah Emak!) */}
        <g transform={`translate(-9, -62) rotate(${(-stepSwing).toFixed(1)})`}>
          <rect x={-7} y={0} width={14} height={58} rx={6} fill={spec.pants} />
          <ellipse cx={3} cy={60} rx={12} ry={5} fill="#0ea5e9" />
          <path
            d="M -2 57 L 4 54 L 9 58"
            fill="none"
            stroke="#fef08a"
            strokeWidth={2}
          />
        </g>
        <g transform={`translate(9, -62) rotate(${stepSwing.toFixed(1)})`}>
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
        <g transform={`translate(0, -60) rotate(${bend.toFixed(2)})`}>
          {/* Back arm (DUA LENGAN UTUH SELALU) */}
          <g transform={`translate(-21, -76) rotate(${backArmRot.toFixed(1)})`}>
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
          <g transform={`translate(0, -124) rotate(${headNod.toFixed(2)})`}>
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

            {/* Alis santai / terangkat saat skeptis atau tepuk jidat */}
            {(skeptisAmt > 0.25 || facepalmAmt > 0.25) && (
              <g
                opacity={Math.max(skeptisAmt, facepalmAmt)}
                stroke="#3b1f18"
                strokeWidth={2.2}
                strokeLinecap="round"
              >
                <line x1={-13} y1={-8} x2={-4} y2={-9} />
                <line x1={4} y1={-10} x2={13} y2={-7} />
              </g>
            )}

            {/* Eyes with blink + rosy cheeks (100% unobstructed even during tepuk jidat!) */}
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

            {/* Expression: senyum geli / santai */}
            {t >= 38.4 ? (
              <path
                d="M 1 10 Q 9 18, 17 9"
                fill="none"
                stroke="#6b3528"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M 3 11 Q 9 15, 15 11"
                fill="none"
                stroke="#5c3228"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Front arm: continuous motion from relaxed/switch pose to TEPUK JIDAT at upper forehead edge (NEVER covers eyes/face!) */}
          {facepalmAmt > 0.02 ? (
            <g>
              <path
                d={`M 14 -76 L ${fpElbowX.toFixed(1)} ${fpElbowY.toFixed(
                  1
                )} L ${fpHandX.toFixed(1)} ${fpHandY.toFixed(1)}`}
                fill="none"
                stroke={spec.tunic}
                strokeWidth={13}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M ${fpElbowX.toFixed(1)} ${fpElbowY.toFixed(
                  1
                )} L ${fpHandX.toFixed(1)} ${fpHandY.toFixed(1)}`}
                fill="none"
                stroke="#ec4899"
                strokeWidth={8.5}
                strokeLinecap="round"
              />
              {/* Telapak tangan menempel tepat di sudut dahi atas (di atas alis, wajah tetap 100% terbuka!) */}
              <ellipse
                cx={fpHandX - 2 * facepalmAmt}
                cy={fpHandY - 2 * facepalmAmt}
                rx={7.2 + 1.8 * facepalmAmt}
                ry={7.2 - 0.7 * facepalmAmt}
                transform={`rotate(${(-24 * facepalmAmt).toFixed(1)} ${(
                  fpHandX -
                  2 * facepalmAmt
                ).toFixed(1)} ${(fpHandY - 2 * facepalmAmt).toFixed(1)})`}
                fill={spec.skin}
                stroke="#b5896b"
                strokeWidth={1.5}
              />
              {/* Garis komedi kecil TEPUK JIDAT di kanan atas kepala Emak */}
              {facepalmAmt > 0.5 && (
                <g
                  opacity={clamp((facepalmAmt - 0.5) * 2, 0, 1)}
                  stroke="#fde047"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                >
                  <line x1={30} y1={-154} x2={42} y2={-162} />
                  <line x1={34} y1={-144} x2={48} y2={-148} />
                  <line x1={28} y1={-162} x2={34} y2={-174} />
                </g>
              )}
            </g>
          ) : (
            <g transform={`translate(10, -76) rotate(${frontArmRot.toFixed(1)})`}>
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
            </g>
          )}
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Hero Prop: MOTOR + PENGENDARA BERHELM PENUH (Tetangga Blok Belakang)
// - Berhenti diam di depan gang lalu tancap gas (Part 1)
// - Datang lagi & berhenti di tempat sama (Part 4)
// - Kaca helm dibuka + HP di tangan membalas pesan istri (Parts 5-7)
// - DUA KAKI & DUA LENGAN UTUH SELALU!
// ---------------------------------------------------------------------------

const MotorPengendaraProp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly movingAmt: number;
  readonly revBurstAmt: number;
  readonly visorOpenAmt: number;
  readonly holdPhoneAmt: number;
  readonly waveFriendlyAmt: number;
  readonly showMystery: number;
  readonly t: number;
}> = ({
  x,
  y,
  movingAmt,
  revBurstAmt,
  visorOpenAmt,
  holdPhoneAmt,
  waveFriendlyAmt,
  showMystery,
  t,
}) => {
  const engineIdle = Math.sin(t * 24) * (1.2 + revBurstAmt * 2.4);
  const wheelRot = (t * 320 * (0.05 + movingAmt)) % 360;
  const puffPhase = (t * 3.2) % 1;
  const blinkPhase = (t + 2.3) % 3.6;
  const eyeScaleY = blinkPhase > 3.48 ? 0.14 : 1;
  const bobQ = Math.sin(t * 3.6) * 4;
  const phoneGlow = 0.72 + Math.sin(t * 7.5) * 0.2;

  // Rider faces left (-x) toward gang/Budi while stopped or arriving; flips when speeding off right
  const facingDir = revBurstAmt > 0.35 ? 1 : -1;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${(y + engineIdle).toFixed(1)})`}>
      {/* Bayangan motor di aspal malam */}
      <ellipse cx={0} cy={10} rx={84} ry={13} fill="rgba(2, 6, 23, 0.48)" />

      {/* Tanda tanya misteri kecil di atas helm (Part 1 & awal Part 4, tidak tutupi wajah) */}
      {showMystery > 0.04 && (
        <g
          opacity={showMystery}
          transform={`translate(0, ${(-226 + bobQ).toFixed(1)})`}
        >
          <circle
            cx={0}
            cy={0}
            r={16}
            fill="#0f172a"
            stroke="#facc15"
            strokeWidth={2.5}
            strokeDasharray="5 3"
          />
          <text
            x={0}
            y={6}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={18}
            fontWeight={900}
            fill="#facc15"
          >
            ?
          </text>
        </g>
      )}

      {/* Lencana kecil di atas HP saat punchline Part 6 (aman di atas depan motor, TIDAK tutupi helm/wajah!) */}
      {holdPhoneAmt > 0.45 && visorOpenAmt > 0.65 && (
        <g
          opacity={clamp((visorOpenAmt - 0.65) / 0.35, 0, 1)}
          transform="translate(-62, -228)"
        >
          <rect
            x={-54}
            y={-14}
            width={108}
            height={26}
            rx={13}
            fill="#ecfdf5"
            stroke="#10b981"
            strokeWidth={2.2}
          />
          <text
            x={0}
            y={3.5}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={10.5}
            fontWeight={900}
            fill="#065f46"
          >
            CHAT ISTRI 💬
          </text>
        </g>
      )}

      {/* Main mirrored motor + rider group */}
      <g transform={`scale(${facingDir}, 1)`}>
        {/* Asap knalpot tebal saat tancap gas (Part 1) atau tipis saat idle */}
        <g opacity={(0.35 + revBurstAmt * 0.6) * (1 - puffPhase * 0.65)}>
          <circle
            cx={-84 - puffPhase * (22 + revBurstAmt * 46)}
            cy={-26 - puffPhase * 18}
            r={7 + puffPhase * (8 + revBurstAmt * 10)}
            fill="#cbd5e1"
          />
          <circle
            cx={-98 - puffPhase * (30 + revBurstAmt * 58)}
            cy={-34 - puffPhase * 24}
            r={6 + puffPhase * (6 + revBurstAmt * 9)}
            fill="#94a3b8"
          />
        </g>

        {/* Garis cepat saat tancap gas kabur! */}
        {revBurstAmt > 0.2 && (
          <g opacity={revBurstAmt * 0.85} stroke="#fde047" strokeWidth={3} strokeLinecap="round">
            <line x1={-122} y1={-102} x2={-78} y2={-102} />
            <line x1={-136} y1={-76} x2={-86} y2={-76} />
            <line x1={-114} y1={-52} x2={-74} y2={-52} />
          </g>
        )}

        {/* Lampu depan motor (cahaya kerucut kuning redup di jalan malam) */}
        <polygon
          points="66,-86 210,-128 210,-28 66,-72"
          fill="#fef08a"
          opacity={0.18 + movingAmt * 0.14}
        />

        {/* Roda Belakang & Roda Depan Motor */}
        {[-52, 54].map((wx, wi) => (
          <g key={`mw-${wi}`} transform={`translate(${wx}, -22)`}>
            <circle
              cx={0}
              cy={0}
              r={24}
              fill="#0f172a"
              stroke="#334155"
              strokeWidth={3}
            />
            <circle
              cx={0}
              cy={0}
              r={12}
              fill="#94a3b8"
              stroke="#475569"
              strokeWidth={2}
            />
            <g transform={`rotate(${wheelRot.toFixed(1)})`}>
              <line x1={-10} y1={0} x2={10} y2={0} stroke="#1e293b" strokeWidth={2.5} />
              <line x1={0} y1={-10} x2={0} y2={10} stroke="#1e293b" strokeWidth={2.5} />
            </g>
          </g>
        ))}

        {/* Kaki belakang pengendara (sisi jauh, di atas pijakan motor — DUA KAKI UTUH!) */}
        <g transform="translate(8, -88)">
          <path
            d="M 0 0 L 14 34 L 4 64"
            fill="none"
            stroke="#1e293b"
            strokeWidth={14}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx={8} cy={68} rx={12} ry={5.5} fill="#0f172a" />
        </g>

        {/* Knalpot & badan belakang skuter */}
        <rect
          x={-78}
          y={-32}
          width={36}
          height={10}
          rx={4}
          fill="#475569"
          stroke="#1e293b"
          strokeWidth={2}
        />
        {/* Badan motor skuter biru-abu gelap */}
        <path
          d="M -68 -52 C -64 -74, -40 -82, -10 -80 L 18 -64 L 38 -64 L 44 -98 L 62 -98 L 66 -54 L 46 -32 L -56 -32 Z"
          fill="#1e3a5f"
          stroke="#0f172a"
          strokeWidth={2.8}
        />
        {/* Aksen garis bodi samping */}
        <path
          d="M -52 -58 L 10 -58"
          stroke="#38bdf8"
          strokeWidth={3.5}
          strokeLinecap="round"
          opacity={0.75}
        />
        {/* Jok hitam motor */}
        <path
          d="M -56 -76 C -34 -88, -8 -86, 12 -74 L 6 -66 L -54 -66 Z"
          fill="#0f172a"
        />
        {/* Lampu rem merah di belakang */}
        <rect
          x={-72}
          y={-68}
          width={8}
          height={14}
          rx={3}
          fill="#ef4444"
          stroke="#991b1b"
          strokeWidth={1.5}
        />
        {/* Stang & batok lampu depan */}
        <rect
          x={42}
          y={-114}
          width={24}
          height={22}
          rx={6}
          fill="#1e3a5f"
          stroke="#0f172a"
          strokeWidth={2.4}
        />
        <ellipse
          cx={66}
          cy={-102}
          rx={5}
          ry={8}
          fill="#fef08a"
          stroke="#ca8a04"
          strokeWidth={1.6}
        />
        {/* Spion kecil */}
        <line x1={48} y1={-114} x2={40} y2={-128} stroke="#334155" strokeWidth={2.5} />
        <ellipse cx={38} cy={-129} rx={6} ry={3.5} fill="#64748b" />

        {/* PENGENDARA (Tetangga Blok Belakang — DUA KAKI & DUA LENGAN UTUH!) */}
        {/* Kaki depan menapak mantap di aspal saat berhenti, terlipat saat tancap gas */}
        <g transform="translate(-8, -84)">
          <path
            d={
              movingAmt > 0.45
                ? "M 0 0 L 22 28 L 18 56"
                : "M 0 0 L 14 36 L 6 82"
            }
            fill="none"
            stroke="#334155"
            strokeWidth={15}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse
            cx={movingAmt > 0.45 ? 24 : 11}
            cy={movingAmt > 0.45 ? 60 : 85}
            rx={13}
            ry={6}
            fill="#1e293b"
          />
        </g>

        {/* Lengan belakang pengendara (memegang stang / memegang HP bersama — DUA LENGAN UTUH!) */}
        <g transform="translate(8, -138)">
          <path
            d={
              waveFriendlyAmt > 0.3
                ? `M 0 0 L 24 -18 L 36 ${(-40 + Math.sin(t * 10) * 6).toFixed(1)}`
                : holdPhoneAmt > 0.3
                ? "M 0 0 L 28 16 L 44 4"
                : "M 0 0 L 26 14 L 40 28"
            }
            fill="none"
            stroke="#334155"
            strokeWidth={12}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={waveFriendlyAmt > 0.3 ? 36 : holdPhoneAmt > 0.3 ? 45 : 41}
            cy={waveFriendlyAmt > 0.3 ? -40 + Math.sin(t * 10) * 6 : holdPhoneAmt > 0.3 ? 4 : 28}
            r={6.5}
            fill="#eab68c"
          />
        </g>

        {/* Badan / Jaket motor gelap-hijau zaitun pengendara */}
        <path
          d="M -28 -148 C -26 -156, 16 -156, 20 -144 L 22 -80 L -26 -80 Z"
          fill="#374151"
          stroke="#111827"
          strokeWidth={2.4}
        />
        {/* Garis reflektor jaket malam */}
        <line
          x1={-18}
          y1={-114}
          x2={14}
          y2={-114}
          stroke="#cbd5e1"
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.7}
        />

        {/* Kepala & HELM FULL-FACE dengan KACA VISOR BISA DIBUKA! */}
        <g transform="translate(2, -178)">
          {/* Cangkang Helm Full-Face bundar besar (gaya kepala bulat karakter Syal Merah!) */}
          <circle
            cx={0}
            cy={0}
            r={30}
            fill="#1e293b"
            stroke="#0f172a"
            strokeWidth={2.6}
          />
          {/* Garis strip sporty helm merah-putih */}
          <path
            d="M -22 -18 Q 0 -30, 22 -16"
            fill="none"
            stroke="#ef4444"
            strokeWidth={4}
            strokeLinecap="round"
          />
          {/* Pelindung dagu helm full-face */}
          <path
            d="M 8 10 L 30 8 C 31 18, 22 27, 4 28 L -4 20 Z"
            fill="#0f172a"
          />

          {/* Area wajah di balik visor (terlihat jelas saat kaca helm dibuka di Parts 5-7!) */}
          <path
            d="M -2 -14 C 14 -16, 28 -10, 28 8 L 8 12 L -4 10 Z"
            fill="#f2c49e"
          />
          {/* Wajah ramah Tetangga Blok Belakang (mata berkedip, pipi, kumis tipis, senyum canggung!) */}
          <g opacity={clamp(visorOpenAmt * 1.25, 0, 1)}>
            <g transform={`translate(14, -2) scale(1, ${eyeScaleY})`}>
              <circle cx={0} cy={0} r={3.2} fill="#1d1a22" />
              <circle cx={1} cy={-1} r={1.1} fill="#ffffff" />
            </g>
            {/* Alis ramah/kaget */}
            <line
              x1={8}
              y1={-9}
              x2={19}
              y2={-8}
              stroke="#1f2937"
              strokeWidth={2}
              strokeLinecap="round"
            />
            {/* Pipi hangat */}
            <ellipse cx={16} cy={5} rx={4.5} ry={2.6} fill="#f49c8e" opacity={0.65} />
            {/* Kumis tipis & senyum */}
            <path
              d="M 10 8 Q 16 6, 22 8"
              fill="none"
              stroke="#1f2937"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </g>

          {/* KACA HELM (VISOR) — berputar terbuka ke atas saat visorOpenAmt -> 1! */}
          <g transform={`translate(-4, -8) rotate(${(-visorOpenAmt * 66).toFixed(1)})`}>
            <path
              d="M 2 -8 C 18 -10, 33 -4, 34 15 L 12 18 L 0 14 Z"
              fill="#0f172a"
              fillOpacity={0.86 - visorOpenAmt * 0.35}
              stroke="#64748b"
              strokeWidth={2}
            />
            {/* Kilau kaca visor */}
            <path
              d="M 10 -3 L 24 0 L 18 11 L 8 9 Z"
              fill="#38bdf8"
              opacity={0.35}
            />
          </g>
        </g>

        {/* Lengan depan pengendara (memegang stang ATAU memegang HP menyala saat berhenti!) */}
        <g transform="translate(-8, -136)">
          <path
            d={
              holdPhoneAmt > 0.25
                ? "M 0 0 L 16 24 L 46 12"
                : "M 0 0 L 22 20 L 52 24"
            }
            fill="none"
            stroke="#4b5563"
            strokeWidth={13}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={holdPhoneAmt > 0.25 ? 48 : 53}
            cy={holdPhoneAmt > 0.25 ? 11 : 24}
            r={7}
            fill="#f2c49e"
          />

          {/* HP MENYALA di tangan pengendara (untuk balas pesan istri!) */}
          {holdPhoneAmt > 0.08 && (
            <g opacity={holdPhoneAmt} transform="translate(52, 6)">
              {/* Cahaya layar HP menerangi tangan/dada */}
              <circle
                cx={4}
                cy={-4}
                r={28}
                fill="#38bdf8"
                opacity={0.22 * phoneGlow}
              />
              {/* Badan HP */}
              <g transform="rotate(-14)">
                <rect
                  x={-7}
                  y={-15}
                  width={15}
                  height={25}
                  rx={3}
                  fill="#0f172a"
                  stroke="#94a3b8"
                  strokeWidth={1.8}
                />
                <rect
                  x={-5}
                  y={-12}
                  width={11}
                  height={18}
                  rx={1.5}
                  fill="#7dd3fc"
                />
                {/* Mini baris chat hijau/putih di layar HP */}
                <rect x={-3.5} y={-9} width={7} height={3} rx={1} fill="#22c55e" />
                <rect x={-2} y={-4} width={6} height={3} rx={1} fill="#ffffff" />
                <rect x={-3.5} y={1} width={6.5} height={3} rx={1} fill="#22c55e" />
              </g>
            </g>
          )}
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Background Stage Props: TERAS MALAM + LAMPU TERAS + SUDUT JALAN + MULUT GANG
// ---------------------------------------------------------------------------

const TerasDanGangMalamProps: React.FC<{
  readonly t: number;
  readonly terasLightOn: number;
}> = ({ t, terasLightOn }) => {
  const baseY = FLOOR_BASE_Y - 10;
  const lampFlicker = 0.94 + Math.sin(t * 14) * 0.04;

  return (
    <g>
      {/* Dinding Teras Rumah Malam (x = -340 .. TERAS_EDGE_X) */}
      <rect
        x={-340}
        y={baseY - 430}
        width={TERAS_EDGE_X + 340}
        height={430}
        fill={terasLightOn > 0.3 ? "#fef3c7" : "#334155"}
        stroke="#1e293b"
        strokeWidth={3}
      />
      {/* Overlay gelap malam di dinding teras yang menipis saat lampu teras menyala! */}
      <rect
        x={-340}
        y={baseY - 430}
        width={TERAS_EDGE_X + 340}
        height={430}
        fill="#0f172a"
        opacity={0.58 - terasLightOn * 0.44}
      />

      {/* Panel bawah dinding teras */}
      <rect
        x={-340}
        y={baseY - 148}
        width={TERAS_EDGE_X + 340}
        height={148}
        fill="#475569"
        opacity={0.45}
      />
      <rect
        x={-340}
        y={baseY - 154}
        width={TERAS_EDGE_X + 340}
        height={10}
        fill="#78350f"
      />

      {/* Pintu & Jendela Rumah di Dinding Teras */}
      <g transform={`translate(76, ${baseY - 122})`}>
        <rect
          x={-40}
          y={-110}
          width={80}
          height={230}
          rx={3}
          fill="#78350f"
          stroke="#451a03"
          strokeWidth={3}
        />
        <circle cx={26} cy={8} r={5} fill="#facc15" />
      </g>

      {/* Saklar Lampu Teras di dinding dekat Emak */}
      <g transform={`translate(162, ${baseY - 166})`}>
        <rect
          x={-9}
          y={-13}
          width={18}
          height={26}
          rx={3}
          fill="#e2e8f0"
          stroke="#334155"
          strokeWidth={1.8}
        />
        <rect
          x={-4}
          y={terasLightOn > 0.5 ? -7 : 0}
          width={8}
          height={8}
          rx={1.5}
          fill={terasLightOn > 0.5 ? "#22c55e" : "#94a3b8"}
        />
      </g>

      {/* Jendela Teras dengan sinar hangat dari dalam rumah */}
      <g transform={`translate(242, ${baseY - 236})`}>
        <rect
          x={-44}
          y={-48}
          width={88}
          height={96}
          rx={4}
          fill="#fde68a"
          opacity={0.42 + terasLightOn * 0.35}
        />
        <line x1={0} y1={-48} x2={0} y2={48} stroke="#451a03" strokeWidth={4} />
        <line x1={-44} y1={0} x2={44} y2={0} stroke="#451a03" strokeWidth={4} />
        <rect
          x={-48}
          y={-52}
          width={96}
          height={104}
          rx={5}
          fill="none"
          stroke="#78350f"
          strokeWidth={7}
        />
      </g>

      {/* Atap Kanopi Teras & Pilar Tepi Teras */}
      <polygon
        points={`-360,${baseY - 418} ${TERAS_EDGE_X + 36},${baseY - 418} ${
          TERAS_EDGE_X + 54
        },${baseY - 384} -360,${baseY - 384}`}
        fill="#7f1d1d"
        stroke="#450a0a"
        strokeWidth={3}
      />
      <rect
        x={TERAS_EDGE_X - 18}
        y={baseY - 384}
        width={24}
        height={384}
        fill="#cbd5e1"
        stroke="#334155"
        strokeWidth={2.5}
      />

      {/* LAMPU TERAS MENGGANTUNG (HERO PROP: MENYALA -> MOTOR KABUR!) */}
      <g transform={`translate(${LAMPU_TERAS_X}, ${baseY - 384})`}>
        {/* Kabel & kap lampu teras */}
        <line x1={0} y1={0} x2={0} y2={30} stroke="#0f172a" strokeWidth={3.5} />
        <path
          d="M -22 44 C -18 28, 18 28, 22 44 Z"
          fill="#334155"
          stroke="#0f172a"
          strokeWidth={2}
        />
        {/* Kerucut sinar kuning hangat saat lampu teras MENYALA */}
        {terasLightOn > 0.04 && (
          <g opacity={terasLightOn * lampFlicker}>
            <polygon
              points="-18,46 -180,390 210,390 18,46"
              fill="url(#terasLampBeam)"
            />
            <circle cx={0} cy={48} r={54} fill="url(#terasLampGlow)" />
          </g>
        )}
        {/* Bohlam Lampu Teras */}
        <circle
          cx={0}
          cy={48}
          r={11}
          fill={terasLightOn > 0.3 ? "#fef08a" : "#64748b"}
          stroke={terasLightOn > 0.3 ? "#f59e0b" : "#334155"}
          strokeWidth={2}
        />
        {/* Garis sinar kecil + lencana "KLIK!" singkat saat baru menyala di Part 1 */}
        {terasLightOn > 0.5 && t > 4.1 && t < 6.8 && (
          <g transform="translate(0, 80)">
            <rect
              x={-58}
              y={-13}
              width={116}
              height={24}
              rx={12}
              fill="#fef9c3"
              stroke="#ca8a04"
              strokeWidth={2.2}
            />
            <text
              x={0}
              y={3.5}
              textAnchor="middle"
              fontFamily="Arial, sans-serif"
              fontSize={11}
              fontWeight={900}
              fill="#854d0e"
            >
              LAMPU NYALA!
            </text>
          </g>
        )}
      </g>

      {/* Tembok Sudut Jalan & Pos Berjaga Budi (x = TERAS_EDGE_X .. SUDUT_JALAN_X) */}
      <g transform={`translate(${SUDUT_JALAN_X}, ${baseY})`}>
        {/* Tembok rendah sudut gang (tempat Budi mengintip/berjaga!) */}
        <rect
          x={-110}
          y={-124}
          width={118}
          height={124}
          rx={3}
          fill="#64748b"
          stroke="#1e293b"
          strokeWidth={2.6}
        />
        <rect
          x={-114}
          y={-136}
          width={126}
          height={14}
          rx={3}
          fill="#94a3b8"
          stroke="#1e293b"
          strokeWidth={2}
        />
        {/* Semak kecil di sudut jalan */}
        <circle cx={-12} cy={-16} r={24} fill="#14532d" />
        <circle cx={10} cy={-12} r={20} fill="#166534" />
      </g>

      {/* Tiang Plang MULUT GANG (x = MULUT_GANG_X) */}
      <g transform={`translate(${MULUT_GANG_X}, ${baseY})`}>
        <rect
          x={-6}
          y={-270}
          width={12}
          height={270}
          fill="#475569"
          stroke="#0f172a"
          strokeWidth={2}
        />
        {/* Papan nama gang biru-putih khas perumahan Indonesia */}
        <g transform="translate(0, -252)">
          <rect
            x={-48}
            y={-18}
            width={96}
            height={36}
            rx={6}
            fill="#1d4ed8"
            stroke="#e2e8f0"
            strokeWidth={2.5}
          />
          <text
            x={0}
            y={-2}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={10.5}
            fontWeight={900}
            fill="#fef08a"
            letterSpacing={0.8}
          >
            DEPAN GANG
          </text>
          <text
            x={0}
            y={12}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize={9}
            fontWeight={700}
            fill="#ffffff"
          >
            RT 04 / RW 02
          </text>
        </g>
      </g>

      {/* Tiang Lampu Jalan Malam di Seberang Mulut Gang (x = LAMPU_JALAN_X) */}
      <g transform={`translate(${LAMPU_JALAN_X}, ${baseY})`}>
        <rect x={-7} y={-410} width={14} height={410} fill="#334155" stroke="#0f172a" strokeWidth={2} />
        <path
          d="M 0 -400 Q -48 -406, -92 -384"
          fill="none"
          stroke="#475569"
          strokeWidth={8}
          strokeLinecap="round"
        />
        {/* Kap lampu jalan + cahaya temaram ke mulut gang */}
        <g transform="translate(-96, -380)">
          <polygon
            points="-12,6 -160,390 150,390 14,6"
            fill="url(#streetLampBeam)"
          />
          <ellipse cx={0} cy={0} rx={20} ry={7} fill="#1e293b" />
          <ellipse cx={0} cy={4} rx={13} ry={5} fill="#fde047" />
        </g>
      </g>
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
      "Tiga malam berturut-turut, sosok berhelm berhenti diam di depan gang.",
      "Begitu lampu teras menyala, motornya langsung tancap gas.",
    ],
  },
  {
    who: "BUDI",
    start: 9.2,
    end: 14.8,
    chunks: [
      "Mak, orang itu pasti mengawasi jadwal penghuni gang!",
      "Aku berjaga di sudut jalan bawa senter besar dan peluit.",
    ],
  },
  {
    who: "EMAK",
    start: 15.6,
    end: 21.6,
    chunks: [
      "Halah, jangan heboh dulu, Bud.",
      "Paling cuma orang mampir sebentar di depan gang.",
    ],
  },
  {
    who: "NARASI",
    start: 22.4,
    end: 31.4,
    chunks: [
      "Motor berhelm datang lagi dan berhenti di tempat sama.",
      "Budi langsung berlari menyorotkan senter sambil bertanya mau cari siapa.",
    ],
  },
  {
    who: "BUDI",
    start: 32.2,
    end: 37.8,
    chunks: [
      "Hei, Bapak mau cari siapa setiap malam di sini?",
      "Cepat buka kaca helmnya sekarang!",
    ],
  },
  {
    who: "EMAK",
    start: 38.6,
    end: 46.2,
    chunks: [
      "Aduh, Bud, itu tetangga blok belakang!",
      "Beliau cuma berhenti tiap malam buat balas pesan istrinya.",
      "Katanya takut main HP sambil jalan!",
    ],
  },
  {
    who: "NARASI",
    start: 47.0,
    end: 55.2,
    chunks: [
      "Emak tepuk jidat di teras, Budi nyengir malu.",
      "Pernah tidak kalian salah curiga sama orang berhenti di pinggir jalan, padahal cuma lagi balas pesan atau lihat peta?",
      "Besok: Ember Penuh Air Padahal Atap Kering.",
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
// Main Composition: KomediHelm (Sketsa #54)
// ---------------------------------------------------------------------------

export const KomediHelm: React.FC<{ offset?: number }> = ({ offset = 0 }) => {
  const frame = useCurrentFrame() + offset;
  const tReal = frame / FPS;

  // Struktur RB/OB warp pola #52 — OB identik pola #52; RB awal = OB; Muse akan menggeser RB & HELM_TOTAL setelah TTS
  const OB = [
    0.0, 8.4, 9.2, 14.8, 15.6, 21.6, 22.4, 31.4, 32.2, 37.8, 38.6, 46.2, 47.0,
    55.2, 57.0,
  ];
  const RB = [0.0, 7.72, 8.52, 15.56, 16.36, 21.12, 21.92, 29.96, 30.76, 35.92, 36.72, 44.92, 45.72, 59.4, 61.15];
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
  //    Part 1: Teras malam + lampu teras menyala + Budi + motor berhelm di mulut gang tancap gas
  //    Part 2: Push-in halus ke Budi yakin diawasi & bersiap bawa senter besar + peluit
  //    Part 3: Pan lembut ke kiri membidik Emak santai/skeptis di teras sambil Budi siaga di sudut jalan
  //    Part 4: Pan halus ke mulut gang — motor berhelm datang lagi & Budi berlari menyorot senter!
  //    Part 5: Fokus ketat antara Budi menyorot tegas & pengendara kaget buka kaca helm
  //    Part 6: Pull-out lebar punchline — Emak tepuk jidat di teras + Budi + tetangga blok belakang pegang HP!
  //    Part 7: Bingkai hangat malam — Emak geli, Budi nyengir malu, tetangga melambai ramah
  // =========================================================================

  const camZoom = sampleTrack(ct, [
    [0.0, 0.88],
    [5.8, 0.90],
    [7.2, 0.94],
    [10.8, 0.93],
    [15.4, 0.90],
    [19.6, 0.91],
    [23.2, 0.92],
    [26.8, 0.86],
    [33.4, 0.85],
    [39.0, 0.84],
  ]);

  const camX = sampleTrack(ct, [
    [0.0, 120], // Part 1: Lampu Teras (228), Budi (326), Mulut Gang & Motor Berhelm (625)
    [5.8, 132],
    [7.2, -55], // Part 2: Emak (196) & Budi (350) curiga bawa senter+peluit
    [11.0, -98], // Part 3: Emak santai/skeptis (214) di teras & Budi siaga di sudut jalan (414)
    [14.8, -76],
    [16.2, 236], // Part 4a: Motor berhelm datang lagi di mulut gang (625)
    [19.8, 250], // Part 4b: Budi berlari menyorotkan senter besar ke arah motor!
    [23.2, 282], // Part 5: Budi (512) bertanya tegas & pengendara (625) membuka kaca helm
    [26.8, 122], // Part 6: Lebar! Emak tepuk jidat (266) + Budi (482) + Pengendara pegang HP (625)
    [33.4, 120], // Part 7: Penutup hangat malam
    [39.0, 118],
  ]);

  const camY = sampleTrack(ct, [
    [0.0, 148],
    [6.8, 154],
    [15.6, 150],
    [22.4, 148],
    [28.5, 144],
    [39.0, 140],
  ]);

  // Subtle Dolly-zoom Vertigo divergence during suspenseful sprint & confrontation
  const vertigo =
    smoothstep(16.0, 20.5, ct) * (1 - smoothstep(26.2, 29.8, ct)) * 0.24;

  // Gentle Orbital parallax sweep in Parts 2-3
  const orbitPhase = interpolate(ct, [6.2, 12.2], [0, Math.PI * 2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });
  const orbitEnvelope =
    smoothstep(6.2, 7.2, ct) * (1 - smoothstep(11.2, 12.2, ct));
  const orbitShift = Math.sin(orbitPhase) * orbitEnvelope * 0.26;

  // =========================================================================
  // 2. NIGHT ATMOSPHERE & LIGHTING STATES
  // =========================================================================

  const bokehAmt =
    smoothstep(25.6, 27.8, ct) * (1 - smoothstep(34.8, 37.4, ct)) * 0.55;

  // Lampu teras: mati di awal (0..4.2), MENYALA di t=4.2..15.2 (bikin motor kabur!),
  // dimatikan Budi saat ngintip malam di Part 4a (22.0..29.6), lalu MENYALA hangat di Parts 5-7!
  const terasLightOn = clamp(
    smoothstep(4.2, 4.5, t) * (1 - smoothstep(21.6, 22.3, t)) +
      smoothstep(30.4, 31.4, t),
    0,
    1
  );

  // =========================================================================
  // 3. MOTORCYCLE, BUDI & EMAK ACTING STATES
  // =========================================================================

  // Motor trajectory:
  // Part 1: Berhenti diam di mulut gang (x=625) selama t=0..4.8 -> lampu teras nyala (4.2) -> tancap gas kabur ke kanan (x=1180) di t=4.8..7.8!
  // Part 4: Datang lagi dari kanan (x=1140 -> 625) di t=22.4..25.6 lalu berhenti diam di tempat sama (625) sampai akhir!
  const motorX = sampleTrack(t, [
    [0.0, 625],
    [4.7, 625],
    [7.8, 1180], // Tancap gas kabur!
    [22.2, 1160],
    [25.6, 625], // Datang lagi dan berhenti di tempat sama!
    [CHOREO_TOTAL_SEC, 625],
  ]);
  const motorXPrev = sampleTrack(t - 0.06, [
    [0.0, 625],
    [4.7, 625],
    [7.8, 1180],
    [22.2, 1160],
    [25.6, 625],
    [CHOREO_TOTAL_SEC, 625],
  ]);
  const motorVx = (motorX - motorXPrev) / 0.06;
  const motorMoving = clamp(Math.abs(motorVx) / 110, 0, 1);
  const motorRevBurst =
    smoothstep(4.6, 5.0, t) * (1 - smoothstep(7.4, 8.2, t));
  const motorMystery =
    smoothstep(0.4, 1.0, t) * (1 - smoothstep(4.6, 5.2, t)) +
    smoothstep(23.6, 24.4, t) * (1 - smoothstep(35.0, 35.8, t)) * 0.9;

  // Visor helm dibuka buru-buru di akhir Part 5 (t=35.4..37.0) tetap terbuka sampai selesai
  const motorVisorOpen = smoothstep(35.4, 37.0, t);
  // Pengendara pegang HP saat berhenti (Part 1 awal, Part 4 saat berhenti, dan memperlihatkan HP di Parts 5-7)
  const motorHoldPhone = clamp(
    (1 - smoothstep(4.4, 4.8, t)) * 0.9 + smoothstep(25.4, 26.2, t),
    0,
    1
  );
  // Pengendara melambai ramah di Part 7
  const motorWaveFriendly = smoothstep(47.4, 48.2, t);

  // Budi kinematics & acting
  const budiX = sampleTrack(t, BUDI_X_KEYS);
  const budiXPrev = sampleTrack(t - 0.06, BUDI_X_KEYS);
  const budiVx = (budiX - budiXPrev) / 0.06;
  const budiWalkAct = clamp(Math.abs(budiVx) / 72, 0, 1);
  const budiRunSprint =
    smoothstep(26.1, 26.5, t) * (1 - smoothstep(28.6, 29.1, t));
  const budiY = floorYAt(budiX) + 8;

  const emakX = sampleTrack(t, EMAK_SPEC.xKeys);

  // Budi menghadap kanan (+1) ke mulut gang di Part 1 & Parts 4-7, menghadap kiri (-1) ke Emak di Parts 2-3
  const budiFacing: 1 | -1 = t >= 8.8 && t < 22.0 ? -1 : 1;

  const budiConfused =
    smoothstep(1.2, 2.0, t) * (1 - smoothstep(8.6, 9.2, t)) * 0.9 +
    smoothstep(16.0, 16.8, t) * (1 - smoothstep(21.4, 22.0, t)) * 0.45;
  const budiHoldGear = smoothstep(10.4, 11.2, t);
  const budiShineFlashlight =
    smoothstep(26.2, 26.8, t) * (1 - smoothstep(38.8, 40.0, t));
  const budiAlertWave =
    smoothstep(9.2, 9.8, t) * (1 - smoothstep(14.4, 15.0, t)) * 0.75 +
    smoothstep(32.2, 32.8, t) * (1 - smoothstep(37.4, 38.0, t)) * 0.95;
  const budiBlush = smoothstep(44.2, 46.8, t);

  const budiLean = budiAlertWave * 0.16 + budiShineFlashlight * 0.14;

  const budiSmile = sampleTrack(t, [
    [0.0, 0.2],
    [15.6, 0.18],
    [32.2, 0.14],
    [40.8, 0.35],
    [47.0, 0.9], // Nyengir malu di penutup!
    [CHOREO_TOTAL_SEC, 0.92],
  ]);

  // Emak acting: tekan saklar lampu di t=3.8..4.8, TEPUK JIDAT di Part 6 (t=38.6..48.2)!
  const emakSwitchReach =
    smoothstep(3.8, 4.2, t) * (1 - smoothstep(4.8, 5.3, t));
  const emakFacepalm =
    smoothstep(38.6, 39.2, t) * (1 - smoothstep(48.2, 49.0, t));

  // =========================================================================
  // 4. 5-LAYER 2.5D PARALLAX & DIFFERENTIAL DOLLY-ZOOM TRANSFORMS
  // =========================================================================

  const dz = camZoom - 1.0;

  // L1: Far deep night sky, glowing moon, twinkling stars & distant treeline (parallax 0.15, blur 1.2px)
  const sc1 = clamp(1.04 + dz * 0.14 - vertigo * 0.1, 0.94, 1.22);
  const tx1 = -camX * 0.15 - orbitShift * 70;
  const ty1 = -camY * 0.15;

  // L2: Neighbor houses across gang with dim warm windows & night trees (parallax 0.35, blur 1.0px -> 3.0px)
  const sc2 = clamp(1.02 + dz * 0.42 - vertigo * 0.4, 0.78, 1.32);
  const tx2 = -camX * 0.35 - orbitShift * 42;
  const ty2 = -camY * 0.35;
  const blur2 = 1.0 + bokehAmt * 2.0;

  // L3: Main sharp stage — Teras Malam, Lampu Teras, Sudut Jalan, Mulut Gang & Motor Berhelm (parallax 0.60, blur 0)
  const sc3 = camZoom;
  const tx3 = -camX * 0.6;
  const ty3 = -camY * 0.6;

  // L4: Mid-near potted plants & drifting night light motes (parallax 1.0, blur 0.25px)
  const sc4 = clamp(1.0 + dz * 1.08 + vertigo * 0.18, 0.62, 2.35);
  const tx4 = -camX * 1.0 + orbitShift * 64;
  const ty4 = -camY * 1.0;

  // L5: Blurred foreground night foliage & vines (parallax 1.5 horiz, 0.55 vert, blur 3.5px)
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
  // RENDER 5-LAYER CONTINUOUS 2.5D VECTOR NIGHT WORLD
  // =========================================================================

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0f172a",
        overflow: "hidden",
      }}
    >
      {/* ================================================================= */}
      {/* L1: FAR NIGHT SKY, MOON, STARS, CLOUDS & DISTANT TREELINE         */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx1, ty1, sc1, 1.2)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="l1NightSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#020617" />
              <stop offset="52%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <radialGradient id="l1MoonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.88" />
              <stop offset="45%" stopColor="#93c5fd" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1e293b" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect
            x={-900}
            y={-900}
            width={2800}
            height={3100}
            fill="url(#l1NightSky)"
          />

          {/* Twinkling night stars */}
          {NIGHT_STARS.map((st, idx) => {
            const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.freq + st.ph));
            return (
              <circle
                key={idx}
                cx={st.x}
                cy={st.y}
                r={st.r}
                fill="#fef9c3"
                opacity={tw * 0.85}
              />
            );
          })}

          {/* Glowing night moon */}
          <g transform="translate(575, 290)">
            <circle cx={0} cy={0} r={148} fill="url(#l1MoonGlow)" />
            <circle cx={0} cy={0} r={38} fill="#fef9c3" />
            <circle cx={14} cy={-8} r={32} fill="#0f172a" opacity={0.85} />
          </g>

          {/* Soft drifting night clouds */}
          <g opacity={0.28}>
            <ellipse cx={160 + t * 1.4} cy={320} rx={165} ry={24} fill="#334155" />
            <ellipse cx={640 - t * 1.1} cy={275} rx={180} ry={22} fill="#475569" />
            <ellipse cx={910 + t * 1.2} cy={355} rx={150} ry={20} fill="#334155" />
          </g>

          {/* Distant dark neighborhood treeline */}
          {[-180, 60, 290, 510, 740, 980].map((tx, idx) => (
            <g key={idx} transform={`translate(${tx}, 678)`}>
              <circle cx={0} cy={0} r={92} fill="#0f172a" opacity={0.82} />
              <circle cx={62} cy={14} r={76} fill="#1e293b" opacity={0.76} />
            </g>
          ))}
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L2: NEIGHBORHOOD HOUSES ACROSS GANG AT NIGHT (parallax 0.35)      */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx2, ty2, sc2, blur2)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="nightGangWallGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <radialGradient id="l2BokehGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.82" />
              <stop offset="68%" stopColor="#fde047" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Swaying night trees */}
          {[-80, 210, 440, 660, 900, 1140].map((tx, idx) => {
            const sway = Math.sin(t * 1.4 + idx * 1.3) * 4;
            return (
              <g key={idx} transform={`translate(${tx + sway}, 532)`}>
                <circle cx={0} cy={0} r={74} fill="#064e3b" opacity={0.72} />
                <circle cx={46} cy={16} r={58} fill="#022c22" opacity={0.76} />
              </g>
            );
          })}

          {/* Neighbor houses across the gang with cozy warm lit windows */}
          {[370, 740, 1060].map((hx, idx) => (
            <g key={`nh-${idx}`} transform={`translate(${hx}, 564)`}>
              <rect
                x={-90}
                y={0}
                width={180}
                height={180}
                fill={idx === 1 ? "#1e293b" : "#273449"}
                stroke="#0f172a"
                strokeWidth={2.5}
              />
              <polygon
                points="-104,0 0,-64 104,0"
                fill="#0f172a"
              />
              <rect
                x={-52}
                y={40}
                width={38}
                height={46}
                rx={3}
                fill={idx % 2 === 0 ? "#fde68a" : "#334155"}
                opacity={idx % 2 === 0 ? 0.72 : 0.65}
                stroke="#0f172a"
                strokeWidth={2.5}
              />
              <rect
                x={14}
                y={40}
                width={38}
                height={46}
                rx={3}
                fill="#fef08a"
                opacity={0.58}
                stroke="#0f172a"
                strokeWidth={2.5}
              />
            </g>
          ))}

          {/* Tembok pagar seberang gang malam */}
          <rect
            x={-700}
            y={626}
            width={2500}
            height={300}
            fill="url(#nightGangWallGrad)"
          />
          <rect
            x={-700}
            y={616}
            width={2500}
            height={14}
            fill="#475569"
            stroke="#0f172a"
            strokeWidth={2}
          />

          {/* Soft night-lamp bokeh orbs during punchline */}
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
      {/* L3: MAIN SHARP STAGE — TERAS MALAM, SUDUT JALAN & MULUT GANG      */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx3, ty3, sc3, 0)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="terasLampBeam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.46" />
              <stop offset="65%" stopColor="#fde047" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="terasLampGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#fde047" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="streetLampBeam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.34" />
              <stop offset="70%" stopColor="#fde68a" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="senterBeamGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.78" />
              <stop offset="60%" stopColor="#fef08a" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#fef08a" stopOpacity="0.02" />
            </linearGradient>
            <radialGradient id="l3BokehSoft" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#fde68a" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Teras Ceramic Floor (x < TERAS_EDGE_X) */}
          <rect
            x={-900}
            y={FLOOR_BASE_Y - 22}
            width={TERAS_EDGE_X + 900}
            height={1400}
            fill={terasLightOn > 0.3 ? "#cbd5e1" : "#64748b"}
          />
          {Array.from({ length: 14 }, (_, col) =>
            Array.from({ length: 6 }, (_, row) => {
              if ((col + row) % 2 !== 0) return null;
              return (
                <rect
                  key={`teras-tile-${col}-${row}`}
                  x={-340 + col * 54}
                  y={FLOOR_BASE_Y - 22 + row * 42}
                  width={54}
                  height={42}
                  fill="#475569"
                  opacity={0.34}
                />
              );
            })
          )}

          {/* Sudut Jalan Paving (TERAS_EDGE_X .. MULUT_GANG_X) */}
          <rect
            x={TERAS_EDGE_X}
            y={FLOOR_BASE_Y - 22}
            width={MULUT_GANG_X - TERAS_EDGE_X}
            height={1400}
            fill="#475569"
          />
          {Array.from({ length: 4 }, (_, col) =>
            Array.from({ length: 6 }, (_, row) => (
              <rect
                key={`yard-pav-${col}-${row}`}
                x={TERAS_EDGE_X + 6 + col * 40}
                y={FLOOR_BASE_Y - 14 + row * 38}
                width={34}
                height={32}
                rx={3}
                fill="#64748b"
                opacity={0.42}
              />
            ))
          )}

          {/* Mulut Gang Night Asphalt Road (x >= MULUT_GANG_X) */}
          <rect
            x={MULUT_GANG_X}
            y={FLOOR_BASE_Y - 22}
            width={1500}
            height={1400}
            fill="#334155"
          />
          <line
            x1={MULUT_GANG_X + 24}
            y1={FLOOR_BASE_Y + 42}
            x2={1650}
            y2={FLOOR_BASE_Y + 42}
            stroke="#e2e8f0"
            strokeWidth={5}
            strokeDasharray="24 18"
            opacity={0.42}
          />

          {/* Plin / batas bawah dinding teras */}
          <rect
            x={-900}
            y={FLOOR_BASE_Y - 26}
            width={TERAS_EDGE_X + 900}
            height={10}
            fill="#451a03"
            opacity={0.8}
          />

          {/* Props Teras Malam, Lampu Teras, Sudut Jalan & Mulut Gang */}
          <TerasDanGangMalamProps t={t} terasLightOn={terasLightOn} />

          {/* Warm pool of light on floor when teras lamp is ON */}
          {terasLightOn > 0.04 && (
            <ellipse
              cx={LAMPU_TERAS_X + 18}
              cy={FLOOR_BASE_Y + 18}
              rx={210}
              ry={68}
              fill="#fde047"
              opacity={terasLightOn * 0.24}
            />
          )}

          {/* Pool of light on asphalt under street lamp at mulut gang */}
          <ellipse
            cx={652}
            cy={FLOOR_BASE_Y + 18}
            rx={175}
            ry={54}
            fill="#fde68a"
            opacity={0.16}
          />

          {/* Hero Prop: Motor + Pengendara Berhelm Penuh (berhenti diam -> tancap gas -> datang lagi -> buka kaca helm + HP!) */}
          <MotorPengendaraProp
            x={motorX}
            y={FLOOR_BASE_Y - 2}
            movingAmt={motorMoving}
            revBurstAmt={motorRevBurst}
            visorOpenAmt={motorVisorOpen}
            holdPhoneAmt={motorHoldPhone}
            waveFriendlyAmt={motorWaveFriendly}
            showMystery={motorMystery}
            t={t}
          />

          {/* Emak (kerudung ungu, tunik pink, DUA KAKI & DUA LENGAN UTUH + TEPUK JIDAT di Part 6!) */}
          <EmakFigure
            spec={EMAK_SPEC}
            t={t}
            facepalmAmt={emakFacepalm}
            switchReachAmt={emakSwitchReach}
          />

          {/* Budi (topi merah, baju biru, DUA KAKI & DUA LENGAN UTUH + Senter Besar + Peluit!) */}
          <RedScarfChild
            x={budiX}
            y={budiY}
            scale={0.68}
            t={t}
            facing={budiFacing}
            walkActivity={budiWalkAct}
            runSprint={budiRunSprint}
            holdGearAmt={budiHoldGear}
            shineFlashlightAmt={budiShineFlashlight}
            alertWave={budiAlertWave}
            leanForward={budiLean}
            smileLevel={budiSmile}
            confusedAmt={budiConfused}
            blushAmt={budiBlush}
          />

          {bokehAmt > 0.03 && (
            <g opacity={bokehAmt * 0.48}>
              {BOKEH_ORBS.slice(0, 10).map((orb, idx) => {
                const bx =
                  140 + (orb.x - 100) * 0.72 + Math.sin(t * 0.7 + orb.ph) * 8;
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
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#fef08a" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Potted teras & roadside plants along foreground edge */}
          {L4_POTS.map((p, idx) => (
            <g
              key={idx}
              transform={`translate(${p.x}, 1072) scale(${p.s * p.flip}, ${
                p.s
              })`}
            >
              <ellipse
                cx={0}
                cy={6}
                rx={32}
                ry={8}
                fill="rgba(2, 6, 23, 0.36)"
              />
              <polygon
                points="-24,-44 24,-44 18,4 -18,4"
                fill="#7c2d12"
                stroke="#431407"
                strokeWidth={2}
              />
              <rect
                x={-28}
                y={-52}
                width={56}
                height={10}
                rx={3}
                fill="#9a3412"
                stroke="#431407"
                strokeWidth={1.8}
              />
              <path
                d="M 0 -50 Q -32 -88, -38 -116 Q -10 -94, 0 -50 Z"
                fill="#14532d"
              />
              <path
                d="M 0 -50 Q 28 -92, 36 -118 Q 8 -92, 0 -50 Z"
                fill="#166534"
              />
              <path
                d="M 0 -50 Q -6 -104, 2 -134 Q 14 -98, 0 -50 Z"
                fill="#15803d"
              />
            </g>
          ))}

          {/* Floating night light motes / fireflies */}
          {NIGHT_MOTES.map((dm, idx) => {
            const age = t + dm.ph;
            const px = dm.x0 + dm.vx * t + Math.sin(age * 0.9) * 14;
            const py = dm.y0 + ((dm.vy * t) % 240) + Math.cos(age * 1.1) * 10;
            const blink =
              0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * dm.freq + dm.ph));
            const op = blink * 0.54;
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
      {/* L5: FOREGROUND (parallax 1.5, blur 3.5px): blurred night foliage  */}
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
            width={5400}
            height={800}
            fill="#020617"
            opacity={0.62}
          />

          {FG_FROND_CLUSTERS.map((cl, idx) => {
            const sway = Math.sin(t * 1.6 + idx * 0.9) * 8;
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
                      fill="#052e16"
                      opacity={0.8}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Hanging upper leafy vines */}
          <g fill="none" stroke="#022c22" strokeLinecap="round" opacity={0.65}>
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
                    fill="#064e3b"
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
                    fill="#064e3b"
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
            SKETSA #54 • BUDI &amp; EMAK
          </div>
          <div
            style={{
              color: "#ffd66b",
              fontSize: 48,
              fontWeight: 900,
              lineHeight: 1.16,
            }}
          >
            Sosok Berhelm di Depan Gang Setiap Malam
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
            Besok: Ember Penuh Air Padahal Atap Kering
          </div>
        </AbsoluteFill>
      )}

      {/* ================================================================= */}
      {/* CINEMATIC VIGNETTE (COZY MYSTERIOUS NIGHT MOOD)                   */}
      {/* ================================================================= */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        >
          <defs>
            <radialGradient id="edgeVignette" cx="50%" cy="48%" r="72%">
              <stop offset="54%" stopColor="#020617" stopOpacity="0" />
              <stop offset="100%" stopColor="#020617" stopOpacity={0.34} />
            </radialGradient>
            <radialGradient id="nightCoolKiss" cx="56%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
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
            fill="url(#nightCoolKiss)"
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
          Sketsa #54
        </div>
      )}
    </AbsoluteFill>
  );
};
