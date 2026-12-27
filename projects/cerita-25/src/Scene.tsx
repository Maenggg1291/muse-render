import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { WORDS1, type W } from "./words1";
import { WORDS2 } from "./words2";
import { WORDS3 } from "./words3";

export const FPS = 30;
export const TITLE_FRAMES = 90; // 3 detik layar judul

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Profil kedalaman 5 lapis 2.5D: kecepatan paralaks, rentang skala dolly, dan blur DoF
const DEPTH = {
  SKY: { parallax: 0.14, scaleStart: 1.02, scaleEnd: 1.14, blur: 1.6 },
  TOWER: { parallax: 0.36, scaleStart: 1.03, scaleEnd: 1.24, blur: 0.7 },
  HERO: { parallax: 0.64, scaleStart: 1.04, scaleEnd: 1.5, blur: 0 },
  ATMOSPHERE: { parallax: 1.0, scaleStart: 1.05, scaleEnd: 1.64, blur: 0.35 },
  FOREGROUND: { parallax: 1.48, scaleStart: 1.06, scaleEnd: 1.8, blur: 3.6 },
} as const;

// Titik fokus kamera interior menara jam kolonial
const CAMERA_ORIGIN = "50% 47%";

// Koordinat kunci adegan konsisten antar-bagian (kanvas vertikal 1080x1920)
const CLOCK_POS = { cx: 540, cy: 382, r: 212 } as const;
const BELL_POS = { cx: 406, pivotY: 576, bellY: 668, ropeTopY: 742, ropeLen: 468 } as const;
const GEAR_MAIN = { cx: 766, cy: 874, r: 96, teeth: 18 } as const;
const GEAR_UPPER = { cx: 644, cy: 778, r: 58, teeth: 12 } as const;
const GEAR_RIGHT = { cx: 888, cy: 962, r: 64, teeth: 14 } as const;
const GEAR_PINION = { cx: 676, cy: 968, r: 38, teeth: 10 } as const;
const DOOR_POS = { x: 148, y: 1118, w: 158, h: 256, cx: 227 } as const;
const DESK_POS = { x: 504, y: 1278, w: 392, h: 168 } as const;
const LAMP_POS = { x: 816, y: 1230 } as const;
const BOOK_POS = { x: 696, y: 1270 } as const;
const KEY_DESK_POS = { x: 594, y: 1274 } as const;
const KEY_FLOOR_POS = { x: 664, y: 1038 } as const;

// Angka Romawi muka jam raksasa (satu-satunya teks di dalam adegan)
const ROMAN_NUMERALS: ReadonlyArray<string> = [
  "XII",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
];

// Bintang malam di balik kaca muka jam & jendela celah menara: [x, y, r, baseOp, phase]
const NIGHT_STARS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [372, 248, 1.5, 0.5, 0.4],
  [428, 214, 1.4, 0.46, 1.3],
  [488, 266, 1.6, 0.52, 2.2],
  [616, 224, 1.5, 0.48, 0.9],
  [684, 268, 1.4, 0.44, 3.1],
  [726, 336, 1.3, 0.4, 1.8],
  [356, 362, 1.5, 0.45, 2.7],
  [412, 468, 1.4, 0.4, 3.9],
  [672, 456, 1.5, 0.42, 1.1],
  [524, 206, 1.3, 0.44, 2.5],
  [586, 294, 1.2, 0.36, 4.1],
  [456, 514, 1.4, 0.38, 0.7],
  [124, 594, 1.3, 0.36, 1.9],
  [952, 578, 1.4, 0.38, 2.8],
];

// Awan malam tipis melintas di balik kaca muka jam: [cx, cy, rx, ry, speed, phase, opacity]
const NIGHT_CLOUDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [432, 316, 148, 28, 3.4, 0.3, 0.38],
  [628, 364, 162, 30, 2.8, 1.7, 0.34],
  [506, 448, 174, 32, 3.9, 2.8, 0.32],
  [386, 492, 138, 26, 3.1, 0.9, 0.28],
  [664, 272, 140, 24, 2.6, 2.2, 0.3],
];

// Jejak kaki berdebu menaiki tangga batu melingkar di kiri (Bagian 1 sent 10):
// [x, y, rotDeg, scale]
const STAIR_FOOTPRINTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [216, 1356, -24, 0.86],
  [184, 1304, -18, 0.82],
  [222, 1252, -10, 0.78],
  [192, 1196, 8, 0.74],
  [234, 1138, 18, 0.7],
  [262, 1080, 24, 0.66],
  [298, 1022, 32, 0.62],
];

// Jejak kaki berdebu di lantai mezzanine atas menuju mesin jam (Bagian 2 sent 9-10 -> pudar Bagian 3 sent 8):
// [x, y, rotDeg, scale]
const UPPER_FOOTPRINTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [346, 1002, 78, 0.72],
  [404, 1020, 86, 0.75],
  [462, 1004, 88, 0.78],
  [520, 1024, 92, 0.8],
  [576, 1008, 86, 0.82],
  [626, 1026, 74, 0.84],
];

// Kabut tipis malam di dalam menara jam (Lapis 4):
// [cx, baseY, rx, ry, driftX, riseY, phase, baseOp]
const TOWER_MIST_PUFFS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number, number]
> = [
  [248, 720, 250, 56, 28, -10, 0.4, 0.22],
  [548, 640, 290, 64, -24, -12, 1.5, 0.24],
  [828, 820, 260, 58, 22, -10, 2.4, 0.22],
  [316, 1060, 290, 62, -26, -12, 0.9, 0.25],
  [712, 1120, 310, 66, 24, -10, 2.0, 0.24],
  [520, 1370, 360, 74, -20, -8, 3.1, 0.22],
  [540, 440, 220, 48, 18, -10, 1.2, 0.2],
];

// Partikel debu halus melayang di sorot cahaya bulan & lampu amber (Lapis 4):
// [x, y, r, dx, dy, phase, baseOp]
const FLOATING_DUST_MOTES: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [184, 420, 2.2, 18, -14, 0.3, 0.56],
  [292, 540, 2.5, -14, -18, 1.2, 0.64],
  [376, 468, 2.1, 16, -16, 2.1, 0.62],
  [448, 594, 2.6, -16, -18, 0.8, 0.7],
  [518, 492, 2.4, 18, -14, 2.9, 0.72],
  [584, 624, 2.7, -14, -20, 1.6, 0.74],
  [652, 526, 2.3, 16, -18, 3.5, 0.7],
  [734, 672, 2.8, -18, -16, 0.6, 0.74],
  [814, 594, 2.5, 20, -18, 2.4, 0.68],
  [892, 748, 2.4, -16, -20, 4.1, 0.64],
  [226, 868, 2.4, 16, -18, 3.1, 0.64],
  [354, 948, 2.2, -18, -14, 4.4, 0.62],
  [472, 886, 2.7, 14, -20, 1.9, 0.74],
  [578, 842, 2.6, -12, -22, 2.6, 0.76],
  [674, 918, 2.5, 16, -18, 1.0, 0.76],
  [768, 982, 2.8, -16, -16, 3.8, 0.78],
  [852, 912, 2.4, 14, -20, 1.7, 0.7],
  [924, 1044, 2.2, -18, -14, 4.2, 0.6],
  [192, 1164, 2.5, 18, -18, 0.5, 0.62],
  [308, 1214, 2.6, -14, -16, 2.2, 0.68],
  [436, 1252, 2.3, 16, -18, 3.3, 0.64],
  [556, 1188, 2.7, -12, -18, 1.4, 0.72],
  [698, 1218, 2.8, 18, -16, 4.6, 0.76],
  [792, 1246, 2.9, -16, -20, 2.7, 0.78],
  [868, 1196, 2.5, 14, -18, 0.9, 0.72],
  [504, 344, 2.1, -14, -12, 1.3, 0.6],
  [602, 372, 2.3, 16, -14, 3.6, 0.62],
  [482, 1368, 2.4, -14, -16, 3.9, 0.58],
  [634, 1384, 2.5, 12, -14, 1.8, 0.58],
  [748, 1316, 2.7, -14, -22, 0.4, 0.74],
  [412, 742, 2.3, 14, -18, 2.3, 0.66],
  [612, 1048, 2.6, -15, -16, 0.7, 0.72],
];

// Partikel debu lensa & bokeh foreground (Lapis 5): [x, y, r, dx, dy, phase, opacity]
const FORE_LENS_DUST: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [104, 384, 12.5, 20, -18, 0.4, 0.16],
  [252, 692, 9.5, -16, -16, 1.7, 0.14],
  [888, 438, 13.0, 22, -20, 2.8, 0.16],
  [954, 920, 10.5, -18, -18, 4.1, 0.15],
  [158, 1286, 12.0, 22, -22, 1.1, 0.16],
  [818, 1348, 9.2, -14, -18, 3.3, 0.14],
  [512, 286, 8.5, 16, -14, 5.0, 0.13],
  [652, 1214, 10.2, -20, -18, 0.9, 0.14],
  [88, 862, 11.2, 18, -16, 2.3, 0.15],
  [986, 1418, 9.8, -20, -18, 4.5, 0.14],
  [364, 1442, 8.4, 14, -16, 1.9, 0.12],
  [744, 344, 10.0, -16, -14, 3.7, 0.13],
];

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const easeInOut = (x: number): number => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Integral halus dari smoothstep untuk percepatan putaran roda gigi & jarum tanpa lonjakan
const smoothRampIntegral = (x: number, tStart: number, rampDur: number): number => {
  if (x <= tStart) return 0;
  const u = x - tStart;
  if (u <= rampDur) {
    const p = u / rampDur;
    return rampDur * p * p * p * (1 - 0.5 * p);
  }
  return 0.5 * rampDur + (u - rampDur);
};

// Generator deterministik path SVG roda gigi besi kolonial
const buildGearPath = (teeth: number, outerR: number, rootR: number): string => {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.14;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.54;
    const a4 = a0 + step * 0.74;
    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    const p1x = Math.cos(a1) * outerR;
    const p1y = Math.sin(a1) * outerR;
    const p2x = Math.cos(a2) * outerR;
    const p2y = Math.sin(a2) * outerR;
    const p3x = Math.cos(a3) * rootR;
    const p3y = Math.sin(a3) * rootR;
    const p4x = Math.cos(a4) * rootR;
    const p4y = Math.sin(a4) * rootR;
    pts.push(
      `${i === 0 ? "M" : "L"}${p0x.toFixed(1)},${p0y.toFixed(1)}`,
      `L${p1x.toFixed(1)},${p1y.toFixed(1)}`,
      `L${p2x.toFixed(1)},${p2y.toFixed(1)}`,
      `L${p3x.toFixed(1)},${p3y.toFixed(1)}`,
      `L${p4x.toFixed(1)},${p4y.toFixed(1)}`
    );
  }
  return `${pts.join(" ")} Z`;
};

const GEAR_PATH_MAIN = buildGearPath(GEAR_MAIN.teeth, GEAR_MAIN.r, GEAR_MAIN.r - 15);
const GEAR_PATH_UPPER = buildGearPath(GEAR_UPPER.teeth, GEAR_UPPER.r, GEAR_UPPER.r - 12);
const GEAR_PATH_RIGHT = buildGearPath(GEAR_RIGHT.teeth, GEAR_RIGHT.r, GEAR_RIGHT.r - 12);
const GEAR_PATH_PINION = buildGearPath(GEAR_PINION.teeth, GEAR_PINION.r, GEAR_PINION.r - 9);

// Perapihan deterministik in-memory untuk outlier timestamp per kalimat (tanpa ubah berkas words)
const sanitizeWords = (raw: readonly W[]): W[] => {
  const out: W[] = raw.map((item) => ({ ...item }));
  let idx = 0;
  while (idx < out.length) {
    const sent = out[idx].sent;
    let endIdx = idx;
    while (endIdx + 1 < out.length && out[endIdx + 1].sent === sent) {
      endIdx++;
    }
    const sentStart = out[idx].start;
    const sentEnd = out[endIdx].end;
    const count = endIdx - idx + 1;
    let prevStart = sentStart;
    for (let k = idx; k <= endIdx; k++) {
      const expected = sentStart + ((sentEnd - sentStart) * (k - idx)) / Math.max(1, count);
      if (out[k].start < prevStart || out[k].start > sentEnd) {
        out[k].start = Math.max(prevStart, Number(expected.toFixed(2)));
      }
      if (out[k].end < out[k].start || out[k].end > sentEnd + 0.05) {
        const nextExpected =
          sentStart + ((sentEnd - sentStart) * (k - idx + 1)) / Math.max(1, count);
        out[k].end = Math.max(out[k].start + 0.08, Number(nextExpected.toFixed(2)));
      }
      prevStart = out[k].start;
    }
    idx = endIdx + 1;
  }
  return out;
};

const CLEAN_WORDS1 = sanitizeWords(WORDS1);
const CLEAN_WORDS2 = sanitizeWords(WORDS2);
const CLEAN_WORDS3 = sanitizeWords(WORDS3);

// Ambil waktu mulai dan selesai tiap kalimat dari larik words (sent 0..10)
const getSentBounds = (words: readonly W[]): { starts: number[]; ends: number[] } => {
  const starts: number[] = [];
  const ends: number[] = [];
  for (const item of words) {
    if (starts[item.sent] === undefined) {
      starts[item.sent] = item.start;
    }
    ends[item.sent] = item.end;
  }
  return { starts, ends };
};

const BOUNDS1 = getSentBounds(CLEAN_WORDS1);
const BOUNDS2 = getSentBounds(CLEAN_WORDS2);
const BOUNDS3 = getSentBounds(CLEAN_WORDS3);

// Susun keyframe waktu kamera per kalimat dengan jeda transisi minimal 0.55s agar pan/zoom selalu halus
const buildCamTimes = (starts: readonly number[], ends: readonly number[]): number[] => {
  const out: number[] = [-3.0];
  for (let i = 0; i < starts.length; i++) {
    const prev = out[out.length - 1];
    const startKey =
      i === 0 ? starts[i] : Math.max(starts[i], Math.min(ends[i] - 0.35, prev + 0.55));
    const endKey = Math.max(ends[i], startKey + 0.3);
    out.push(startKey, endKey);
  }
  out.push(ends[ends.length - 1] + 1.8);
  return out;
};

// Interpolasi mulus antar-keyframe waktu (narTime -> nilai) untuk kamera & properti tiap beat
const smoothTimeline = (
  x: number,
  times: readonly number[],
  values: readonly number[]
): number => {
  if (x <= times[0]) return values[0];
  const last = times.length - 1;
  if (x >= times[last]) return values[last];
  for (let i = 0; i < last; i++) {
    if (x >= times[i] && x <= times[i + 1]) {
      const span = Math.max(0.0001, times[i + 1] - times[i]);
      const p = easeInOut((x - times[i]) / span);
      return values[i] + (values[i + 1] - values[i]) * p;
    }
  }
  return values[last];
};

// Interpolasi warna RGB deterministik
const mixRgba = (
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  mix: number,
  alpha: number
): string => {
  const m = clamp01(mix);
  const r = Math.round(a[0] + (b[0] - a[0]) * m);
  const g = Math.round(a[1] + (b[1] - a[1]) * m);
  const bl = Math.round(a[2] + (b[2] - a[2]) * m);
  return `rgba(${r}, ${g}, ${bl}, ${clamp01(alpha).toFixed(3)})`;
};

const layerStyle = (
  camX: number,
  camY: number,
  dolly: number,
  cfg: { parallax: number; scaleStart: number; scaleEnd: number; blur: number }
): React.CSSProperties => {
  const tx = camX * cfg.parallax;
  const ty = camY * cfg.parallax;
  const scale = cfg.scaleStart + (cfg.scaleEnd - cfg.scaleStart) * dolly;
  return {
    position: "absolute",
    inset: 0,
    transformOrigin: CAMERA_ORIGIN,
    transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
    filter: cfg.blur > 0 ? `blur(${cfg.blur}px)` : undefined,
    willChange: "transform",
  };
};

// ============================================================================
// STATUS ADEGAN DETERMINISTIK PER BAGIAN & BEAT KALIMAT
// ============================================================================
interface SceneState {
  camX: number;
  camY: number;
  dolly: number;
  clockMinuteDeg: number; // sudut jarum menit (0 = XII, negatif = sebelum XII)
  clockHourDeg: number; // sudut jarum jam (0 = XII)
  clockGlow: number; // 0..1 pendar biru bulan pucat / hangat akhir di muka jam
  gearDetached: number; // 0 terpasang lurus di poros, 1 terlepas miring turun sedikit
  gearSpinDeg: number; // akumulasi sudut putar roda gigi utama (derajat)
  gearGrind: number; // 0..1 getaran roda gigi berderit (B2 sent 10)
  bellSwingDeg: number; // ayunan lonceng tembaga (derajat)
  bellVibrate: number; // 0..1 getaran halus badan lonceng saat berdentang
  chimeWave: number; // 0..1 intensitas gelombang bunyi melingkar dari lonceng
  chimeCalm: number; // 0..1 karakter gelombang bunyi tenang/hangat (B3 sent 6)
  ropeSwingAmp: number; // 0..1 amplitudo ayunan tali rami
  ropeSwingFreq: number; // frekuensi ayunan tali rami
  doorOpen: number; // 0..1 bukaan pintu besi menuju tangga batu
  deskLampPower: number; // 0..1 cahaya lampu amber pos jaga
  archiveBookOpen: number; // 0 tertutup, 1 terbuka di meja pos
  archiveBookGlow: number; // 0..1 pendar amber buku arsip tua (B2 sent 0-2)
  keyVisible: number; // 0..1 opasitas kunci kuningan besar
  keyX: number;
  keyY: number;
  keyRot: number;
  keyScale: number;
  keyGlow: number;
  flashlightPower: number; // 0..1 sorot senter menyapu (B1 sent 3-4, B2 sent 7)
  flashlightX: number;
  flashlightY: number;
  stairFootprints: number; // 0..7 jumlah jejak kaki berdebu di tangga batu kiri
  stairFootprintsOp: number; // 0..1 opasitas jejak tangga
  upperFootprints: number; // 0..6 jumlah jejak kaki berdebu di lantai mesin atas
  upperFootprintsOp: number; // 0..1 opasitas jejak lantai atas
  windSweep: number; // 0..1 hembusan angin malam penghapus jejak (B3 sent 8)
  dustDensity: number; // 0..1 kepadatan kabut & debu melayang
  warmPeace: number; // 0..1 suasana hangat tenang akhir B3
  dreadDim: number; // 0..0.46 penggelapan dramatis bertahap
  coldPulse: number; // 0..1 nuansa biru dingin mencekam
}

const computeSceneState = (part: number, t: number, narTime: number): SceneState => {
  const nt = Math.max(-3, narTime);
  const breatheX = Math.sin(t * 0.48) * 3.0;
  const breatheY = Math.cos(t * 0.39) * 2.2;

  // --- BAGIAN 1: POS JAGA, KUNCI KUNINGAN, SENTER KE MUKA JAM & RODA GIGI, LONCENG, PINTU, JEJAK ---
  if (part === 1) {
    const s = BOUNDS1.starts;
    const e = BOUNDS1.ends;
    const camTimes = buildCamTimes(s, e);
    const camX =
      smoothTimeline(nt, camTimes, [
        10, 6, -12, -138, -158, 128, 152, 8, -14, -196, -218, -124, -108, 118, 102, 86, 76, -146,
        -154, 224, 236, 212, 186, 172,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        24, 20, 4, -242, -264, -138, -112, 298, 316, 46, 26, -228, -242, 186, 210, 224, 238, -258,
        -268, -224, -206, -118, -76, -64,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.06, 0.08, 0.16, 0.54, 0.64, 0.4, 0.46, 0.52, 0.58, 0.66, 0.72, 0.44, 0.48, 0.58, 0.64,
      0.7, 0.74, 0.64, 0.7, 0.62, 0.68, 0.66, 0.56, 0.5,
    ]);

    // Kunci kuningan besar muncul di meja pos (sent 1), lalu menghilang memudar (sent 8)
    const keyAppear = smoothTimeline(nt, [s[1] - 0.1, s[1] + 0.75], [0, 1]);
    const keyVanish = smoothTimeline(nt, [s[8] + 0.2, e[8] - 0.15], [1, 0]);
    const keyVisible = keyAppear * keyVanish;
    const keyGlow =
      smoothTimeline(nt, [s[1], s[1] + 0.8, e[1], s[2]], [0, 0.92, 0.68, 0.22]) +
      smoothTimeline(nt, [s[8] - 0.1, s[8] + 0.35, e[8]], [0, 0.45, 0]);

    // Sorot senter menyapu muka jam berhenti (sent 3) & roda gigi berkarat (sent 4)
    const flashlightPower = smoothTimeline(
      nt,
      [s[3] - 0.25, s[3] + 0.4, e[4] - 0.15, e[4] + 0.55],
      [0, 0.92, 0.9, 0]
    );
    const flashlightX =
      smoothTimeline(
        nt,
        [s[3], s[3] + 1.1, e[3], s[4] + 0.6, e[4]],
        [436, 568, 636, 754, 834]
      ) +
      Math.sin(t * 1.7) * 8;
    const flashlightY =
      smoothTimeline(
        nt,
        [s[3], s[3] + 1.1, e[3], s[4] + 0.6, e[4]],
        [430, 356, 404, 846, 932]
      ) +
      Math.cos(t * 1.4) * 6;

    // Lonceng berayun + bergetar berdentang dengan gelombang bunyi melingkar halus (sent 6-7)
    const chimeEnv = smoothTimeline(
      nt,
      [s[6] + 0.35, s[6] + 1.0, e[6], e[7] - 0.1, e[7] + 0.8],
      [0, 0.96, 0.92, 0.98, 0]
    );
    const bellSwingDeg = Math.sin(t * 3.1) * 18 * chimeEnv + Math.sin(t * 0.7) * 1.2;
    const bellVibrate = chimeEnv * (0.55 + 0.45 * Math.sin(t * 14));
    const ropeSwingAmp = smoothTimeline(
      nt,
      [s[6] + 0.3, s[6] + 1.1, e[7], e[7] + 1.4],
      [0.05, 0.62, 0.68, 0.18]
    );

    // Pintu besi tangga batu terbuka pelan (sent 9)
    const doorOpen = smoothTimeline(nt, [s[9] - 0.05, e[9] + 0.15], [0, 0.84]);

    // Jejak kaki berdebu muncul satu per satu di tangga batu menuju atas (sent 10)
    const stairFootprints = smoothTimeline(
      nt,
      [s[10] - 0.05, s[10] + 0.15, e[10] - 0.1, e[10] + 0.5],
      [0, 0.7, 7, 7]
    );

    return {
      camX,
      camY,
      dolly,
      clockMinuteDeg: -24, // berhenti di 11:56
      clockHourDeg: -2,
      clockGlow: smoothTimeline(nt, [-3, s[3], s[6], e[10]], [0.58, 0.84, 0.74, 0.66]),
      gearDetached: 0,
      gearSpinDeg: 0,
      gearGrind: 0,
      bellSwingDeg,
      bellVibrate,
      chimeWave: chimeEnv,
      chimeCalm: 0,
      ropeSwingAmp,
      ropeSwingFreq: 2.9,
      doorOpen,
      deskLampPower: smoothTimeline(nt, [-3, s[5], s[8], e[10]], [0.82, 0.78, 0.68, 0.6]),
      archiveBookOpen: 0,
      archiveBookGlow: 0,
      keyVisible,
      keyX: KEY_DESK_POS.x,
      keyY: KEY_DESK_POS.y,
      keyRot: -18,
      keyScale: 1,
      keyGlow: clamp01(keyGlow),
      flashlightPower,
      flashlightX,
      flashlightY,
      stairFootprints,
      stairFootprintsOp: stairFootprints > 0.05 ? 1 : 0,
      upperFootprints: 0,
      upperFootprintsOp: 0,
      windSweep: 0,
      dustDensity: smoothTimeline(nt, [-3, s[4], s[6], e[10]], [0.54, 0.78, 0.84, 0.88]),
      warmPeace: 0,
      dreadDim: smoothTimeline(nt, [-3, s[6], s[8], e[10], e[10] + 1.5], [0.04, 0.12, 0.18, 0.24, 0.3]),
      coldPulse: smoothTimeline(nt, [s[2], s[6], s[8], s[10]], [0.12, 0.56, 0.72, 0.84]),
    };
  }

  // --- BAGIAN 2: BUKU ARSIP AMBER, RODA GIGI TERLEPAS, LONCENG, NAIK TANGGA, TALI, KUNCI & DERIT ---
  if (part === 2) {
    const s = BOUNDS2.starts;
    const e = BOUNDS2.ends;
    const camTimes = buildCamTimes(s, e);
    const camX =
      smoothTimeline(nt, camTimes, [
        -148, -158, -172, -182, -176, -158, -138, -206, -216, -158, -108, 108, 114, 224, 182, 68,
        48, 112, 118, -74, -158, -198, -206, -184,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        -246, -258, -274, -278, -268, -214, -162, 42, 24, 128, 152, 198, 212, -178, 86, 196, 184,
        14, -6, -48, -56, -44, -38, -24,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.54, 0.58, 0.68, 0.74, 0.72, 0.64, 0.56, 0.7, 0.76, 0.52, 0.44, 0.6, 0.68, 0.54, 0.6, 0.44,
      0.48, 0.64, 0.68, 0.64, 0.72, 0.78, 0.74, 0.66,
    ]);

    // Buku arsip tua terbuka di meja berpendar amber (sent 0-2)
    const archiveBookGlow = smoothTimeline(
      nt,
      [-3, s[0], s[1] + 0.5, e[2] - 0.1, s[3] + 0.4],
      [0.35, 0.78, 1.0, 0.88, 0.2]
    );

    // Roda gigi utama terlepas miring jatuh sedikit (sent 3) dan tetap terlepas hingga akhir B2
    const gearDetached = smoothTimeline(nt, [s[3] + 0.35, e[3] + 0.15], [0, 1]);

    // Lonceng berdentang lagi (sent 5)
    const chimeEnv = smoothTimeline(
      nt,
      [s[5] + 0.25, s[5] + 0.9, e[5] - 0.1, e[5] + 0.75],
      [0, 0.96, 0.9, 0]
    );
    const bellSwingDeg = Math.sin(t * 3.2) * 17 * chimeEnv + Math.sin(t * 0.9) * 1.4;
    const bellVibrate = chimeEnv * (0.5 + 0.5 * Math.sin(t * 14));

    // Ruang lonceng kosong disapu sorot senter (sent 7)
    const flashlightPower = smoothTimeline(
      nt,
      [s[7] - 0.2, s[7] + 0.35, e[7] - 0.1, s[8] + 0.35],
      [0, 0.94, 0.9, 0]
    );
    const flashlightX =
      smoothTimeline(nt, [s[7], s[7] + 1.0, s[7] + 1.9, e[7]], [276, 464, 686, 520]) +
      Math.sin(t * 1.9) * 10;
    const flashlightY =
      smoothTimeline(nt, [s[7], s[7] + 1.0, s[7] + 1.9, e[7]], [680, 616, 672, 728]) +
      Math.cos(t * 1.6) * 8;

    // Tali lonceng berayun kencang tanpa angin (sent 8)
    const ropeSwingAmp = smoothTimeline(
      nt,
      [-3, s[5] + 0.3, e[5], s[8] - 0.15, s[8] + 0.45, e[8], e[10]],
      [0.08, 0.52, 0.42, 0.28, 1.0, 0.96, 0.72]
    );
    const ropeSwingFreq = smoothTimeline(nt, [s[7], s[8] + 0.3, e[10]], [2.8, 5.2, 4.4]);

    // Roda gigi berderit bergetar di dekat kunci kuningan pada lantai atas (sent 10)
    const gearGrind = smoothTimeline(nt, [s[10] - 0.1, s[10] + 0.5, e[10], e[10] + 0.8], [0, 0.96, 1.0, 0.75]);

    return {
      camX,
      camY,
      dolly,
      clockMinuteDeg: -24,
      clockHourDeg: -2,
      clockGlow: smoothTimeline(nt, [-3, s[3], s[5], e[10]], [0.62, 0.68, 0.78, 0.68]),
      gearDetached,
      gearSpinDeg: 0,
      gearGrind,
      bellSwingDeg,
      bellVibrate,
      chimeWave: chimeEnv,
      chimeCalm: 0,
      ropeSwingAmp,
      ropeSwingFreq,
      doorOpen: 0.84,
      deskLampPower: smoothTimeline(nt, [-3, s[2], s[5], e[10]], [0.88, 0.92, 0.7, 0.62]),
      archiveBookOpen: 1,
      archiveBookGlow,
      keyVisible: 1,
      keyX: KEY_FLOOR_POS.x,
      keyY: KEY_FLOOR_POS.y,
      keyRot: -26,
      keyScale: 1.04,
      keyGlow: smoothTimeline(nt, [s[9], s[10] + 0.3, e[10]], [0.22, 0.76, 0.84]),
      flashlightPower,
      flashlightX,
      flashlightY,
      stairFootprints: 7,
      stairFootprintsOp: 0.88,
      upperFootprints: 6,
      upperFootprintsOp: smoothTimeline(nt, [-3, s[9] - 0.2, s[9] + 0.4, e[10]], [0.76, 0.82, 1.0, 0.96]),
      windSweep: 0,
      dustDensity: smoothTimeline(nt, [-3, s[3], s[8], e[10]], [0.58, 0.74, 0.86, 0.9]),
      warmPeace: 0,
      dreadDim: smoothTimeline(nt, [-3, s[3], s[5], s[8], e[10], e[10] + 1.5], [0.06, 0.14, 0.2, 0.24, 0.28, 0.34]),
      coldPulse: smoothTimeline(nt, [-3, s[3], s[5], s[8], e[10]], [0.16, 0.42, 0.66, 0.86, 0.9]),
    };
  }

  // --- BAGIAN 3: KUNCI MELAYANG, RODA GIGI TERPASANG, MESIN & JAM BERGERAK, LONCENG TENANG, ANGIN, DAMAI ---
  const s = BOUNDS3.starts;
  const e = BOUNDS3.ends;
  const camTimes = buildCamTimes(s, e);
  const camX =
    smoothTimeline(nt, camTimes, [
      -128, -112, -84, 72, 92, -62, -96, -168, -182, -204, -210, -188, -108, 102, 112, 108, 104,
      -54, -92, -16, 0, 0, 0, 0,
    ]) + breatheX;
  const camY =
    smoothTimeline(nt, camTimes, [
      36, 46, 62, 148, 168, 174, 188, -58, -42, 22, 34, 42, 138, 198, 214, 24, 8, -52, -46, 218,
      236, 116, 68, 56,
    ]) + breatheY;
  const dolly = smoothTimeline(nt, camTimes, [
    0.44, 0.42, 0.38, 0.44, 0.48, 0.44, 0.48, 0.7, 0.74, 0.76, 0.78, 0.74, 0.56, 0.58, 0.62, 0.58,
    0.54, 0.56, 0.52, 0.38, 0.32, 0.2, 0.1, 0.08,
  ]);

  // Kunci terangkat melayang halus dari lantai (sent 3) lalu mendekat ke poros mesin & memutar (sent 5)
  const keyLift = smoothTimeline(nt, [s[3] + 0.1, e[3] + 0.1], [0, 1]);
  const keyToAxle = smoothTimeline(nt, [s[4] + 1.2, s[5] + 0.55], [0, 1]);
  const liftHoverX = KEY_FLOOR_POS.x + 28 * keyLift;
  const liftHoverY = KEY_FLOOR_POS.y - 106 * keyLift + Math.sin(t * 2.2) * 5 * keyLift * (1 - keyToAxle);
  const keyX = liftHoverX + (GEAR_MAIN.cx - liftHoverX) * keyToAxle;
  const keyY = liftHoverY + (GEAR_MAIN.cy - liftHoverY) * keyToAxle;
  const keyTurn = smoothTimeline(nt, [s[5] + 0.45, e[5] - 0.1], [0, 195]);
  const keyRot = -26 * (1 - keyLift) + keyTurn;
  const keyVisible = smoothTimeline(nt, [-3, e[5] + 0.1, s[6] + 0.35], [1, 1, 0]);
  const keyGlow = smoothTimeline(
    nt,
    [-3, s[3], s[3] + 0.7, s[5] + 0.5, e[5], s[6]],
    [0.35, 0.45, 0.94, 0.96, 0.72, 0]
  );

  // Roda gigi lepas terpasang kembali ke porosnya (sent 4)
  const gearDetached = smoothTimeline(nt, [s[4] + 0.2, e[4] - 0.15], [1, 0]);

  // Mesin mulai berputar mulus & jarum jam bergerak (sent 5+)
  const spinUnit = smoothRampIntegral(nt, s[5] + 0.55, 1.35);
  const gearSpinDeg = spinUnit * 22;
  const clockMinuteDeg = -24 + smoothRampIntegral(nt, s[5] + 0.75, 1.4) * 3.1;
  const clockHourDeg = -2 + smoothRampIntegral(nt, s[5] + 0.75, 1.4) * 0.26;

  // Lonceng berdentang tenang dengan gelombang lembut (sent 6)
  const calmChimeEnv = smoothTimeline(
    nt,
    [s[6] + 0.15, s[6] + 0.75, e[6] - 0.1, e[6] + 0.9],
    [0, 0.88, 0.82, 0]
  );
  const bellSwingDeg = Math.sin(t * 2.4) * 11 * calmChimeEnv;
  const bellVibrate = calmChimeEnv * 0.35;

  // Tali lonceng berhenti berayun perlahan (sent 7)
  const ropeSwingAmp = smoothTimeline(
    nt,
    [-3, s[3], s[6], s[7] - 0.1, e[7] - 0.15, e[7] + 0.3],
    [0.64, 0.52, 0.44, 0.38, 0.04, 0]
  );

  // Angin malam menyapu jejak debu hingga memudar bersih (sent 8)
  const windSweep = smoothTimeline(
    nt,
    [s[8] - 0.15, s[8] + 0.55, e[8] - 0.2, e[8] + 0.65],
    [0, 1, 0.92, 0]
  );
  const footprintsFade = smoothTimeline(nt, [s[8] + 0.1, e[8] + 0.05], [1, 0]);

  // Cahaya menghangat tenang, muka jam bercahaya lembut akhir (sent 9-10)
  const warmPeace = smoothTimeline(nt, [s[6], s[8], s[9], s[10], e[10] + 0.6], [0, 0.24, 0.58, 0.9, 1]);

  return {
    camX,
    camY,
    dolly,
    clockMinuteDeg,
    clockHourDeg,
    clockGlow: smoothTimeline(nt, [-3, s[5], s[6], s[9], e[10]], [0.64, 0.76, 0.86, 0.94, 1.0]),
    gearDetached,
    gearSpinDeg,
    gearGrind: smoothTimeline(nt, [-3, s[0] + 0.6], [0.22, 0]),
    bellSwingDeg,
    bellVibrate,
    chimeWave: calmChimeEnv,
    chimeCalm: 1,
    ropeSwingAmp,
    ropeSwingFreq: 3.1,
    doorOpen: 0.84,
    deskLampPower: 0.72 + warmPeace * 0.26,
    archiveBookOpen: 1,
    archiveBookGlow: 0.26 + warmPeace * 0.38,
    keyVisible,
    keyX,
    keyY,
    keyRot,
    keyScale: 1.04 + keyLift * 0.12 - keyToAxle * 0.16,
    keyGlow,
    flashlightPower: 0,
    flashlightX: CLOCK_POS.cx,
    flashlightY: CLOCK_POS.cy,
    stairFootprints: 7,
    stairFootprintsOp: 0.86 * footprintsFade,
    upperFootprints: 6,
    upperFootprintsOp: 0.92 * footprintsFade,
    windSweep,
    dustDensity: smoothTimeline(nt, [-3, s[5], s[8], s[10]], [0.82, 0.68, 0.56, 0.34]),
    warmPeace,
    dreadDim: smoothTimeline(nt, [-3, s[0] + 1.2, s[5], s[9]], [0.26, 0.14, 0.05, 0]),
    coldPulse: smoothTimeline(nt, [-3, s[2], s[5], s[8]], [0.42, 0.24, 0.08, 0]),
  };
};

// ============================================================================
// LAPIS 1: LANGIT MALAM BIRU DINGIN, BULAN PUCAT, AWAN TIPIS DI BALIK KACA MUKA JAM
// ============================================================================
const Layer1MidnightSky: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const skyTop = mixRgba([4, 10, 24], [18, 28, 48], peace, 1);
  const skyMid = mixRgba([11, 24, 48], [42, 50, 74], peace, 1);
  const skyBot = mixRgba([18, 36, 62], [84, 72, 74], peace, 1);

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <defs>
        <linearGradient id="l1_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="56%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <radialGradient id="l1_moonGlow" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba([226, 240, 255], [255, 236, 202], peace * 0.72, 0.66)}
          />
          <stop
            offset="44%"
            stopColor={mixRgba([124, 168, 220], [228, 190, 146], peace * 0.72, 0.26)}
          />
          <stop offset="100%" stopColor="rgba(12, 24, 44, 0)" />
        </radialGradient>
      </defs>

      {/* Latar langit malam luas di balik bukaan kaca jam & celah menara */}
      <rect x="-420" y="-360" width="1920" height="2640" fill="url(#l1_skyGrad)" />

      {/* Bintang malam deterministik */}
      <g>
        {NIGHT_STARS.map(([x, y, r, baseOp, phase], i) => {
          const op = baseOp * (0.68 + 0.32 * Math.sin(t * 1.05 + phase));
          return <circle key={i} cx={x} cy={y} r={r} fill="#e0f0ff" opacity={op.toFixed(3)} />;
        })}
      </g>

      {/* Bulan pucat bersinar di balik kaca muka jam raksasa */}
      <g>
        <circle cx="556" cy="348" r="245" fill="url(#l1_moonGlow)" />
        <circle
          cx="556"
          cy="348"
          r="56"
          fill={mixRgba([224, 238, 252], [255, 244, 222], peace * 0.6, 0.94)}
        />
        <circle cx="540" cy="336" r="14" fill="#b4c8dc" opacity="0.26" />
        <circle cx="574" cy="360" r="10.5" fill="#a8bcd0" opacity="0.22" />
        <circle cx="560" cy="324" r="7.5" fill="#c2d4e6" opacity="0.2" />
      </g>

      {/* Awan malam melintas pelan */}
      {NIGHT_CLOUDS.map(([cx, cy, rx, ry, speed, phase, baseOp], i) => {
        const dx = Math.sin(t * 0.13 * speed + phase) * 28;
        const col = mixRgba([24, 42, 72], [74, 68, 84], peace * 0.68, baseOp);
        return (
          <ellipse key={i} cx={(cx + dx).toFixed(1)} cy={cy} rx={rx} ry={ry} fill={col} />
        );
      })}

      {/* Siluet atap gedung kolonial jauh di cakrawala bawah muka jam */}
      <g fill={mixRgba([7, 14, 26], [22, 26, 38], peace * 0.65, 0.92)}>
        <rect x="320" y="518" width="54" height="124" />
        <polygon points="374,536 410,492 446,536 446,642 374,642" />
        <rect x="454" y="528" width="66" height="114" />
        <rect x="528" y="506" width="58" height="136" />
        <polygon points="592,534 624,496 656,534 656,642 592,642" />
        <rect x="664" y="520" width="76" height="122" />
      </g>
    </svg>
  );
};

// ============================================================================
// LAPIS 2: INTERIOR MENARA JAM KOLONIAL BATU KELABU, MUKA JAM RAKSASA, TANGGA BATU MELINGKAR
// ============================================================================
const Layer2TowerArchitecture: React.FC<{ state: SceneState }> = ({ state }) => {
  const peace = state.warmPeace;
  const amber = state.deskLampPower;

  const stoneDark = mixRgba([20, 26, 36], [42, 40, 44], peace, 1);
  const stoneMid = mixRgba([32, 40, 54], [62, 58, 58], peace, 1);
  const stoneLight = mixRgba([48, 58, 74], [86, 78, 72], peace, 1);
  const mortarCol = mixRgba([10, 14, 22], [22, 20, 22], peace, 0.72);
  const floorDark = mixRgba([16, 21, 30], [34, 30, 30], peace, 1);

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <defs>
        <linearGradient id="l2_wallGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={stoneDark} />
          <stop offset="22%" stopColor={stoneMid} />
          <stop offset="50%" stopColor={stoneLight} />
          <stop offset="78%" stopColor={stoneMid} />
          <stop offset="100%" stopColor={stoneDark} />
        </linearGradient>
        <linearGradient id="l2_pillarL" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0f1520" />
          <stop offset="65%" stopColor={stoneMid} />
          <stop offset="100%" stopColor="#141b28" />
        </linearGradient>
        <linearGradient id="l2_pillarR" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#0f1520" />
          <stop offset="65%" stopColor={stoneMid} />
          <stop offset="100%" stopColor="#141b28" />
        </linearGradient>
        <radialGradient id="l2_clockGlassGrad" cx="50%" cy="46%" r="54%">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [194, 224, 252],
              [255, 232, 188],
              peace * 0.78,
              0.46 + state.clockGlow * 0.24
            )}
          />
          <stop
            offset="68%"
            stopColor={mixRgba(
              [106, 152, 206],
              [216, 174, 118],
              peace * 0.75,
              0.32 + state.clockGlow * 0.18
            )}
          />
          <stop
            offset="100%"
            stopColor={mixRgba([46, 78, 120], [132, 102, 72], peace * 0.72, 0.42)}
          />
        </radialGradient>
        <radialGradient id="l2_clockWallHalo" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [142, 192, 244],
              [255, 214, 148],
              peace * 0.78,
              0.28 * state.clockGlow
            )}
          />
          <stop offset="100%" stopColor="rgba(22, 36, 58, 0)" />
        </radialGradient>
        <radialGradient id="l2_amberFloorPool" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={`rgba(255, 184, 92, ${(0.34 * amber).toFixed(3)})`}
          />
          <stop
            offset="60%"
            stopColor={`rgba(218, 134, 52, ${(0.14 * amber).toFixed(3)})`}
          />
          <stop offset="100%" stopColor="rgba(160, 88, 30, 0)" />
        </radialGradient>
      </defs>

      {/* DINDING BATU KELABU MENARA DENGAN BUKAAN LINGKARAN MUKA JAM RAKSASA (evenodd agar Lapis 1 terlihat) */}
      <path
        fillRule="evenodd"
        fill="url(#l2_wallGrad)"
        d={`M-420,-360 L1500,-360 L1500,2280 L-420,2280 Z M${CLOCK_POS.cx - CLOCK_POS.r},${CLOCK_POS.cy} A${CLOCK_POS.r},${CLOCK_POS.r} 0 1,0 ${CLOCK_POS.cx + CLOCK_POS.r},${CLOCK_POS.cy} A${CLOCK_POS.r},${CLOCK_POS.r} 0 1,0 ${CLOCK_POS.cx - CLOCK_POS.r},${CLOCK_POS.cy} Z`}
      />

      {/* Sambungan blok batu kolonial horizontal & vertikal pada dinding menara */}
      <g stroke={mortarCol} strokeWidth="2.4" opacity="0.64">
        {[
          120, 210, 300, 390, 480, 570, 660, 750, 840, 930, 1020, 1110, 1200, 1290, 1380, 1470,
          1560, 1650,
        ].map((rowY, ri) => (
          <React.Fragment key={ri}>
            <line x1="-220" y1={rowY} x2="1300" y2={rowY} />
            {[-120, 20, 160, 300, 440, 580, 720, 860, 1000, 1140].map((colX, ci) => {
              const bx = colX + (ri % 2 === 0 ? 0 : 70);
              return <line key={ci} x1={bx} y1={rowY} x2={bx} y2={rowY + 90} />;
            })}
          </React.Fragment>
        ))}
      </g>

      {/* Bercak lembap & tekstur usia pada batu kelabu */}
      <g fill="rgba(10, 15, 24, 0.24)">
        <ellipse cx="186" cy="436" rx="74" ry="120" />
        <ellipse cx="904" cy="482" rx="82" ry="132" />
        <ellipse cx="876" cy="1124" rx="92" ry="104" />
        <ellipse cx="384" cy="1210" rx="68" ry="96" />
      </g>

      {/* Lengkungan gotik/kolonial batu & rusuk plafon atas */}
      <path
        d="M-40,560 Q140,84 540,42 Q940,84 1120,560"
        fill="none"
        stroke={stoneDark}
        strokeWidth="44"
      />
      <path
        d="M24,560 Q180,128 540,88 Q900,128 1056,560"
        fill="none"
        stroke={mortarCol}
        strokeWidth="6"
      />

      {/* Pilar batu kolonial kiri & kanan */}
      <rect x="-120" y="-260" width="218" height="2480" fill="url(#l2_pillarL)" />
      <rect x="982" y="-260" width="218" height="2480" fill="url(#l2_pillarR)" />
      <line x1="98" y1="-260" x2="98" y2="2220" stroke="#0c121c" strokeWidth="5" />
      <line x1="982" y1="-260" x2="982" y2="2220" stroke="#0c121c" strokeWidth="5" />

      {/* Jendela celah sempit (lancet) dekoratif kiri-kanan atas */}
      <path
        d="M148,596 Q172,542 196,596 L196,708 L148,708 Z"
        fill={mixRgba([16, 34, 62], [44, 52, 74], peace, 0.72)}
        stroke="#101722"
        strokeWidth="5"
      />
      <path
        d="M884,580 Q908,526 932,580 L932,692 L884,692 Z"
        fill={mixRgba([16, 34, 62], [44, 52, 74], peace, 0.72)}
        stroke="#101722"
        strokeWidth="5"
      />

      {/* =====================================================================
          MUKA JAM RAKSASA MELINGKAR BERCAHAYA BIRU BULAN PUCAT + ANGKA ROMAWI + JARUM
         ===================================================================== */}
      <g>
        {/* Halo cahaya lembut memantul ke dinding batu di sekitar muka jam */}
        <circle cx={CLOCK_POS.cx} cy={CLOCK_POS.cy} r={CLOCK_POS.r + 135} fill="url(#l2_clockWallHalo)" />

        {/* Kaca buram muka jam diterangi bulan dari belakang */}
        <circle
          cx={CLOCK_POS.cx}
          cy={CLOCK_POS.cy}
          r={CLOCK_POS.r}
          fill="url(#l2_clockGlassGrad)"
        />

        {/* Kisi besi lengkung dan cincin konsentris muka jam kolonial */}
        <circle
          cx={CLOCK_POS.cx}
          cy={CLOCK_POS.cy}
          r={CLOCK_POS.r}
          fill="none"
          stroke="#18202c"
          strokeWidth="16"
        />
        <circle
          cx={CLOCK_POS.cx}
          cy={CLOCK_POS.cy}
          r={CLOCK_POS.r - 12}
          fill="none"
          stroke={mixRgba([88, 118, 152], [186, 156, 108], peace * 0.7, 0.65)}
          strokeWidth="3"
        />
        <circle
          cx={CLOCK_POS.cx}
          cy={CLOCK_POS.cy}
          r={CLOCK_POS.r - 56}
          fill="none"
          stroke="#1c2534"
          strokeWidth="4.5"
        />
        <circle
          cx={CLOCK_POS.cx}
          cy={CLOCK_POS.cy}
          r={CLOCK_POS.r - 122}
          fill="none"
          stroke="#1c2534"
          strokeWidth="3"
          opacity="0.76"
        />

        {/* Ruji besi radial kaca muka jam */}
        {[0, 30, 60, 90, 120, 150].map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = CLOCK_POS.cx + Math.cos(rad) * CLOCK_POS.r;
          const y1 = CLOCK_POS.cy + Math.sin(rad) * CLOCK_POS.r;
          const x2 = CLOCK_POS.cx - Math.cos(rad) * CLOCK_POS.r;
          const y2 = CLOCK_POS.cy - Math.sin(rad) * CLOCK_POS.r;
          return (
            <line
              key={idx}
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke="#192230"
              strokeWidth={deg % 90 === 0 ? 4.5 : 2.2}
              opacity="0.72"
            />
          );
        })}

        {/* Garis penanda menit melingkar (60 titik) */}
        {Array.from({ length: 60 }, (_, m) => {
          const rad = ((m * 6 - 90) * Math.PI) / 180;
          const isHour = m % 5 === 0;
          const rOuter = CLOCK_POS.r - 12;
          const rInner = CLOCK_POS.r - (isHour ? 24 : 18);
          return (
            <line
              key={m}
              x1={(CLOCK_POS.cx + Math.cos(rad) * rInner).toFixed(1)}
              y1={(CLOCK_POS.cy + Math.sin(rad) * rInner).toFixed(1)}
              x2={(CLOCK_POS.cx + Math.cos(rad) * rOuter).toFixed(1)}
              y2={(CLOCK_POS.cy + Math.sin(rad) * rOuter).toFixed(1)}
              stroke="#121924"
              strokeWidth={isHour ? 3.5 : 1.5}
              opacity="0.86"
            />
          );
        })}

        {/* Angka Romawi XII .. XI mengelilingi muka jam */}
        {ROMAN_NUMERALS.map((label, idx) => {
          const angDeg = idx * 30 - 90;
          const rad = (angDeg * Math.PI) / 180;
          const rText = CLOCK_POS.r - 36;
          const tx = CLOCK_POS.cx + Math.cos(rad) * rText;
          const ty = CLOCK_POS.cy + Math.sin(rad) * rText;
          return (
            <text
              key={label}
              x={tx.toFixed(1)}
              y={ty.toFixed(1)}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="Georgia, Times New Roman, serif"
              fontSize="24"
              fontWeight="700"
              fill="#0e1520"
              stroke="rgba(220, 236, 255, 0.25)"
              strokeWidth="0.6"
            >
              {label}
            </text>
          );
        })}

        {/* Jarum Jam & Jarum Menit Besi Tempa Kolonial (berhenti -> berputar mulus di B3 sent 5) */}
        <g transform={`translate(${CLOCK_POS.cx}, ${CLOCK_POS.cy})`}>
          {/* Jarum jam pendek */}
          <g transform={`rotate(${state.clockHourDeg.toFixed(2)})`}>
            <polygon
              points="-7,22 -5,-96 0,-116 5,-96 7,22"
              fill="#111822"
              stroke="#2a394e"
              strokeWidth="1.5"
            />
            <circle cx="0" cy="-76" r="9" fill="none" stroke="#111822" strokeWidth="4" />
          </g>
          {/* Jarum menit panjang */}
          <g transform={`rotate(${state.clockMinuteDeg.toFixed(2)})`}>
            <polygon
              points="-5,28 -3.5,-144 0,-168 3.5,-144 5,28"
              fill="#0d141d"
              stroke="#32445c"
              strokeWidth="1.4"
            />
            <polygon points="-8,-118 0,-138 8,-118 0,-104" fill="#121a26" />
          </g>
          {/* Poros tengah jarum jam */}
          <circle cx="0" cy="0" r="15" fill="#18202c" stroke="#5c728d" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="6" fill="#89a2be" opacity="0.6" />
        </g>
      </g>

      {/* =====================================================================
          BALOK BALKON / MEZZANINE MESIN JAM & LANTAI BATU BAWAH
         ===================================================================== */}
      {/* Balok kayu & batu penopang lonceng di atas */}
      <rect x="78" y="556" width="924" height="26" fill="#231c18" stroke="#0d0a08" strokeWidth="3" />
      <line x1="88" y1="564" x2="992" y2="564" stroke="#45382f" strokeWidth="2" opacity="0.55" />

      {/* Lantai mezzanine atas (tempat mesin roda gigi & jejak debu atas) */}
      <polygon
        points="296,978 994,978 1038,1054 248,1054"
        fill={mixRgba([28, 34, 46], [52, 46, 44], peace, 1)}
        stroke="#0e131c"
        strokeWidth="3"
      />
      <rect x="248" y="1052" width="790" height="24" fill="#1b1818" stroke="#0b0d12" strokeWidth="2.5" />
      {/* Lapisan debu tipis abu-abu di permukaan lantai mezzanine */}
      <polygon
        points="318,988 946,988 972,1046 286,1046"
        fill="rgba(176, 186, 198, 0.14)"
      />
      {/* Balok penopang diagonal kayu di bawah mezzanine */}
      <polygon points="310,1076 344,1076 266,1184 244,1184" fill="#1d1815" stroke="#0b0908" strokeWidth="2" />
      <polygon points="916,1076 954,1076 998,1196 970,1196" fill="#1d1815" stroke="#0b0908" strokeWidth="2" />

      {/* =====================================================================
          TANGGA BATU MELINGKAR BERDEBU DI KIRI (dari pintu bawah naik ke mezzanine)
         ===================================================================== */}
      <g>
        {/* Dinding lengkung rongga tangga batu kiri */}
        <path
          d="M84,964 Q264,978 338,1054 L338,1394 L84,1394 Z"
          fill={mixRgba([14, 19, 28], [28, 28, 32], peace, 0.94)}
        />
        {/* Anak-anak tangga batu melingkar berdebu (11 trap naik melengkung) */}
        {[
          [116, 1364, 176, 26],
          [114, 1326, 172, 24],
          [116, 1290, 174, 24],
          [122, 1254, 176, 23],
          [132, 1218, 178, 22],
          [148, 1182, 180, 22],
          [166, 1146, 182, 22],
          [186, 1110, 184, 22],
          [208, 1074, 182, 22],
          [232, 1038, 176, 22],
          [258, 1002, 162, 22],
        ].map(([sx, sy, sw, sh], idx) => (
          <g key={idx}>
            <rect
              x={sx}
              y={sy}
              width={sw}
              height={sh}
              rx="2"
              fill={mixRgba([38, 45, 58], [62, 58, 56], peace, 0.96 - idx * 0.02)}
              stroke="#10151e"
              strokeWidth="2.2"
            />
            {/* Tepi debu kelabu pucat di setiap trap batu */}
            <line
              x1={sx + 4}
              y1={sy + 3}
              x2={sx + sw - 4}
              y2={sy + 3}
              stroke="rgba(196, 204, 214, 0.28)"
              strokeWidth="2.4"
            />
          </g>
        ))}

        {/* Pegangan besi tempa melingkar mengikuti tangga batu */}
        <path
          d="M286,1298 Q266,1180 318,1084 Q346,1028 386,988"
          fill="none"
          stroke="#2f3742"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {[
          [282, 1296, 282, 1364],
          [278, 1218, 278, 1284],
          [294, 1138, 294, 1204],
          [326, 1068, 326, 1130],
          [364, 1008, 364, 1060],
        ].map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#232a34" strokeWidth="3.5" />
        ))}
      </g>

      {/* =====================================================================
          LANTAI BATU MENARA BAWAH & CAHAYA AMBER POS JAGA
         ===================================================================== */}
      <polygon
        points="-240,1368 1320,1368 1480,2180 -400,2180"
        fill={floorDark}
        stroke="#0a0e16"
        strokeWidth="3"
      />
      {/* Garis sambungan ubin batu lantai perspektif */}
      <g stroke="rgba(8, 12, 18, 0.62)" strokeWidth="2.4">
        {[-120, 80, 280, 480, 680, 880, 1080, 1240].map((fx, i) => (
          <line
            key={i}
            x1={fx}
            y1="1368"
            x2={540 + (fx - 540) * 1.65}
            y2="2060"
          />
        ))}
        {[1432, 1514, 1612, 1728, 1864].map((fy, i) => (
          <line key={i} x1="-260" y1={fy} x2="1340" y2={fy} />
        ))}
      </g>

      {/* Genangan cahaya amber hangat dari lampu pos jaga di lantai & dinding belakang pos */}
      {amber > 0.04 && (
        <g>
          <ellipse cx="735" cy="1268" rx="284" ry="198" fill="url(#l2_amberFloorPool)" />
          <ellipse cx="705" cy="1438" rx="310" ry="102" fill="url(#l2_amberFloorPool)" opacity="0.72" />
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 3 (TAJAM): LONCENG TEMBAGA + TALI RAMI, RODA GIGI BESI, PINTU BESI, POS JAGA, BUKU, KUNCI, JEJAK
// ============================================================================
const Layer3TowerHero: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const amber = state.deskLampPower;

  // Roda gigi utama: terlepas miring & turun sedikit (B2 sent 3 -> B3 sent 4), bergetar saat berderit (B2 sent 10)
  const grindX = state.gearGrind > 0.02 ? Math.sin(t * 34) * 3.4 * state.gearGrind : 0;
  const grindY = state.gearGrind > 0.02 ? Math.cos(t * 29) * 2.2 * state.gearGrind : 0;
  const mainGearX = GEAR_MAIN.cx + state.gearDetached * 26 + grindX;
  const mainGearY = GEAR_MAIN.cy + state.gearDetached * 56 + grindY;
  const mainGearTilt = state.gearDetached * 24 + (state.gearGrind > 0.02 ? Math.sin(t * 26) * 2.5 * state.gearGrind : 0);

  // Putaran roda gigi saling bertaut (rasio jumlah gigi akurat!)
  const spinMain = state.gearSpinDeg;
  const spinUpper = -spinMain * (GEAR_MAIN.teeth / GEAR_UPPER.teeth) + 12;
  const spinRight = -spinMain * (GEAR_MAIN.teeth / GEAR_RIGHT.teeth) + 8;
  const spinPinion = -spinMain * (GEAR_MAIN.teeth / GEAR_PINION.teeth) + 18;

  // Lonceng tembaga: ayunan + getaran halus
  const bellVibX = state.bellVibrate > 0.02 ? Math.sin(t * 36) * 2.4 * state.bellVibrate : 0;
  const clapperDeg = -state.bellSwingDeg * 0.42;

  // Tali rami tebal: kurva Bezier dinamis mengikuti ayunan tali
  const ropePhase = t * state.ropeSwingFreq;
  const ropeTipDx = Math.sin(ropePhase) * 96 * state.ropeSwingAmp;
  const ropeMidDx = Math.sin(ropePhase - 0.55) * 62 * state.ropeSwingAmp;
  const ropeEndY = BELL_POS.ropeTopY + BELL_POS.ropeLen - Math.abs(ropeTipDx) * 0.14;
  const ropeStartX = BELL_POS.cx + Math.sin((state.bellSwingDeg * Math.PI) / 180) * 34;

  // Pintu besi tangga batu: membuka perlahan dalam perspektif dari engsel kiri
  const doorScaleX = 1 - state.doorOpen * 0.78;
  const doorSkewY = state.doorOpen * 7.5;

  // Helper gambar satu jejak kaki berdebu (hanya tapak sepatu di debu, tanpa orang/bayangan)
  const renderFootprint = (
    x: number,
    y: number,
    rotDeg: number,
    sc: number,
    opacity: number,
    keyIdx: string
  ) => {
    if (opacity <= 0.01) return null;
    return (
      <g
        key={keyIdx}
        transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rotDeg}) scale(${sc.toFixed(2)})`}
        opacity={clamp01(opacity).toFixed(3)}
      >
        <ellipse cx="0" cy="-8" rx="16" ry="24" fill="rgba(198, 206, 214, 0.2)" />
        <ellipse
          cx="0"
          cy="-14"
          rx="11"
          ry="16"
          fill="rgba(218, 224, 228, 0.76)"
          stroke="rgba(148, 156, 166, 0.48)"
          strokeWidth="1.4"
        />
        <ellipse
          cx="0"
          cy="13"
          rx="8.5"
          ry="10"
          fill="rgba(208, 214, 220, 0.72)"
          stroke="rgba(144, 152, 162, 0.44)"
          strokeWidth="1.3"
        />
        <circle cx="-11" cy="-5" r="1.9" fill="rgba(226, 232, 238, 0.54)" />
        <circle cx="10" cy="4" r="1.7" fill="rgba(226, 232, 238, 0.48)" />
      </g>
    );
  };

  // Helper menggambar 1 roda gigi besi berkarat berdebu lengkap dengan ruji & poros
  const renderRustGear = (
    pathD: string,
    r: number,
    spokes: number,
    rotDeg: number,
    rustTone: number
  ) => {
    const innerRim = r - 24;
    const hubR = Math.max(12, r * 0.24);
    return (
      <g transform={`rotate(${rotDeg.toFixed(2)})`}>
        <path
          d={pathD}
          fill={rustTone > 0.5 ? "url(#l3_rustIronA)" : "url(#l3_rustIronB)"}
          stroke="#15100e"
          strokeWidth="2.6"
        />
        {/* Lingkaran potongan dalam + ruji besi */}
        <circle cx="0" cy="0" r={innerRim} fill="#10151e" stroke="#29201c" strokeWidth="3" />
        {Array.from({ length: spokes }, (_, si) => {
          const ang = (si * 360) / spokes;
          return (
            <rect
              key={si}
              x={-hubR * 0.34}
              y={-innerRim - 2}
              width={hubR * 0.68}
              height={innerRim * 2 + 4}
              rx="2"
              fill={rustTone > 0.5 ? "#5c3b28" : "#4a3327"}
              stroke="#1b1411"
              strokeWidth="1.6"
              transform={`rotate(${ang})`}
            />
          );
        })}
        {/* Bercak karat & lapisan debu kelabu pada pinggiran roda gigi */}
        <circle
          cx="0"
          cy="0"
          r={r - 17}
          fill="none"
          stroke="rgba(182, 188, 196, 0.24)"
          strokeWidth="4"
          strokeDasharray="18 14 9 20"
        />
        {/* Hub tengah roda gigi */}
        <circle cx="0" cy="0" r={hubR} fill="#463226" stroke="#16110e" strokeWidth="2.6" />
        <circle cx="0" cy="0" r={hubR * 0.42} fill="#12161e" stroke="#856044" strokeWidth="1.8" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <defs>
        <linearGradient id="l3_copperBell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={mixRgba([92, 114, 98], [168, 128, 82], peace * 0.55 + 0.25, 1)} />
          <stop offset="46%" stopColor={mixRgba([138, 100, 62], [198, 146, 86], peace * 0.5, 1)} />
          <stop offset="100%" stopColor="#3c291a" />
        </linearGradient>
        <linearGradient id="l3_rustIronA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7a4c32" />
          <stop offset="50%" stopColor="#4f3528" />
          <stop offset="100%" stopColor="#2a2224" />
        </linearGradient>
        <linearGradient id="l3_rustIronB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#664331" />
          <stop offset="52%" stopColor="#3f312c" />
          <stop offset="100%" stopColor="#222126" />
        </linearGradient>
        <linearGradient id="l3_brassKey" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe49c" />
          <stop offset="45%" stopColor="#d9a446" />
          <stop offset="100%" stopColor="#7c541a" />
        </linearGradient>
        <linearGradient id="l3_woodDesk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([62, 42, 28], [88, 58, 36], amber * 0.7, 1)} />
          <stop offset="100%" stopColor="#241710" />
        </linearGradient>
        <linearGradient id="l3_ironDoor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b4450" />
          <stop offset="55%" stopColor="#242b34" />
          <stop offset="100%" stopColor="#141920" />
        </linearGradient>
        <radialGradient id="l3_bookAmberGlow" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={`rgba(255, 204, 118, ${(0.56 * state.archiveBookGlow).toFixed(3)})`}
          />
          <stop
            offset="65%"
            stopColor={`rgba(232, 154, 62, ${(0.2 * state.archiveBookGlow).toFixed(3)})`}
          />
          <stop offset="100%" stopColor="rgba(180, 102, 32, 0)" />
        </radialGradient>
      </defs>

      {/* =====================================================================
          1. LONCENG TEMBAGA TUA TERGANTUNG DI ATAS + TALI RAMI TEBAL MENJUNTAI
         ===================================================================== */}
      <g>
        {/* Tali rami tebal menjuntai dari roda lonceng ke bawah */}
        <path
          d={`M${ropeStartX.toFixed(1)},${BELL_POS.ropeTopY} Q${(BELL_POS.cx + ropeMidDx).toFixed(1)},${(BELL_POS.ropeTopY + BELL_POS.ropeLen * 0.52).toFixed(1)} ${(BELL_POS.cx + ropeTipDx).toFixed(1)},${ropeEndY.toFixed(1)}`}
          fill="none"
          stroke="#241a12"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d={`M${ropeStartX.toFixed(1)},${BELL_POS.ropeTopY} Q${(BELL_POS.cx + ropeMidDx).toFixed(1)},${(BELL_POS.ropeTopY + BELL_POS.ropeLen * 0.52).toFixed(1)} ${(BELL_POS.cx + ropeTipDx).toFixed(1)},${ropeEndY.toFixed(1)}`}
          fill="none"
          stroke="#96774f"
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <path
          d={`M${ropeStartX.toFixed(1)},${BELL_POS.ropeTopY} Q${(BELL_POS.cx + ropeMidDx).toFixed(1)},${(BELL_POS.ropeTopY + BELL_POS.ropeLen * 0.52).toFixed(1)} ${(BELL_POS.cx + ropeTipDx).toFixed(1)},${ropeEndY.toFixed(1)}`}
          fill="none"
          stroke="#c8a878"
          strokeWidth="3.5"
          strokeDasharray="10 12"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Simpul pegangan & rumbai ujung tali rami */}
        <g transform={`translate(${(BELL_POS.cx + ropeTipDx).toFixed(1)}, ${ropeEndY.toFixed(1)})`}>
          <ellipse cx="0" cy="0" rx="12" ry="15" fill="#7c5d3a" stroke="#22170e" strokeWidth="2.4" />
          <line x1="-5" y1="14" x2="-9" y2="34" stroke="#9e7d52" strokeWidth="3" strokeLinecap="round" />
          <line x1="0" y1="15" x2="0" y2="38" stroke="#b69362" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="5" y1="14" x2="9" y2="34" stroke="#8e6d45" strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* Dudukan besi penyangga poros lonceng pada balok atas */}
        <rect x={BELL_POS.cx - 82} y={BELL_POS.pivotY - 12} width="20" height="44" fill="#2c2420" stroke="#0f0c0a" strokeWidth="2.5" />
        <rect x={BELL_POS.cx + 62} y={BELL_POS.pivotY - 12} width="20" height="44" fill="#2c2420" stroke="#0f0c0a" strokeWidth="2.5" />

        {/* Grup ayunan lonceng tembaga tua + headstock kayu + pemukul besi */}
        <g
          transform={`translate(${(BELL_POS.cx + bellVibX).toFixed(1)}, ${BELL_POS.pivotY}) rotate(${state.bellSwingDeg.toFixed(2)})`}
        >
          {/* Headstock kayu tua & pengikat besi */}
          <rect x="-74" y="-12" width="148" height="28" rx="4" fill="#3a281c" stroke="#140e09" strokeWidth="3" />
          <rect x="-24" y="-16" width="48" height="36" rx="3" fill="#46342a" stroke="#140e09" strokeWidth="2.5" />

          {/* Pemukul (clapper) besi di bagian bawah dalam lonceng */}
          <g transform={`translate(0, 48) rotate(${clapperDeg.toFixed(2)})`}>
            <line x1="0" y1="0" x2="0" y2="112" stroke="#2b2624" strokeWidth="7" strokeLinecap="round" />
            <circle cx="0" cy="116" r="14" fill="#4a3e36" stroke="#151210" strokeWidth="2.5" />
          </g>

          {/* Badan lonceng tembaga kolonial dengan patina hijau-perunggu */}
          <path
            d="M-34,18 C-42,66 -54,108 -86,144 L86,144 C54,108 42,66 34,18 Z"
            fill="url(#l3_copperBell)"
            stroke="#1d140e"
            strokeWidth="3.5"
          />
          {/* Bibir bawah lonceng tebal & pendar logam */}
          <ellipse cx="0" cy="144" rx="86" ry="16" fill="#291d14" stroke="#140d08" strokeWidth="3" />
          <path
            d="M-76,134 Q0,148 76,134"
            fill="none"
            stroke="#d4a46a"
            strokeWidth="3"
            opacity="0.58"
          />
          {/* Sabuk ukiran relief pada badan lonceng */}
          <path
            d="M-46,66 Q0,74 46,66"
            fill="none"
            stroke="#5a7664"
            strokeWidth="5"
            opacity="0.55"
          />
          <path
            d="M-64,114 Q0,124 64,114"
            fill="none"
            stroke="#d2a062"
            strokeWidth="3"
            opacity="0.46"
          />
          {/* Kilap vertikal tembaga tua */}
          <path
            d="M-18,32 Q-26,82 -44,126"
            fill="none"
            stroke="rgba(255, 224, 174, 0.28)"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* =====================================================================
          2. MESIN & RODA GIGI BESI RAKSASA BERKARAT BERDEBU DI TENGAH-KANAN
         ===================================================================== */}
      <g>
        {/* Rangka besi cor menopang mesin jam pada lantai mezzanine */}
        <rect x="606" y="724" width="16" height="266" fill="#252226" stroke="#0d0e12" strokeWidth="2.5" />
        <rect x="918" y="724" width="16" height="266" fill="#252226" stroke="#0d0e12" strokeWidth="2.5" />
        <rect x="598" y="720" width="344" height="16" rx="2" fill="#2e292c" stroke="#0d0e12" strokeWidth="2.5" />
        {/* Batang transmisi vertikal dari mesin ke poros jarum muka jam */}
        <rect x="638" y="556" width="10" height="222" fill="#322d2e" stroke="#0e1014" strokeWidth="2" />

        {/* Roda gigi atas kiri (terhubung ke batang transmisi jam) */}
        <g transform={`translate(${GEAR_UPPER.cx}, ${GEAR_UPPER.cy})`}>
          {renderRustGear(GEAR_PATH_UPPER, GEAR_UPPER.r, 5, spinUpper, 0.3)}
        </g>

        {/* Roda gigi kanan bawah */}
        <g transform={`translate(${GEAR_RIGHT.cx}, ${GEAR_RIGHT.cy})`}>
          {renderRustGear(GEAR_PATH_RIGHT, GEAR_RIGHT.r, 5, spinRight, 0.4)}
        </g>

        {/* Roda gigi kecil bawah kiri */}
        <g transform={`translate(${GEAR_PINION.cx}, ${GEAR_PINION.cy})`}>
          {renderRustGear(GEAR_PATH_PINION, GEAR_PINION.r, 4, spinPinion, 0.2)}
        </g>

        {/* Poros besi utama yang terekspos saat roda gigi utama terlepas (B2 sent 3 -> B3 sent 4) */}
        <g transform={`translate(${GEAR_MAIN.cx}, ${GEAR_MAIN.cy})`}>
          <circle cx="0" cy="0" r="24" fill="#2c2420" stroke="#0e0c0c" strokeWidth="3" />
          <circle cx="0" cy="0" r="12" fill="#6b4a32" stroke="#18120e" strokeWidth="2" />
          <rect x="-4" y="-8" width="8" height="16" rx="1.5" fill="#101318" />
        </g>

        {/* RODA GIGI UTAMA RAKSASA (terlepas miring turun sedikit di B2 sent 3, kembali ke poros B3 sent 4) */}
        <g
          transform={`translate(${mainGearX.toFixed(1)}, ${mainGearY.toFixed(1)}) rotate(${mainGearTilt.toFixed(2)})`}
        >
          {renderRustGear(GEAR_PATH_MAIN, GEAR_MAIN.r, 6, spinMain, 0.85)}
          {/* Lubang kunci pemutar mesin di tengah roda gigi utama */}
          <rect x="-5" y="-10" width="10" height="20" rx="2" fill="#0d1118" stroke="#9e7442" strokeWidth="1.6" />
        </g>

        {/* Riak getar halus saat roda gigi berderit keras (B2 sent 10) */}
        {state.gearGrind > 0.05 && (
          <g transform={`translate(${mainGearX.toFixed(1)}, ${mainGearY.toFixed(1)})`}>
            <circle
              cx="0"
              cy="0"
              r={(GEAR_MAIN.r + 14 + Math.abs(Math.sin(t * 12)) * 22).toFixed(1)}
              fill="none"
              stroke="rgba(218, 228, 242, 0.46)"
              strokeWidth="2.5"
              opacity={(state.gearGrind * 0.72).toFixed(3)}
            />
          </g>
        )}
      </g>

      {/* =====================================================================
          3. PINTU BESI MENUJU TANGGA BATU (KIRI BAWAH — terbuka pelan B1 sent 9)
         ===================================================================== */}
      <g>
        {/* Kusen batu & besi lengkung di sekeliling pintu tangga */}
        <path
          d={`M${DOOR_POS.x - 14},${DOOR_POS.y + DOOR_POS.h} L${DOOR_POS.x - 14},${DOOR_POS.y + 42} A${DOOR_POS.w / 2 + 14},54 0 0,1 ${DOOR_POS.x + DOOR_POS.w + 14},${DOOR_POS.y + 42} L${DOOR_POS.x + DOOR_POS.w + 14},${DOOR_POS.y + DOOR_POS.h} Z`}
          fill="#1b222c"
          stroke="#0a0d12"
          strokeWidth="3.5"
        />
        {/* Rongga gelap tangga di balik pintu */}
        <path
          d={`M${DOOR_POS.x},${DOOR_POS.y + DOOR_POS.h} L${DOOR_POS.x},${DOOR_POS.y + 44} A${DOOR_POS.w / 2},44 0 0,1 ${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y + 44} L${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y + DOOR_POS.h} Z`}
          fill="#0a0e16"
        />
        {/* Anak tangga pertama samar terlihat ketika pintu terbuka */}
        {state.doorOpen > 0.06 && (
          <g opacity={clamp01(state.doorOpen).toFixed(3)}>
            <rect x={DOOR_POS.x + 12} y={DOOR_POS.y + 216} width={DOOR_POS.w - 24} height="16" fill="#2c3544" />
            <rect x={DOOR_POS.x + 18} y={DOOR_POS.y + 184} width={DOOR_POS.w - 36} height="14" fill="#232b38" />
            <rect x={DOOR_POS.x + 24} y={DOOR_POS.y + 154} width={DOOR_POS.w - 48} height="12" fill="#1b222e" />
          </g>
        )}

        {/* Daun pintu besi berengsel di kiri, terbuka halus dalam perspektif */}
        <g
          transform={`translate(${DOOR_POS.x}, ${DOOR_POS.y}) skewY(${doorSkewY.toFixed(2)}) scale(${doorScaleX.toFixed(3)}, 1)`}
        >
          <path
            d={`M0,${DOOR_POS.h} L0,44 A${DOOR_POS.w / 2},44 0 0,1 ${DOOR_POS.w},44 L${DOOR_POS.w},${DOOR_POS.h} Z`}
            fill="url(#l3_ironDoor)"
            stroke="#0b0e14"
            strokeWidth="3.5"
          />
          {/* Sabuk besi tempa horizontal & paku keling */}
          <rect x="6" y="76" width={DOOR_POS.w - 12} height="12" fill="#1b2028" />
          <rect x="6" y="182" width={DOOR_POS.w - 12} height="12" fill="#1b2028" />
          {[22, 54, 96, 134].map((rx, i) => (
            <React.Fragment key={i}>
              <circle cx={rx} cy="82" r="2.6" fill="#596472" />
              <circle cx={rx} cy="188" r="2.6" fill="#596472" />
            </React.Fragment>
          ))}
          {/* Gagang cincin besi pintu */}
          <circle cx={DOOR_POS.w - 26} cy="146" r="11" fill="none" stroke="#7c6d5a" strokeWidth="4" />
          <circle cx={DOOR_POS.w - 26} cy="136" r="5" fill="#5e5244" />
        </g>
      </g>

      {/* =====================================================================
          4. POS JAGA KECIL + MEJA KAYU + LAMPU AMBER REDUP + BUKU ARSIP TUA
         ===================================================================== */}
      <g>
        {/* Sekat kayu rendah pos jaga di latar belakang meja */}
        <rect
          x="484"
          y="1156"
          width="436"
          height="132"
          rx="4"
          fill="#221914"
          stroke="#0e0a08"
          strokeWidth="3"
        />
        <rect
          x="502"
          y="1172"
          width="188"
          height="96"
          fill="#19130f"
          stroke="#35261c"
          strokeWidth="2"
        />
        <rect
          x="714"
          y="1172"
          width="188"
          height="96"
          fill="#19130f"
          stroke="#35261c"
          strokeWidth="2"
        />

        {/* Kaki meja kayu tua */}
        <rect x={DESK_POS.x + 22} y={DESK_POS.y + 18} width="22" height={DESK_POS.h} fill="#251810" stroke="#0d0806" strokeWidth="2.5" />
        <rect x={DESK_POS.x + DESK_POS.w - 44} y={DESK_POS.y + 18} width="22" height={DESK_POS.h} fill="#251810" stroke="#0d0806" strokeWidth="2.5" />
        {/* Badan laci & papan depan meja */}
        <rect
          x={DESK_POS.x + 36}
          y={DESK_POS.y + 20}
          width={DESK_POS.w - 72}
          height="78"
          fill="#2e1e14"
          stroke="#100a07"
          strokeWidth="2.5"
        />
        <rect x={DESK_POS.x + 56} y={DESK_POS.y + 34} width="144" height="48" fill="#382519" stroke="#18100a" strokeWidth="2" />
        <circle cx={DESK_POS.x + 128} cy={DESK_POS.y + 58} r="5" fill="#9c7840" />
        <rect x={DESK_POS.x + 216} y={DESK_POS.y + 34} width="124" height="48" fill="#382519" stroke="#18100a" strokeWidth="2" />
        <circle cx={DESK_POS.x + 278} cy={DESK_POS.y + 58} r="5" fill="#9c7840" />

        {/* Permukaan atas meja kayu */}
        <polygon
          points={`${DESK_POS.x - 12},${DESK_POS.y + 22} ${DESK_POS.x + 16},${DESK_POS.y - 12} ${DESK_POS.x + DESK_POS.w - 16},${DESK_POS.y - 12} ${DESK_POS.x + DESK_POS.w + 12},${DESK_POS.y + 22}`}
          fill="url(#l3_woodDesk)"
          stroke="#120b07"
          strokeWidth="3"
        />

        {/* Buku Arsip Tua di atas meja (tertutup di B1, terbuka berpendar amber di B2 sent 0-2 & B3) */}
        {state.archiveBookOpen > 0.1 ? (
          <g transform={`translate(${BOOK_POS.x}, ${BOOK_POS.y})`}>
            {state.archiveBookGlow > 0.04 && (
              <ellipse cx="0" cy="-6" rx="108" ry="64" fill="url(#l3_bookAmberGlow)" />
            )}
            {/* Sampul kulit tua terbuka */}
            <polygon points="-58,12 -46,-16 0,-12 46,-16 58,12 0,16" fill="#3e2416" stroke="#160c07" strokeWidth="2.2" />
            {/* Halaman perkamen kiri & kanan (garis tinta abstrak + sketsa kecil roda gigi, tanpa teks) */}
            <polygon
              points="-52,8 -42,-14 -2,-10 -2,12"
              fill={mixRgba([196, 174, 134], [252, 224, 166], state.archiveBookGlow, 0.96)}
              stroke="#725a3c"
              strokeWidth="1.4"
            />
            <polygon
              points="52,8 42,-14 2,-10 2,12"
              fill={mixRgba([188, 166, 128], [248, 218, 158], state.archiveBookGlow, 0.96)}
              stroke="#725a3c"
              strokeWidth="1.4"
            />
            {/* Goresan garis catatan abstrak pada halaman kiri */}
            {[-7, -2, 3, 7].map((ly, i) => (
              <line
                key={i}
                x1="-38"
                y1={ly}
                x2={i === 3 ? -14 : -8}
                y2={ly + 1}
                stroke="#5c4228"
                strokeWidth="1.6"
                opacity="0.72"
              />
            ))}
            {/* Sketsa lingkaran roda gigi kecil pada halaman kanan */}
            <circle cx="24" cy="-1" r="7.5" fill="none" stroke="#5c4228" strokeWidth="1.6" strokeDasharray="3 2" />
            <circle cx="24" cy="-1" r="2.2" fill="#5c4228" />
          </g>
        ) : (
          <g transform={`translate(${BOOK_POS.x + 8}, ${BOOK_POS.y + 2})`}>
            <polygon points="-38,8 -28,-10 38,-10 28,8" fill="#462a1a" stroke="#180e08" strokeWidth="2" />
            <line x1="-30" y1="5" x2="26" y2="5" stroke="#c2aa80" strokeWidth="3" />
          </g>
        )}

        {/* Lampu meja amber redup kuningan di kanan meja pos */}
        <g transform={`translate(${LAMP_POS.x}, ${LAMP_POS.y})`}>
          {amber > 0.05 && (
            <circle
              cx="0"
              cy="6"
              r="76"
              fill={`rgba(255, 192, 98, ${(0.34 * amber).toFixed(3)})`}
            />
          )}
          {/* Alas & tiang kuningan */}
          <ellipse cx="0" cy="48" rx="22" ry="7" fill="#6b4f26" stroke="#1e150a" strokeWidth="2" />
          <rect x="-5" y="10" width="10" height="38" fill="#856330" stroke="#1e150a" strokeWidth="1.8" />
          {/* Kap lampu kaca amber hangat */}
          <polygon
            points="-30,14 -16,-14 16,-14 30,14"
            fill={mixRgba([88, 62, 32], [255, 206, 118], amber, 0.95)}
            stroke="#3a2812"
            strokeWidth="2.4"
          />
          <circle
            cx="0"
            cy="8"
            r="9"
            fill={mixRgba([112, 82, 42], [255, 244, 204], amber, 0.96)}
          />
        </g>
      </g>

      {/* =====================================================================
          5. JEJAK KAKI BERDEBU (TANGGA BATU KIRI & LANTAI MEZZANINE ATAS)
         ===================================================================== */}
      {state.stairFootprintsOp > 0.01 &&
        STAIR_FOOTPRINTS.map(([fx, fy, frot, fsc], idx) => {
          const appear = clamp01(state.stairFootprints - idx);
          const op = appear * state.stairFootprintsOp;
          return renderFootprint(fx, fy, frot, fsc, op, `stair-fp-${idx}`);
        })}

      {state.upperFootprintsOp > 0.01 &&
        UPPER_FOOTPRINTS.map(([fx, fy, frot, fsc], idx) => {
          const appear = clamp01(state.upperFootprints - idx);
          const op = appear * state.upperFootprintsOp;
          return renderFootprint(fx, fy, frot, fsc, op, `upper-fp-${idx}`);
        })}

      {/* =====================================================================
          6. KUNCI KUNINGAN BESAR (meja pos B1 -> lantai mesin B2 -> melayang memutar mesin B3)
         ===================================================================== */}
      {state.keyVisible > 0.02 && (
        <g
          transform={`translate(${state.keyX.toFixed(1)}, ${state.keyY.toFixed(1)}) rotate(${state.keyRot.toFixed(1)}) scale(${state.keyScale.toFixed(3)})`}
          opacity={clamp01(state.keyVisible).toFixed(3)}
        >
          {state.keyGlow > 0.04 && (
            <ellipse
              cx="0"
              cy="0"
              rx="64"
              ry="34"
              fill={`rgba(255, 214, 128, ${(0.38 * state.keyGlow).toFixed(3)})`}
            />
          )}
          {/* Bayangan tipis di bawah kunci */}
          <ellipse cx="4" cy="11" rx="42" ry="7" fill="rgba(0, 0, 0, 0.38)" />
          {/* Kepala cincin kuningan berukir */}
          <circle cx="-28" cy="0" r="15.5" fill="none" stroke="url(#l3_brassKey)" strokeWidth="6.5" />
          <circle cx="-28" cy="0" r="7.5" fill="none" stroke="#fff0be" strokeWidth="1.6" opacity="0.7" />
          {/* Batang kunci kuningan */}
          <rect
            x="-13"
            y="-4.2"
            width="58"
            height="8.4"
            rx="4"
            fill="url(#l3_brassKey)"
            stroke="#3a250b"
            strokeWidth="1.8"
          />
          <rect x="-4" y="-7" width="5" height="14" rx="2" fill="#e6b65a" stroke="#3a250b" strokeWidth="1.4" />
          {/* Gigi kunci klasik */}
          <rect x="24" y="4" width="7" height="15" rx="1.5" fill="#d29c3e" stroke="#3a250b" strokeWidth="1.5" />
          <rect x="35" y="4" width="8" height="19" rx="1.5" fill="#e6b65a" stroke="#3a250b" strokeWidth="1.5" />
          {/* Kilap cahaya sepanjang batang kuningan */}
          <line x1="-10" y1="-1.8" x2="40" y2="-1.8" stroke="#fff6d4" strokeWidth="1.5" opacity="0.72" />
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 4: CAHAYA BULAN, SOROT SENTER, GELOMBANG BUNYI LONCENG, ANGIN, KABUT & DEBU
// ============================================================================
const Layer4Atmosphere: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const flash = state.flashlightPower;
  const peace = state.warmPeace;
  const chime = state.chimeWave;

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
    >
      <defs>
        <linearGradient id="l4_moonShaft" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={mixRgba([162, 206, 252], [255, 224, 168], peace * 0.78, 0.24 * state.clockGlow)}
          />
          <stop
            offset="55%"
            stopColor={mixRgba([112, 162, 222], [238, 194, 132], peace * 0.78, 0.1 * state.clockGlow)}
          />
          <stop offset="100%" stopColor="rgba(64, 102, 148, 0)" />
        </linearGradient>
        <linearGradient id="l4_flashCone" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={`rgba(222, 240, 255, ${(0.3 * flash).toFixed(3)})`} />
          <stop offset="68%" stopColor={`rgba(186, 220, 250, ${(0.14 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(160, 204, 240, 0)" />
        </linearGradient>
        <radialGradient id="l4_flashSpot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(240, 249, 255, ${(0.42 * flash).toFixed(3)})`} />
          <stop offset="56%" stopColor={`rgba(184, 218, 248, ${(0.16 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(156, 198, 238, 0)" />
        </radialGradient>
        <radialGradient id="l4_mistGrad" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba([154, 184, 218], [248, 214, 164], peace * 0.8, 0.24)}
          />
          <stop
            offset="65%"
            stopColor={mixRgba([104, 134, 170], [214, 174, 124], peace * 0.8, 0.09)}
          />
          <stop offset="100%" stopColor="rgba(18, 28, 44, 0)" />
        </radialGradient>
      </defs>

      {/* Berkas lembut cahaya biru bulan pucat turun dari muka jam raksasa */}
      <polygon points="366,440 714,440 932,1268 178,1268" fill="url(#l4_moonShaft)" />

      {/* Pendar hangat dari lampu meja pos jaga */}
      {state.deskLampPower > 0.04 && (
        <ellipse
          cx={LAMP_POS.x}
          cy={LAMP_POS.y + 42}
          rx="184"
          ry="142"
          fill={`rgba(255, 186, 94, ${(0.16 * state.deskLampPower).toFixed(3)})`}
        />
      )}

      {/* Gelombang bunyi melingkar halus saat lonceng tembaga berdentang */}
      {chime > 0.02 && (
        <g>
          {[0, 0.33, 0.66].map((offset, i) => {
            const prog = (t * (state.chimeCalm > 0.5 ? 0.52 : 0.76) + offset) % 1;
            const radius = 56 + prog * 280;
            const ringOp = Math.sin(prog * Math.PI) * chime * (state.chimeCalm > 0.5 ? 0.48 : 0.62);
            const ringColor = mixRgba(
              [172, 214, 250],
              [255, 224, 158],
              state.chimeCalm,
              ringOp
            );
            return (
              <circle
                key={i}
                cx={BELL_POS.cx}
                cy={BELL_POS.bellY + 12}
                r={radius.toFixed(1)}
                fill="none"
                stroke={ringColor}
                strokeWidth={(3.4 - prog * 1.8).toFixed(2)}
              />
            );
          })}
        </g>
      )}

      {/* Sorot senter menyapu muka jam & roda gigi (B1 sent 3-4) atau ruang lonceng kosong (B2 sent 7) */}
      {flash > 0.02 && (
        <g>
          <polygon
            points={`504,1760 584,1760 ${(state.flashlightX + 160).toFixed(1)},${(state.flashlightY - 96).toFixed(1)} ${(state.flashlightX - 160).toFixed(1)},${(state.flashlightY - 96).toFixed(1)}`}
            fill="url(#l4_flashCone)"
          />
          <ellipse
            cx={state.flashlightX.toFixed(1)}
            cy={state.flashlightY.toFixed(1)}
            rx="174"
            ry="142"
            fill="url(#l4_flashSpot)"
          />
        </g>
      )}

      {/* Hembusan angin malam lembut menyapu jejak debu hingga memudar (B3 sent 8) */}
      {state.windSweep > 0.02 && (
        <g opacity={(state.windSweep * 0.72).toFixed(3)}>
          {[
            [180, 996, 680, 1024, 0.0],
            [240, 1034, 760, 1004, 0.35],
            [150, 1068, 620, 1044, 0.7],
          ].map(([x1, y1, x2, y2, ph], idx) => {
            const shift = ((t * 140 + ph * 220) % 240) - 90;
            return (
              <path
                key={idx}
                d={`M${(x1 + shift).toFixed(1)},${y1} Q${((x1 + x2) / 2 + shift).toFixed(1)},${y1 - 24} ${(x2 + shift).toFixed(1)},${y2}`}
                fill="none"
                stroke="rgba(210, 230, 248, 0.56)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {/* Kabut tipis melayang perlahan di dalam menara jam */}
      {TOWER_MIST_PUFFS.map(([cx, baseY, rx, ry, driftX, riseY, phase, baseOp], i) => {
        const mx = cx + Math.sin(t * 0.28 + phase) * driftX;
        const my = baseY + Math.cos(t * 0.24 + phase * 1.2) * riseY;
        const op = baseOp * (0.42 + 0.78 * state.dustDensity);
        return (
          <ellipse
            key={i}
            cx={mx.toFixed(1)}
            cy={my.toFixed(1)}
            rx={rx}
            ry={ry}
            fill="url(#l4_mistGrad)"
            opacity={clamp01(op).toFixed(3)}
          />
        );
      })}

      {/* Partikel debu halus beterbangan di udara menara */}
      {FLOATING_DUST_MOTES.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const mx = x + Math.sin(t * 0.42 + phase) * dx + state.windSweep * 48;
        const my = y + Math.cos(t * 0.35 + phase * 1.1) * dy;
        const pulse = 0.64 + 0.36 * Math.sin(t * 1.45 + phase * 2.0);
        const op = baseOp * pulse * (0.48 + 0.56 * state.dustDensity + 0.22 * peace);
        const warmMix = clamp01(peace * 0.8 + (y > 1100 ? 0.45 : 0.12));
        return (
          <circle
            key={i}
            cx={mx.toFixed(1)}
            cy={my.toFixed(1)}
            r={r}
            fill={mixRgba([196, 222, 248], [255, 220, 158], warmMix, op)}
          />
        );
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 5 (FOREGROUND BURAM): BALOK KAYU ATAP/TEPI DEKAT KAMERA & DEBU LENSA / BOKEH
// ============================================================================
const Layer5Foreground: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const beamDark = mixRgba([12, 14, 20], [26, 20, 18], peace * 0.7, 0.94);
  const beamEdge = mixRgba([24, 28, 38], [46, 36, 30], peace * 0.7, 0.62);

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
    >
      {/* Balok kayu diagonal & vertikal buram di tepi kiri-atas & kanan-atas foreground */}
      <polygon points="-160,-140 246,-140 -48,468 -160,468" fill={beamDark} />
      <line x1="236" y1="-140" x2="-48" y2="468" stroke={beamEdge} strokeWidth="10" />

      <polygon points="1240,-140 834,-140 1128,468 1240,468" fill={beamDark} />
      <line x1="844" y1="-140" x2="1128" y2="468" stroke={beamEdge} strokeWidth="10" />

      {/* Siluet balok penopang kayu buram tipis di sisi tepi bawah */}
      <polygon points="-180,1040 54,1040 22,1980 -180,1980" fill={beamDark} opacity="0.88" />
      <polygon points="1260,1040 1026,1040 1058,1980 1260,1980" fill={beamDark} opacity="0.88" />

      {/* Partikel debu lensa & bokeh melayang dekat kamera */}
      {FORE_LENS_DUST.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const bx = x + Math.sin(t * 0.44 + phase) * dx;
        const by = y + Math.cos(t * 0.36 + phase * 1.2) * dy;
        const op = baseOp * (0.64 + 0.44 * state.dustDensity);
        return (
          <circle
            key={i}
            cx={bx.toFixed(1)}
            cy={by.toFixed(1)}
            r={r}
            fill={mixRgba([196, 222, 248], [255, 220, 166], clamp01(peace * 0.78 + 0.2), op)}
          />
        );
      })}
    </svg>
  );
};

// ============================================================================
// CAPTION KATA-PER-KATA SINKRON (kalimat aktif saja, Arial 54 bold putih outline hitam)
// ============================================================================
const Captions: React.FC<{ words: W[]; narTime: number }> = ({ words, narTime }) => {
  if (narTime < 0) return null;
  let cur = -1;
  for (const w of words) {
    if (narTime >= w.start - 0.02) cur = Math.max(cur, w.sent);
  }
  if (cur < 0) return null;
  const sentWords = words.filter((w) => w.sent === cur);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1555,
        display: "flex",
        justifyContent: "center",
        padding: "0 72px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          maxWidth: 936,
          fontFamily: "Arial, Helvetica, sans-serif",
          fontSize: 54,
          fontWeight: 800,
          lineHeight: 1.34,
          color: "#ffffff",
          textAlign: "center",
          wordWrap: "break-word",
          textShadow:
            "3px 3px 0 #000, -3px 3px 0 #000, 3px -3px 0 #000, -3px -3px 0 #000, 0 8px 18px rgba(0,0,0,0.8)",
        }}
      >
        {sentWords.map((w, i) => (
          <span key={i} style={{ opacity: narTime >= w.start - 0.02 ? 1 : 0 }}>
            {w.w}
            {i < sentWords.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// KOMPONEN UTAMA: Cerita #25 JAM MENARA KOTA BERDENTANG SENDIRI (Bagian 1, 2, 3)
// ============================================================================
export const Scene: React.FC<{ part: number }> = ({ part }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const narTime = t - TITLE_FRAMES / FPS;

  const words = part === 1 ? CLEAN_WORDS1 : part === 2 ? CLEAN_WORDS2 : CLEAN_WORDS3;
  const lastWordEnd = words[words.length - 1].end;
  const state = computeSceneState(part, t, narTime);

  const titleOpacity = interpolate(frame, [0, 14, 74, 89], [0, 1, 1, 0], clamp);
  const dimOpacity = interpolate(frame, [0, 89], [0.34, 0], clamp);
  const endOpacity = interpolate(narTime, [lastWordEnd - 0.3, lastWordEnd + 0.5], [0, 1], clamp);

  const endTitle = part === 3 ? "TAMAT" : "BERSAMBUNG...";
  const endSubtitle =
    part === 1
      ? "Bagian 2 besok siang · ikuti Cerita Fiksi Malam"
      : part === 2
        ? "Bagian 3 malam ini · ikuti Cerita Fiksi Malam"
        : "Ikuti Cerita Fiksi Malam untuk cerita baru";

  const chillGlow =
    state.coldPulse * (0.08 + 0.035 * Math.sin(t * 2.0)) * (1 - state.warmPeace * 0.92);

  return (
    <AbsoluteFill style={{ backgroundColor: "#040812", overflow: "hidden" }}>
      {/* LAPIS 1: Langit malam biru dingin, bulan pucat & awan tipis di balik kaca muka jam */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.SKY)}>
        <Layer1MidnightSky t={t} state={state} />
      </div>

      {/* LAPIS 2: Interior menara jam kolonial batu kelabu, muka jam raksasa + angka Romawi, tangga batu melingkar */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.TOWER)}>
        <Layer2TowerArchitecture state={state} />
      </div>

      {/* LAPIS 3 (TAJAM): Lonceng tembaga + tali rami, roda gigi berkarat, pintu besi, pos jaga + meja + lampu amber, buku arsip, kunci kuningan, jejak debu */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.HERO)}>
        <Layer3TowerHero t={t} state={state} />
      </div>

      {/* LAPIS 4: Berkas bulan, lampu amber, gelombang bunyi lonceng, sorot senter, angin malam, kabut tipis & debu melayang */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.ATMOSPHERE)}>
        <Layer4Atmosphere t={t} state={state} />
      </div>

      {/* LAPIS 5 (foreground buram): Balok kayu dekat kamera & debu lensa / bokeh */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.FOREGROUND)}>
        <Layer5Foreground t={t} state={state} />
      </div>

      {/* Nuansa hangat tenang di akhir Bagian 3 */}
      {state.warmPeace > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 84% 72% at 50% 44%, rgba(255, 206, 132, ${(0.22 * state.warmPeace).toFixed(3)}) 0%, rgba(255, 174, 96, 0) 78%)`,
          }}
        />
      )}

      {/* Nuansa biru malam dingin halus saat ketegangan meningkat */}
      {chillGlow > 0.008 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 80% 68% at 50% 47%, rgba(146, 202, 238, 0) 34%, rgba(76, 138, 192, ${chillGlow.toFixed(3)}) 84%, rgba(132, 192, 236, ${(chillGlow * 1.25).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Vignette sinematik + gradasi atas/bawah untuk keterbacaan caption */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse 74% 64% at 50% 47%, rgba(0,0,0,0) 36%, rgba(4,8,16,0.52) 78%, rgba(2,4,10,0.86) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(to bottom, rgba(2,5,12,0.44) 0%, rgba(2,5,12,0) 14%, rgba(2,5,12,0) 76%, rgba(2,5,12,0.82) 100%)",
        }}
      />

      {/* Dim selama layar judul & penggelapan atmosfer bertahap */}
      <AbsoluteFill
        style={{
          backgroundColor: "#02050c",
          opacity: Math.max(dimOpacity, state.dreadDim),
          pointerEvents: "none",
        }}
      />

      {/* Label kiri atas & pil kanan atas */}
      <div
        style={{
          position: "absolute",
          top: 34,
          left: 40,
          fontFamily: "Arial, sans-serif",
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 3.5,
          textTransform: "uppercase",
          color: "#ffffff",
          opacity: 0.78,
          textShadow: "2px 2px 0 #000",
        }}
      >
        CERITA FIKSI MALAM
      </div>
      <div
        style={{
          position: "absolute",
          top: 30,
          right: 40,
          fontFamily: "Arial, sans-serif",
          fontSize: 27,
          fontWeight: 600,
          color: "#ffffff",
          opacity: 0.9,
          border: "2px solid rgba(255,255,255,0.65)",
          borderRadius: 999,
          padding: "6px 18px",
          backgroundColor: "rgba(0,0,0,0.38)",
          textShadow: "1px 1px 0 #000",
        }}
      >
        {`Bagian ${part}/3`}
      </div>

      {/* Layar judul (3 detik pertama) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 612,
          textAlign: "center",
          opacity: titleOpacity,
          padding: "0 48px",
        }}
      >
        <div
          style={{
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.12,
            letterSpacing: 1.6,
            color: "#ffffff",
            textShadow:
              "4px 4px 0 #000, -2px 2px 0 #000, 2px -2px 0 #000, 0 10px 24px rgba(0,0,0,0.75)",
          }}
        >
          JAM MENARA KOTA
          <br />
          BERDENTANG SENDIRI
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 38,
            fontWeight: 600,
            color: "#d7e4f2",
            textShadow: "2px 2px 0 #000",
          }}
        >
          {`Cerita Fiksi Malam #25 · Bagian ${part} dari 3`}
        </div>
      </div>

      {/* Kartu akhir + CTA */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 446,
          textAlign: "center",
          opacity: endOpacity,
          padding: "0 56px",
        }}
      >
        <div
          style={{
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 48,
            fontWeight: 800,
            letterSpacing: 8,
            color: "#ffffff",
            textShadow: "3px 3px 0 #000, 0 8px 16px rgba(0,0,0,0.75)",
          }}
        >
          {endTitle}
        </div>
        <div
          style={{
            marginTop: 20,
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 32,
            fontWeight: 600,
            letterSpacing: 1,
            color: "#dce8f4",
            textShadow: "2px 2px 0 #000, 0 4px 12px rgba(0,0,0,0.8)",
          }}
        >
          {endSubtitle}
        </div>
      </div>

      <Captions words={words} narTime={narTime} />

      <Sequence from={TITLE_FRAMES}>
        <Audio src={staticFile(`narasi${part}.mp3`)} />
      </Sequence>
    </AbsoluteFill>
  );
};
