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
  SKY: { parallax: 0.15, scaleStart: 1.02, scaleEnd: 1.14, blur: 1.5 },
  HALL: { parallax: 0.36, scaleStart: 1.03, scaleEnd: 1.25, blur: 0.9 },
  INTERIOR: { parallax: 0.64, scaleStart: 1.04, scaleEnd: 1.52, blur: 0 },
  ATMOSPHERE: { parallax: 1.0, scaleStart: 1.05, scaleEnd: 1.66, blur: 0.35 },
  FOREGROUND: { parallax: 1.48, scaleStart: 1.06, scaleEnd: 1.82, blur: 3.6 },
} as const;

// Titik fokus kamera diarahkan ke lonceng kuningan di pusat aula (50% 46% -> x=540, y=883)
const CAMERA_ORIGIN = "50% 46%";

// Koordinat kunci adegan konsisten antar-bagian (kanvas vertikal 1080x1920)
const BELL_PIVOT = { cx: 540, cy: 774 } as const;
const PODIUM_POS = { cx: 506, topY: 1022, baseY: 1248, w: 266 } as const;
const BOARD_POS = { x: 652, y: 838, w: 306, h: 282 } as const;
const FLOOR_Y = 1008;

// Bintang malam samar di langit pantai: [x, y, r, baseOp, phase]
const NIGHT_STARS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [54, 96, 1.5, 0.42, 0.2], [148, 78, 1.3, 0.36, 1.4],
  [246, 134, 1.6, 0.44, 2.3], [364, 88, 1.2, 0.34, 0.9],
  [482, 126, 1.5, 0.38, 3.1], [596, 82, 1.7, 0.46, 1.8],
  [712, 132, 1.4, 0.36, 4.0], [848, 98, 1.5, 0.4, 1.1],
  [978, 148, 1.3, 0.32, 3.6], [104, 206, 1.2, 0.3, 2.7],
  [318, 198, 1.4, 0.32, 0.5], [454, 184, 1.2, 0.28, 4.5],
  [618, 224, 1.3, 0.32, 2.1], [774, 212, 1.4, 0.34, 1.6],
  [936, 238, 1.2, 0.28, 4.2], [196, 286, 1.3, 0.26, 2.9],
  [688, 294, 1.3, 0.28, 0.8], [42, 258, 1.4, 0.3, 3.3],
  [544, 268, 1.2, 0.24, 1.2], [408, 272, 1.3, 0.26, 3.8],
  [1028, 196, 1.3, 0.3, 2.4], [282, 108, 1.2, 0.32, 4.9],
];

// Awan malam pantai melayang lambat: [cx, cy, rx, ry, driftSpeed, phase, opacity]
const NIGHT_CLOUDS: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
  [136, 188, 296, 56, 4.0, 0.4, 0.46], [518, 156, 354, 70, 3.4, 1.7, 0.5],
  [898, 218, 312, 60, 4.5, 2.8, 0.44], [264, 318, 368, 66, 5.2, 1.1, 0.42],
  [742, 344, 386, 72, 4.3, 3.4, 0.46], [112, 448, 326, 58, 5.8, 2.1, 0.34],
  [594, 442, 422, 76, 4.9, 3.9, 0.36], [974, 478, 340, 62, 5.4, 1.4, 0.32],
  [432, 566, 462, 68, 6.1, 2.7, 0.26],
];

// Siluet perahu nelayan jauh di laut malam: [x, y, scale, mastH, hasCabin, lightPhase]
const DISTANT_BOATS: ReadonlyArray<readonly [number, number, number, number, boolean, number]> = [
  [134, 836, 0.86, 62, true, 0.4], [288, 828, 0.64, 48, false, 1.9],
  [446, 824, 0.56, 42, true, 3.1], [654, 826, 0.62, 46, false, 0.8],
  [818, 834, 0.82, 58, true, 2.5], [972, 838, 0.74, 52, false, 4.2],
];

// Tiang dermaga kayu di tepi laut jauh: [x, topY, botY, width]
const PIER_PILINGS: ReadonlyArray<readonly [number, number, number, number]> = [
  [52, 804, 964, 14], [116, 810, 968, 13], [184, 816, 972, 12], [254, 820, 974, 11],
  [826, 818, 974, 11], [896, 814, 970, 12], [964, 808, 966, 13], [1030, 802, 962, 14],
];

// Riak laut gelap memantulkan bulan pucat: [x, y, halfW, speed, phase, opacity]
const SEA_RIPPLES: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [94, 858, 76, 0.64, 0.3, 0.22], [276, 864, 92, 0.7, 1.4, 0.24],
  [498, 860, 108, 0.66, 2.5, 0.26], [736, 868, 124, 0.74, 3.6, 0.34],
  [874, 866, 136, 0.76, 0.9, 0.38], [162, 898, 98, 0.76, 1.9, 0.24],
  [412, 906, 118, 0.8, 3.0, 0.26], [696, 912, 128, 0.78, 4.1, 0.34],
  [858, 916, 142, 0.82, 0.6, 0.4], [118, 944, 108, 0.84, 2.2, 0.22],
  [364, 952, 122, 0.88, 3.3, 0.24], [638, 958, 132, 0.86, 4.4, 0.28],
  [838, 964, 146, 0.9, 1.2, 0.38], [234, 994, 118, 0.92, 2.6, 0.2],
  [546, 1002, 136, 0.94, 3.8, 0.22], [818, 1006, 148, 0.96, 0.5, 0.34],
];

// Kabut pantai melayang di atas permukaan laut & dermaga: [cx, cy, rx, ry, drift, phase, opacity]
const COASTAL_MIST_BANDS: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
  [168, 846, 296, 42, 20, 0.4, 0.26], [556, 862, 362, 48, -16, 1.8, 0.28],
  [934, 852, 308, 44, 22, 3.0, 0.26], [304, 924, 378, 52, 26, 1.0, 0.24],
  [774, 938, 396, 56, -24, 3.5, 0.26], [226, 1012, 344, 50, 28, 2.2, 0.2],
  [694, 1024, 408, 58, -20, 4.2, 0.2],
];

// Garis gelombang atap seng miring aula (Lapis 2)
const ROOF_CORRUGATIONS: ReadonlyArray<number> = [
  -120, -72, -24, 24, 72, 120, 168, 216, 264, 312, 360, 408, 456, 504, 552, 600, 648, 696,
  744, 792, 840, 888, 936, 984, 1032, 1080, 1128, 1176, 1224,
];

// Kolom beton dinding terbuka aula (Lapis 2): [x, w, depthShade]
const CONCRETE_COLUMNS: ReadonlyArray<readonly [number, number, number]> = [
  [78, 64, 0.92], [292, 50, 0.78], [738, 50, 0.78], [938, 64, 0.92],
];

// 6 lampu sorot pucat menggantung di rangka atap aula: [cx, topY, fixtureY, staysOnWhenHalfOut, flickerPhase]
const FLOODLIGHTS: ReadonlyArray<readonly [number, number, number, boolean, number]> = [
  [168, 518, 594, false, 0.4], [318, 496, 586, true, 1.7], [468, 476, 578, false, 2.9],
  [612, 476, 578, true, 0.9], [762, 496, 586, false, 3.8], [912, 518, 594, true, 2.1],
];

// 7 keranjang anyaman kosong berjajar di tepi aula (Lapis 3): [baseX, baseY, scale, shiftXPart2, shiftYPart2, rotPart2, delaySec]
const WOVEN_BASKETS: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
  [276, 1112, 0.72, 46, 14, 7.5, 0.12], [218, 1186, 0.84, 68, 22, -6.2, 0.45],
  [154, 1274, 0.98, 84, 28, 9.0, 0.82], [98, 1378, 1.12, 62, 16, -5.0, 1.25],
  [854, 1166, 0.76, -42, 18, -8.2, 0.28], [916, 1252, 0.92, -68, 24, 6.8, 0.68],
  [976, 1354, 1.08, -58, 16, -7.4, 1.08],
];

// 8 jejak kaki basah mendekati lantai depan (muncul bertahap di Bagian 2 beat 8): [x, y, rotDeg, isRight, revealTime, scale]
const WET_FOOTPRINTS: ReadonlyArray<readonly [number, number, number, boolean, number, number]> = [
  [404, 1204, 16, false, 24.48, 0.64], [442, 1232, 12, true, 24.78, 0.7],
  [428, 1264, 14, false, 25.08, 0.77], [474, 1296, 8, true, 25.38, 0.84],
  [458, 1330, 10, false, 25.7, 0.92], [506, 1364, 4, true, 26.02, 1.0],
  [488, 1402, 6, false, 26.36, 1.08], [538, 1438, -2, true, 26.72, 1.16],
];

// Kepulan kabut dingin rendah di dalam aula (Lapis 4): [cx, baseY, rx, ry, driftX, riseSpeed, phase, baseOp]
const HALL_MIST_PLUMES: ReadonlyArray<readonly [number, number, number, number, number, number, number, number]> = [
  [186, 1084, 224, 68, 34, 14, 0.3, 0.32], [486, 1046, 256, 74, -26, 16, 1.4, 0.34],
  [824, 1072, 238, 70, 30, 15, 2.6, 0.32], [276, 1218, 274, 80, -32, 12, 0.9, 0.3],
  [614, 1236, 294, 84, 28, 14, 2.1, 0.32], [924, 1204, 248, 74, -24, 12, 3.7, 0.28],
  [174, 1372, 262, 78, 36, 10, 1.7, 0.26], [528, 1396, 312, 86, -28, 11, 3.1, 0.28],
  [864, 1368, 268, 76, 24, 10, 4.4, 0.26], [372, 886, 188, 54, 22, 18, 0.6, 0.24],
  [688, 898, 198, 58, -20, 18, 2.9, 0.24], [536, 792, 174, 48, 16, 20, 1.2, 0.22],
];

// Partikel kabut & debu garam laut melayang di sorot lampu (Lapis 4): [x, y, r, dx, dy, phase, baseOp]
const MIST_PARTICLES: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
  [124, 642, 2.4, 22, -16, 0.2, 0.56], [216, 756, 2.8, -18, -20, 1.1, 0.64],
  [308, 694, 2.3, 20, -14, 2.0, 0.68], [394, 818, 2.9, -16, -22, 0.7, 0.72],
  [476, 712, 2.5, 22, -18, 2.8, 0.76], [558, 644, 2.4, -14, -16, 1.5, 0.74],
  [642, 768, 2.8, 18, -20, 3.4, 0.76], [724, 686, 2.3, -20, -14, 0.4, 0.7],
  [814, 796, 2.7, 24, -18, 2.3, 0.68], [902, 728, 2.3, -18, -22, 4.1, 0.62],
  [986, 668, 2.6, 20, -16, 1.3, 0.56], [248, 946, 2.5, 18, -20, 3.0, 0.62],
  [362, 1024, 2.2, -22, -16, 4.5, 0.66], [488, 938, 2.9, 16, -22, 1.9, 0.76],
  [606, 976, 2.6, -18, -18, 2.6, 0.74], [738, 1048, 2.4, 22, -14, 0.8, 0.7],
  [854, 952, 2.7, -16, -20, 3.8, 0.68], [948, 1036, 2.3, 18, -16, 1.7, 0.6],
  [168, 1142, 2.6, -20, -18, 4.3, 0.56], [324, 1216, 2.4, 16, -16, 0.1, 0.58],
  [456, 1278, 2.8, -18, -20, 1.8, 0.64], [592, 1188, 2.5, 20, -14, 3.2, 0.66],
  [712, 1244, 2.3, -14, -18, 4.7, 0.62], [836, 1162, 2.7, 18, -20, 2.4, 0.66],
  [524, 568, 2.2, -16, -12, 1.1, 0.62], [654, 592, 2.4, 18, -14, 3.6, 0.6],
  [382, 578, 2.3, -14, -16, 0.5, 0.6], [788, 608, 2.5, 20, -12, 2.8, 0.58],
  [444, 868, 2.6, 14, -18, 1.4, 0.74], [674, 884, 2.5, -16, -16, 3.1, 0.72],
];

// Tetesan air jatuh deterministik dari talang atap aula ke lantai beton basah (Lapis 4): [x, startY, endY, cycleSec, offsetSec]
const ROOF_DRIPS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [146, 558, 1344, 2.6, 0.1], [272, 542, 1242, 3.1, 1.3],
  [396, 526, 1388, 2.8, 0.7], [664, 526, 1362, 3.3, 2.1],
  [786, 542, 1276, 2.7, 1.6], [922, 558, 1326, 3.0, 0.4],
  [512, 514, 1428, 3.5, 2.6], [848, 548, 1404, 2.9, 1.1],
];

// Tetesan air buram menempel di tepi lensa kamera (Lapis 5): [x, y, rx, ry, rotDeg, opacity]
const LENS_WATER_DROPS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [68, 224, 14, 20, 8, 0.42], [132, 368, 10, 14, -6, 0.34],
  [52, 588, 16, 24, 12, 0.44], [96, 854, 12, 18, -10, 0.36],
  [62, 1146, 18, 26, 6, 0.46], [154, 1364, 13, 19, -8, 0.38],
  [1012, 212, 15, 22, -10, 0.42], [948, 396, 11, 16, 8, 0.34],
  [1024, 654, 17, 24, -6, 0.44], [962, 926, 12, 18, 11, 0.38],
  [1014, 1198, 18, 27, -7, 0.46], [918, 1396, 13, 19, 9, 0.36],
  [264, 158, 10, 14, 5, 0.3], [818, 148, 11, 15, -7, 0.3],
];

// Partikel bokeh kabut pantai sangat dekat lensa kamera (Lapis 5): [x, y, r, dx, dy, phase, opacity]
const FORE_MIST_BOKEH: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
  [126, 434, 11.4, 24, -24, 0.5, 0.16], [288, 702, 8.6, -18, -20, 1.8, 0.14],
  [862, 456, 11.8, 26, -26, 2.9, 0.17], [946, 932, 9.6, -20, -24, 4.2, 0.16],
  [188, 1296, 12.2, 28, -28, 1.2, 0.18], [782, 1384, 8.4, -16, -22, 3.4, 0.15],
  [508, 304, 8.0, 18, -18, 5.1, 0.13], [654, 1212, 9.8, -22, -24, 0.9, 0.15],
  [104, 872, 10.6, 22, -22, 2.4, 0.16], [974, 1416, 9.2, -24, -24, 4.6, 0.15],
];

// Retak & noda lembap lantai beton (Lapis 3): [x1, y1, x2, y2, x3, y3]
const FLOOR_CRACKS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [186, 1138, 224, 1168, 268, 1184], [372, 1312, 404, 1344, 392, 1386],
  [648, 1264, 688, 1292, 722, 1318], [814, 1396, 782, 1432, 804, 1474],
  [264, 1442, 308, 1468, 294, 1508],
];

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const easeInOut = (x: number): number => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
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

// Interpolasi warna RGB deterministik (kuning sorot <-> biru dingin <-> hangat kenangan/fajar)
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
// STATUS ADEGAN DETERMINISTIK PER BAGIAN & BEAT (Bagian 1, 2, 3)
// ============================================================================
interface SceneState {
  part: number;
  camX: number;
  camY: number;
  dolly: number;
  bellAngle: number;
  clapperAngle: number;
  bellRingPulse: number;
  ropePullDown: number;
  chalkNumberProgress: number;
  lunasProgress: number;
  chalkFloatOpacity: number;
  chalkX: number;
  chalkY: number;
  chalkRot: number;
  chalkDustOpacity: number;
  drawerOpen: number;
  basketShift: number;
  basketScrape: number;
  footprintAlpha: number;
  footprintRevealTime: number;
  lampsHalfOut: number;
  lampFlicker: number;
  lampFullWarm: number;
  coldChill: number;
  mistDensity: number;
  warmMemory: number;
  dawnProgress: number;
  dreadDim: number;
  beatGlowPulse: number;
}

const computeBellStrike = (
  narTime: number,
  strikeTime: number,
  amplitude: number,
  decay: number,
  freq: number
): { angle: number; pulse: number } => {
  const dt = narTime - strikeTime;
  if (dt < 0 || dt > 5.0) return { angle: 0, pulse: 0 };
  const env = Math.exp(-dt * decay);
  const angle = Math.sin(dt * freq) * amplitude * env;
  const pulse = Math.exp(-dt * 4.2) * clamp01(1 - dt * 0.65);
  return { angle, pulse };
};

const computeSceneState = (part: number, t: number, narTime: number): SceneState => {
  const breathX = Math.sin(t * 0.48) * 3.8;
  const breathY = Math.cos(t * 0.36) * 3.0;
  const beatGlowPulse = 0.5 + 0.5 * Math.sin(t * 1.9);

  if (part === 1) {
    // BAGIAN 1: Kamera berbeda di setiap beat (dari laut ke aula -> lantai -> keranjang -> lonceng -> kabut -> dentang 3x -> aula sepi -> papan harga -> menoleh -> kapur melayang & jatuh)
    const camTimes = [
      -3.0, 0.0, 2.44, 2.94, 5.74, 6.32, 8.82, 9.46, 12.8, 13.34, 15.38, 15.86, 18.1,
      18.62, 20.78, 21.36, 24.14, 24.76, 26.2, 27.44, 30.44, 31.55, 34.5,
    ];
    const camXBase = smoothTimeline(narTime, camTimes, [
      22, 16, -14, -10, 26, 48, 212, 178, 0, -8, -36, -24, 4, 14, 62, -216, -296, -264,
      -92, -292, -304, -14, -8,
    ]);
    const camYBase = smoothTimeline(narTime, camTimes, [
      186, 168, 38, 14, -158, -146, -106, -84, 16, 24, 62, 46, 18, 8, -26, -54, -74, -62,
      -18, -72, -66, -212, -206,
    ]);
    const dolly = smoothTimeline(narTime, camTimes, [
      0.02, 0.04, 0.18, 0.22, 0.32, 0.34, 0.46, 0.5, 0.72, 0.68, 0.46, 0.54, 0.88, 0.78,
      0.18, 0.58, 0.76, 0.68, 0.46, 0.8, 0.84, 0.58, 0.54,
    ]);

    // Lonceng kuningan berdentang 3 kali pada beat 5 (15.86-18.10)
    const s1 = computeBellStrike(narTime, 15.96, 25, 1.35, 7.2);
    const s2 = computeBellStrike(narTime, 16.72, -29, 1.3, 7.6);
    const s3 = computeBellStrike(narTime, 17.46, 33, 0.95, 6.8);
    const bellAngle = Math.sin(t * 0.7) * 0.55 + s1.angle + s2.angle + s3.angle;
    const clapperAngle =
      bellAngle * 1.42 + Math.sin(t * 14.5) * (s1.pulse + s2.pulse + s3.pulse) * 9;
    const bellRingPulse = clamp01(s1.pulse + s2.pulse + s3.pulse);

    // Getaran kamera saat menoleh gemetar (24.76-27.44) & hentakan lonceng
    const turnTremor =
      narTime >= 24.76 && narTime <= 27.6
        ? Math.sin(t * 28) * 4.5 * Math.sin(((narTime - 24.76) / 2.84) * Math.PI)
        : 0;
    const bellImpactShake = bellRingPulse * Math.sin(t * 36) * 5.2;

    // Angka kapur muncul sendiri di papan tulis harga (beat 7 sebagian, beat 9 selesai)
    const chalkNumberProgress = smoothTimeline(
      narTime,
      [21.3, 21.8, 24.1, 27.44, 30.35],
      [0, 0.14, 0.62, 0.66, 1.0]
    );

    // Kapur putih melayang menulis di papan lalu jatuh ke lantai depan dekat sepatu (27.44-32.42)
    const chalkFloatOpacity = interpolate(narTime, [27.3, 27.62], [0, 1], clamp);
    let chalkX = 766;
    let chalkY = 980;
    let chalkRot = -24;
    let chalkDustOpacity = 0;

    if (narTime >= 27.44 && narTime < 30.48) {
      const wp = clamp01((narTime - 27.44) / 3.04);
      chalkX = 766 + wp * 58 + Math.sin(t * 16) * 3.2;
      chalkY = 978 + Math.cos(t * 19) * 8.5;
      chalkRot = -26 + Math.sin(t * 12) * 8;
      chalkDustOpacity = 0.85 * Math.sin(wp * Math.PI);
    } else if (narTime >= 30.48) {
      const fp = clamp01((narTime - 30.48) / 0.94);
      const bounceP = clamp01((narTime - 31.42) / 0.72);
      if (fp < 1) {
        chalkX = 824 - 262 * easeInOut(fp);
        chalkY = 978 + 388 * fp * fp;
        chalkRot = -22 + fp * 208;
        chalkDustOpacity = (1 - fp) * 0.45;
      } else {
        const bounceArc = Math.sin(bounceP * Math.PI) * 28 * (1 - bounceP * 0.7);
        chalkX = 562 - 22 * easeInOut(bounceP);
        chalkY = 1366 - bounceArc;
        chalkRot = 186 + bounceP * 32;
        chalkDustOpacity = Math.max(0, 0.45 * (1 - bounceP * 1.4));
      }
    }

    const coldChill = smoothTimeline(narTime, [0, 12.8, 13.5, 15.4, 21.0, 27.5, 33.0], [0.14, 0.2, 0.62, 0.86, 0.82, 0.92, 0.94]);
    const mistDensity = smoothTimeline(narTime, [0, 12.8, 14.2, 15.6, 24.0, 33.0], [0.34, 0.4, 0.78, 0.92, 0.88, 0.94]);
    const dreadDim = smoothTimeline(narTime, [0, 13.2, 15.9, 18.2, 24.8, 30.8, 33.0], [0.02, 0.08, 0.16, 0.12, 0.18, 0.22, 0.24]);
    const lampFlicker = narTime >= 15.8 && narTime <= 18.5 ? 0.22 * (0.5 + 0.5 * Math.sin(t * 26)) : 0;

    return {
      part, camX: camXBase + breathX + turnTremor + bellImpactShake, camY: camYBase + breathY + bellImpactShake * 0.5, dolly,
      bellAngle, clapperAngle, bellRingPulse, ropePullDown: 0,
      chalkNumberProgress, lunasProgress: 0, chalkFloatOpacity, chalkX, chalkY, chalkRot, chalkDustOpacity,
      drawerOpen: 0, basketShift: 0, basketScrape: 0, footprintAlpha: 0, footprintRevealTime: 0,
      lampsHalfOut: 0, lampFlicker, lampFullWarm: 0, coldChill, mistDensity, warmMemory: 0, dawnProgress: 0, dreadDim, beatGlowPulse,
    };
  }

  if (part === 2) {
    // BAGIAN 2: Kamera berbeda di setiap beat (pungut kapur -> lampu kedip -> laci/buku -> angka sama -> Pak Darmo hangat -> wafat redup -> lampu padam separuh -> keranjang bergeser -> jejak basah -> lonceng keras di atas kepala)
    const camTimes = [
      -3.0, 0.0, 2.62, 3.1, 4.66, 5.16, 7.64, 8.22, 11.08, 11.58, 15.3, 19.06, 21.24, 24.38, 27.32, 28.4, 30.14, 32.5,
    ];
    const camXBase = smoothTimeline(narTime, camTimes, [-10, -8, 24, 18, -26, 22, 36, 32, -52, 32, 42, 4, 48, 202, 18, 2, 0, 0]);
    const camYBase = smoothTimeline(narTime, camTimes, [-204, -196, -88, -58, 158, 86, -142, -146, -120, -114, -100, -14, 92, -134, -214, 14, 28, 24]);
    const dolly = smoothTimeline(narTime, camTimes, [0.44, 0.46, 0.56, 0.5, 0.3, 0.42, 0.78, 0.8, 0.86, 0.82, 0.72, 0.44, 0.18, 0.52, 0.66, 0.88, 0.94, 0.9]);

    let lampFlicker = 0;
    if (narTime >= 3.05 && narTime <= 4.78) {
      const wave = Math.sin(t * 34) * Math.cos(t * 19);
      lampFlicker = wave > 0.12 ? 0.78 : wave < -0.25 ? 0.42 : 0.1;
    } else if (narTime >= 18.6 && narTime <= 19.3) {
      lampFlicker = 0.5 + 0.5 * Math.sin(t * 42);
    }

    const lampsHalfOut = smoothTimeline(narTime, [19.0, 19.32, 20.1], [0, 0.88, 1.0]);
    const drawerOpen = smoothTimeline(narTime, [5.16, 6.42, 7.4], [0, 0.84, 1.0]);
    const warmMemory = smoothTimeline(narTime, [11.3, 12.2, 14.8, 16.4, 18.6], [0, 0.82, 0.94, 0.34, 0]);
    const basketShift = smoothTimeline(narTime, [21.24, 22.8, 24.3], [0, 0.68, 1.0]);
    const basketScrape = narTime >= 21.3 && narTime <= 24.32 ? Math.sin(((narTime - 21.3) / 3.02) * Math.PI) : 0;
    const footprintAlpha = smoothTimeline(narTime, [24.3, 24.7], [0, 1]);

    // Lonceng berdentang keras tepat di atas kepala pada beat 9 (27.32-30.14)
    const h1 = computeBellStrike(narTime, 28.42, 36, 1.15, 7.8);
    const h2 = computeBellStrike(narTime, 29.22, -38, 0.9, 7.4);
    const bellAngle = Math.sin(t * 1.15) * (1.2 + lampsHalfOut * 1.8) + h1.angle + h2.angle;
    const clapperAngle = bellAngle * 1.48 + Math.sin(t * 16) * (h1.pulse + h2.pulse) * 11;
    const bellRingPulse = clamp01(h1.pulse + h2.pulse);
    const impactShake = bellRingPulse * Math.sin(t * 40) * 6.8;

    const chalkFloatOpacity = interpolate(narTime, [0.1, 0.9], [0.92, 0], clamp);
    const coldChill = smoothTimeline(narTime, [0, 11.5, 14.2, 16.8, 19.2, 24.5, 31.0], [0.68, 0.56, 0.16, 0.62, 0.88, 0.94, 0.96]);
    const mistDensity = smoothTimeline(narTime, [0, 12.0, 15.0, 19.2, 24.5, 31.0], [0.72, 0.58, 0.44, 0.86, 0.94, 0.96]);
    const dreadDim = smoothTimeline(narTime, [0, 11.8, 15.3, 19.06, 21.2, 27.3, 30.8], [0.12, 0.06, 0.16, 0.28, 0.34, 0.36, 0.3]);

    return {
      part, camX: camXBase + breathX + impactShake, camY: camYBase + breathY + impactShake * 0.6, dolly,
      bellAngle, clapperAngle, bellRingPulse, ropePullDown: 0,
      chalkNumberProgress: 1, lunasProgress: 0, chalkFloatOpacity, chalkX: 540, chalkY: 1366, chalkRot: 218, chalkDustOpacity: 0,
      drawerOpen, basketShift, basketScrape, footprintAlpha, footprintRevealTime: narTime,
      lampsHalfOut, lampFlicker, lampFullWarm: 0, coldChill, mistDensity, warmMemory, dawnProgress: 0, dreadDim, beatGlowPulse,
    };
  }

  // BAGIAN 3: Kamera berbeda di setiap beat (buku arsip -> upah pekerja -> cahaya menghangat -> menunggu selesai -> langkah ke papan -> tulis LUNAS -> tarik tali 1x -> keranjang diam & jejak memudar -> lampu menyala penuh -> fajar samar TAMAT)
  const camTimes = [
    -3.0, 0.0, 2.74, 3.3, 5.82, 6.34, 9.32, 9.86, 12.48, 13.06, 15.48, 16.06, 18.74, 19.22, 21.6, 22.22, 24.9, 25.52, 28.42, 32.4, 34.5,
  ];
  const camXBase = smoothTimeline(narTime, camTimes, [30, 32, 38, 30, -14, -10, 14, 10, -18, -42, -264, -278, -312, -242, -16, 14, 104, 72, 0, 8, 10]);
  const camYBase = smoothTimeline(narTime, camTimes, [-144, -146, -160, -154, -136, -122, -46, -34, 16, 4, -64, -70, -82, -52, 12, -26, -158, -108, 48, 86, 92]);
  const dolly = smoothTimeline(narTime, camTimes, [0.72, 0.74, 0.88, 0.86, 0.76, 0.72, 0.48, 0.5, 0.62, 0.6, 0.68, 0.74, 0.86, 0.8, 0.74, 0.66, 0.36, 0.32, 0.2, 0.06, 0.04]);

  const readTremble = narTime >= 0 && narTime <= 2.74 ? Math.sin(t * 22) * 2.2 * (1 - narTime / 2.74) : 0;
  const lunasProgress = smoothTimeline(narTime, [16.1, 16.5, 18.5], [0, 0.18, 1.0]);
  const ropePullDown = smoothTimeline(narTime, [19.22, 19.95, 20.65, 21.4], [0, 28, 12, 0]);
  const gentleToll = computeBellStrike(narTime, 19.92, 16, 0.92, 5.2);
  const calmFactor = smoothTimeline(narTime, [21.5, 25.0], [1, 0]);
  const bellAngle = gentleToll.angle + Math.sin(t * 0.65) * 0.4 * calmFactor;
  const clapperAngle = bellAngle * 1.25;
  const bellRingPulse = gentleToll.pulse * 0.75;

  const footprintAlpha = smoothTimeline(narTime, [0, 22.2, 24.8], [0.85, 0.78, 0]);
  const lampsHalfOut = smoothTimeline(narTime, [0, 25.4, 26.25], [1, 1, 0]);
  const lampFullWarm = smoothTimeline(narTime, [25.5, 27.6, 31.5], [0, 0.78, 1.0]);
  const warmMemory = smoothTimeline(narTime, [5.8, 7.6, 11.8, 16.2, 21.2, 26.0], [0, 0.62, 0.72, 0.84, 0.92, 0.65]);
  const dawnProgress = smoothTimeline(narTime, [25.6, 28.4, 32.4], [0, 0.48, 1.0]);
  const coldChill = smoothTimeline(narTime, [0, 6.2, 16.0, 25.5, 28.4], [0.76, 0.54, 0.24, 0.14, 0]);
  const mistDensity = smoothTimeline(narTime, [0, 12.0, 22.0, 26.0, 31.0], [0.78, 0.62, 0.44, 0.24, 0.14]);
  const dreadDim = smoothTimeline(narTime, [0, 6.4, 16.0, 25.5, 27.5], [0.24, 0.16, 0.08, 0.06, 0]);
  const lampFlicker = narTime >= 25.52 && narTime <= 26.2 ? 0.35 * (0.5 + 0.5 * Math.sin(t * 36)) : 0;

  return {
    part, camX: camXBase + breathX + readTremble, camY: camYBase + breathY, dolly,
    bellAngle, clapperAngle, bellRingPulse, ropePullDown,
    chalkNumberProgress: 1, lunasProgress, chalkFloatOpacity: 0, chalkX: 892, chalkY: 980, chalkRot: -18,
    chalkDustOpacity: lunasProgress > 0.05 && lunasProgress < 0.96 ? 0.55 : 0,
    drawerOpen: 1, basketShift: 1, basketScrape: 0, footprintAlpha, footprintRevealTime: 30,
    lampsHalfOut, lampFlicker, lampFullWarm, coldChill, mistDensity, warmMemory, dawnProgress, dreadDim, beatGlowPulse,
  };
};

// ============================================================================
// LAPIS 1: Langit malam berawan bulan pucat, laut gelap jauh, siluet perahu &
// tiang dermaga, kabut pantai (berubah hangat fajar samar di akhir Bagian 3)
// ============================================================================
const Layer1SkySea: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const moonX = 834;
  const moonY = 252;
  const moonOpacity = 0.92 - dawn * 0.42;

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="skyNightGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dawn > 0.15 ? "#0b1628" : "#040a14"} />
          <stop offset="38%" stopColor={dawn > 0.15 ? "#172740" : "#091525"} />
          <stop offset="72%" stopColor={dawn > 0.15 ? "#2c3d54" : "#102135"} />
          <stop offset="100%" stopColor={dawn > 0.15 ? "#574e52" : "#162a40"} />
        </linearGradient>

        <linearGradient id="dawnHorizonGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffbe86" stopOpacity="0" />
          <stop offset="52%" stopColor="#f7a872" stopOpacity={(0.36 * dawn).toFixed(3)} />
          <stop offset="100%" stopColor="#ffd7a2" stopOpacity={(0.58 * dawn).toFixed(3)} />
        </linearGradient>

        <radialGradient id="moonHaloGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#eef7ff" stopOpacity="0.95" />
          <stop offset="22%" stopColor="#cde2f5" stopOpacity="0.46" />
          <stop offset="56%" stopColor="#6f94b8" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1b324a" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="seaWaterGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dawn > 0.2 ? "#1b2e42" : "#0a1726"} />
          <stop offset="42%" stopColor={dawn > 0.2 ? "#122132" : "#07111d"} />
          <stop offset="100%" stopColor="#040a12" />
        </linearGradient>

        <radialGradient id="moonSeaGlint" cx="50%" cy="15%" r="65%">
          <stop
            offset="0%"
            stopColor={dawn > 0.25 ? "#ffd4a0" : "#cce2f7"}
            stopOpacity={dawn > 0.25 ? "0.42" : "0.28"}
          />
          <stop offset="55%" stopColor="#6c92b4" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#07111d" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Langit malam pantai luas (dengan bleed ekstra agar aman saat paralaks) */}
      <rect x={-320} y={-240} width={1720} height={1100} fill="url(#skyNightGrad)" />
      {dawn > 0.01 && <rect x={-320} y={320} width={1720} height={540} fill="url(#dawnHorizonGrad)" />}

      {/* Bintang malam berkerdip halus (memudar saat fajar samar tiba) */}
      <g opacity={(1 - dawn * 0.82).toFixed(3)}>
        {NIGHT_STARS.map(([x, y, r, baseOp, phase], i) => {
          const twinkle = baseOp * (0.62 + 0.38 * Math.sin(t * 1.6 + phase));
          return <circle key={i} cx={x} cy={y} r={r} fill="#d9ecff" opacity={twinkle.toFixed(3)} />;
        })}
      </g>

      {/* Bulan pucat + halo berkabut di atas atap aula */}
      <g opacity={moonOpacity.toFixed(3)}>
        <circle cx={moonX} cy={moonY} r={218} fill="url(#moonHaloGrad)" />
        <circle cx={moonX} cy={moonY} r={54} fill="#e8f1fa" />
        <circle cx={moonX - 14} cy={moonY - 10} r={12} fill="#cddbe8" opacity="0.55" />
        <circle cx={moonX + 16} cy={moonY + 8} r={16} fill="#c2d2e2" opacity="0.45" />
        <circle cx={moonX - 4} cy={moonY + 20} r={9} fill="#cad8e6" opacity="0.42" />
        <circle cx={moonX + 12} cy={moonY - 18} r={7} fill="#d2e0ed" opacity="0.4" />
      </g>

      {/* Awan malam melayang perlahan melewati bulan */}
      <g>
        {NIGHT_CLOUDS.map(([cx, cy, rx, ry, speed, phase, op], i) => {
          const drift = Math.sin(t * 0.14 + phase) * speed * 9;
          const fillCol = mixRgba([20, 37, 58], [92, 74, 78], dawn * 0.65, op);
          return <ellipse key={i} cx={(cx + drift).toFixed(1)} cy={cy} rx={rx} ry={ry} fill={fillCol} />;
        })}
      </g>

      {/* Garis cakrawala laut gelap jauh */}
      <rect x={-320} y={832} width={1720} height={1280} fill="url(#seaWaterGrad)" />
      <ellipse cx={moonX - 10} cy={924} rx={296} ry={124} fill="url(#moonSeaGlint)" />

      {/* Siluet pemecah ombak / pulau samar di cakrawala jauh */}
      <path
        d="M -280 834 L -120 822 L 40 826 L 160 818 L 310 828 L 490 832 L 660 822 L 820 826 L 990 816 L 1160 824 L 1380 834 Z"
        fill="#06101b"
        opacity="0.92"
      />

      {/* Siluet perahu nelayan berlabuh di laut malam (berayun pelan mengikuti ombak) */}
      {DISTANT_BOATS.map(([bx, by, sc, mastH, hasCabin, phase], i) => {
        const bobY = Math.sin(t * 1.15 + phase) * 2.2;
        const tilt = Math.cos(t * 0.95 + phase) * 1.6;
        const mastLightOp = 0.45 + 0.35 * Math.sin(t * 1.8 + phase);
        return (
          <g key={i} transform={`translate(${bx}, ${(by + bobY).toFixed(1)}) rotate(${tilt.toFixed(2)}) scale(${sc})`}>
            <path d="M -52 0 Q -26 14 0 14 Q 28 14 54 -2 L 42 -12 L -44 -10 Z" fill="#050d16" />
            {hasCabin && <path d="M -20 -10 L -14 -28 L 14 -28 L 20 -10 Z" fill="#07121e" />}
            <line x1={2} y1={-10} x2={2} y2={-mastH} stroke="#07121e" strokeWidth={2.6} />
            <line x1={2} y1={-mastH + 6} x2={38} y2={-8} stroke="#0a1826" strokeWidth={1.3} />
            <line x1={2} y1={-mastH + 10} x2={-36} y2={-8} stroke="#0a1826" strokeWidth={1.2} />
            <circle cx={2} cy={-mastH} r={2.4} fill={dawn > 0.4 ? "#ffd6a0" : "#f5dc9b"} opacity={mastLightOp.toFixed(2)} />
            <ellipse cx={0} cy={18} rx={44} ry={5} fill="#03080e" opacity="0.55" />
          </g>
        );
      })}

      {/* Riak air laut gelap memantulkan sinar bulan / fajar samar */}
      {SEA_RIPPLES.map(([rx, ry, halfW, speed, phase, op], i) => {
        const shift = Math.sin(t * speed + phase) * 14;
        const glow = op * (0.72 + 0.28 * Math.sin(t * 1.4 + phase));
        const col = mixRgba([164, 204, 236], [255, 206, 152], dawn * 0.85, glow);
        return (
          <line
            key={i}
            x1={(rx - halfW + shift).toFixed(1)}
            y1={ry}
            x2={(rx + halfW + shift).toFixed(1)}
            y2={ry}
            stroke={col}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        );
      })}

      {/* Tiang dermaga kayu & tali tambat di kiri-kanan teluk */}
      <g opacity="0.9">
        <path d="M 52 848 Q 84 866 116 854 Q 150 870 184 858 Q 218 872 254 860" fill="none" stroke="#0a1622" strokeWidth={2.6} />
        <path d="M 826 860 Q 860 872 896 856 Q 930 868 964 852 Q 998 866 1030 846" fill="none" stroke="#0a1622" strokeWidth={2.6} />
        {PIER_PILINGS.map(([px, topY, botY, pw], i) => (
          <g key={i}>
            <rect x={px - pw / 2} y={topY} width={pw} height={botY - topY} fill="#08131f" />
            <rect x={px - pw / 2} y={topY} width={3} height={botY - topY} fill={dawn > 0.3 ? "#4b4e5a" : "#223950"} opacity="0.34" />
            <ellipse cx={px} cy={topY} rx={pw / 2} ry={3} fill="#142436" />
          </g>
        ))}
      </g>

      {/* Lapisan kabut pantai melayang lembut di atas air */}
      <g>
        {COASTAL_MIST_BANDS.map(([cx, cy, rx, ry, drift, phase, baseOp], i) => {
          const dx = Math.sin(t * 0.24 + phase) * drift;
          const op = baseOp * (0.65 + 0.65 * state.mistDensity);
          const fill = mixRgba([148, 184, 212], [238, 198, 166], dawn * 0.72, op);
          return <ellipse key={i} cx={(cx + dx).toFixed(1)} cy={cy} rx={rx} ry={ry} fill={fill} />;
        })}
      </g>
    </svg>
  );
};

// ============================================================================
// LAPIS 2: Bangunan aula pelelangan besar beratap seng miring, dinding terbuka
// berkolom beton, papan nama samar, deretan lampu sorot pucat di langit-langit
// ============================================================================
const Layer2HallStructure: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const warm = clamp01(state.warmMemory * 0.6 + state.lampFullWarm * 0.8 + dawn * 0.7);

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="roofTinGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b2634" />
          <stop offset="55%" stopColor="#121b26" />
          <stop offset="100%" stopColor="#0a111a" />
        </linearGradient>

        <linearGradient id="concreteColGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#141d27" />
          <stop offset="32%" stopColor="#26323f" />
          <stop offset="70%" stopColor="#1c2733" />
          <stop offset="100%" stopColor="#0f1720" />
        </linearGradient>

        <linearGradient id="signboardGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#222e3a" />
          <stop offset="100%" stopColor="#141c24" />
        </linearGradient>

        <linearGradient id="kneeWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#222e3b" />
          <stop offset="100%" stopColor="#101822" />
        </linearGradient>

        <radialGradient id="lampBulbGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={warm > 0.35 ? "#fff4cf" : "#f5f4d8"} stopOpacity="0.95" />
          <stop offset="45%" stopColor={warm > 0.35 ? "#f5c778" : "#d9dfbe"} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#8fa08c" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Atap seng miring besar dengan puncak di tengah */}
      <path d="M -320 582 L 540 404 L 1400 582 L 1400 638 L 540 470 L -320 638 Z" fill="url(#roofTinGrad)" />
      <polygon points="-320,624 540,464 1400,624 1400,664 -320,664" fill="#091018" />

      {/* Garis-garis gelombang seng miring */}
      <g opacity="0.42">
        {ROOF_CORRUGATIONS.map((rx, i) => {
          const distFromCenter = Math.abs(rx - 540);
          const topY = 406 + distFromCenter * 0.204;
          const botY = topY + 66;
          return (
            <line
              key={i}
              x1={rx}
              y1={topY.toFixed(1)}
              x2={rx}
              y2={botY.toFixed(1)}
              stroke={i % 2 === 0 ? "#2f3f52" : "#0b121b"}
              strokeWidth={3.2}
            />
          );
        })}
      </g>

      {/* Rangka baja/kayu kuda-kuda atap aula */}
      <g stroke="#1b2633" strokeWidth={8} fill="none">
        <line x1={-300} y1={604} x2={1380} y2={604} stroke="#141e29" strokeWidth={12} />
        <line x1={80} y1={528} x2={1000} y2={528} strokeWidth={7} />
        <line x1={540} y1={466} x2={540} y2={604} strokeWidth={8} />
        <line x1={540} y1={466} x2={316} y2={604} strokeWidth={6} />
        <line x1={540} y1={466} x2={764} y2={604} strokeWidth={6} />
        <line x1={316} y1={506} x2={132} y2={604} strokeWidth={5} />
        <line x1={764} y1={506} x2={948} y2={604} strokeWidth={5} />
        <line x1={316} y1={506} x2={316} y2={604} strokeWidth={6} />
        <line x1={764} y1={506} x2={764} y2={604} strokeWidth={6} />
      </g>

      {/* Talang hujan berkarat di pinggir atap */}
      <path d="M -320 624 L 540 468 L 1400 624" fill="none" stroke="#2f3b48" strokeWidth={4} opacity="0.7" />

      {/* Dinding rendah beton (knee wall) terbuka sehingga laut malam terlihat di celah kolom */}
      <rect x={-320} y={934} width={664} height={110} fill="url(#kneeWallGrad)" />
      <rect x={738} y={934} width={662} height={110} fill="url(#kneeWallGrad)" />
      <g stroke="#1c2734" strokeWidth={4} opacity="0.85">
        <line x1={142} y1={876} x2={292} y2={876} />
        <line x1={142} y1={906} x2={292} y2={906} />
        <line x1={788} y1={876} x2={938} y2={876} />
        <line x1={788} y1={906} x2={938} y2={906} />
        <line x1={342} y1={932} x2={738} y2={932} strokeWidth={6} stroke="#1a2531" />
        <rect x={342} y={936} width={396} height={74} fill="#121b25" opacity="0.92" />
      </g>

      {/* Empat kolom beton tebal aula dengan noda lembap & retakan */}
      {CONCRETE_COLUMNS.map(([cx, cw, shade], i) => (
        <g key={i} opacity={shade}>
          <rect x={cx} y={536} width={cw} height={510} fill="url(#concreteColGrad)" />
          <rect x={cx - 8} y={528} width={cw + 16} height={24} fill="#1d2834" />
          <rect x={cx - 10} y={1006} width={cw + 20} height={42} fill="#17212c" />
          <rect
            x={cx + 4}
            y={554}
            width={4}
            height={452}
            fill={warm > 0.35 ? "#ffd7a6" : "#8fb3d4"}
            opacity={(0.12 + warm * 0.1).toFixed(3)}
          />
          <path
            d={`M ${cx + cw * 0.42} 576 L ${cx + cw * 0.48} 690 L ${cx + cw * 0.38} 810 L ${cx + cw * 0.44} 960`}
            fill="none"
            stroke="#0b1118"
            strokeWidth={2.2}
            opacity="0.65"
          />
          <rect x={cx + cw * 0.16} y={904} width={cw * 0.68} height={102} fill="#0c141d" opacity="0.48" />
        </g>
      ))}

      {/* Tali tambat melingkar & kail timbangan ikan tua tergantung di kolom sisi */}
      <g opacity="0.72">
        <ellipse cx={112} cy={814} rx={24} ry={34} fill="none" stroke="#3a3329" strokeWidth={7} />
        <ellipse cx={112} cy={814} rx={17} ry={25} fill="none" stroke="#27221b" strokeWidth={5} />
        <line x1={970} y1={604} x2={970} y2={714} stroke="#1d2630" strokeWidth={4} />
        <circle cx={970} cy={738} r={24} fill="#1a242e" stroke="#2c3947" strokeWidth={3} />
        <circle cx={970} cy={738} r={17} fill="#0e161f" />
        <line x1={970} y1={738} x2={980} y2={729} stroke="#9fb0bf" strokeWidth={2} />
        <path d="M 970 762 L 970 790 Q 970 806 958 806 Q 948 806 950 794" fill="none" stroke="#2a3542" strokeWidth={4} />
      </g>

      {/* Papan nama samar di bawah kuda-kuda atap aula */}
      <g>
        <line x1={386} y1={498} x2={386} y2={526} stroke="#232d38" strokeWidth={4} />
        <line x1={694} y1={498} x2={694} y2={526} stroke="#232d38" strokeWidth={4} />
        <rect x={344} y={522} width={392} height={54} rx={4} fill="url(#signboardGrad)" stroke="#334354" strokeWidth={3} />
        <rect x={352} y={530} width={376} height={38} fill="none" stroke="#2a3847" strokeWidth={1.5} opacity="0.7" />
        <circle cx={362} cy={539} r={2.4} fill="#44372d" />
        <circle cx={718} cy={539} r={2.4} fill="#44372d" />
        <circle cx={362} cy={559} r={2.4} fill="#44372d" />
        <circle cx={718} cy={559} r={2.4} fill="#44372d" />
        <text
          x={540}
          y={556}
          textAnchor="middle"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize={22}
          fontWeight={700}
          letterSpacing={3.2}
          fill={warm > 0.35 ? "#cfc4b2" : "#8ea2b4"}
          opacity="0.54"
        >
          AULA PELELANGAN IKAN
        </text>
      </g>

      {/* Deretan 6 lampu sorot pucat di langit-langit aula */}
      {FLOODLIGHTS.map(([lx, topY, fy, staysOn, phase], i) => {
        const halfCut = staysOn ? 0 : state.lampsHalfOut;
        const flickDip = state.lampFlicker * (0.55 + 0.45 * Math.sin(t * 29 + phase));
        const power = clamp01((1 - halfCut) * (1 - flickDip));
        const pulse = 0.92 + 0.08 * Math.sin(t * 2.4 + phase);
        const effPower = power * pulse;
        const bulbColor = mixRgba([228, 236, 206], [255, 224, 168], warm, 0.95);

        return (
          <g key={i}>
            <line x1={lx} y1={topY} x2={lx} y2={fy - 14} stroke="#16202a" strokeWidth={3.5} />
            <path
              d={`M ${lx - 26} ${fy + 2} L ${lx - 13} ${fy - 16} L ${lx + 13} ${fy - 16} L ${lx + 26} ${fy + 2} Z`}
              fill="#1b2530"
              stroke="#2d3b4a"
              strokeWidth={2}
            />
            {effPower > 0.04 ? (
              <>
                <circle cx={lx} cy={fy + 8} r={48} fill="url(#lampBulbGlow)" opacity={(effPower * 0.86).toFixed(3)} />
                <ellipse cx={lx} cy={fy + 4} rx={16} ry={7} fill={bulbColor} opacity={effPower.toFixed(3)} />
              </>
            ) : (
              <ellipse cx={lx} cy={fy + 4} rx={14} ry={6} fill="#141c24" opacity="0.85" />
            )}
          </g>
        );
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 3 (TAJAM — OBJEK HERO): Interior aula pelelangan ikan
// Mimbar lelang kayu + laci & buku arsip tua, lonceng kuningan besar + tali,
// papan tulis harga hijau gelap + angka kapur & "LUNAS", kapur melayang/jatuh,
// keranjang anyaman kosong, lantai beton basah & jejak kaki basah
// ============================================================================
const Layer3AuctionInterior: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const warm = clamp01(state.warmMemory * 0.7 + state.lampFullWarm * 0.85 + dawn * 0.8);
  const floorDim = 1 - state.lampsHalfOut * 0.34;

  const numProg = state.chalkNumberProgress;
  const lunasProg = state.lunasProgress;
  const drawerShift = state.drawerOpen * 44;

  // Posisi ujung ayunan tali lonceng mengikuti sudut lonceng + tarikan di Bagian 3
  const bellRad = (state.bellAngle * Math.PI) / 180;
  const leverX = BELL_PIVOT.cx + Math.cos(bellRad) * 52;
  const leverY = BELL_PIVOT.cy + Math.sin(bellRad) * 52 + 8;
  const ropeEndX = 608 + Math.sin(bellRad) * 34 + Math.sin(t * 2.4) * (1.2 + state.bellRingPulse * 8);
  const ropeEndY = 1094 + state.ropePullDown;
  const ropeMidX = (leverX + ropeEndX) * 0.5 + Math.sin(bellRad) * 24;
  const ropeMidY = (leverY + ropeEndY) * 0.5 + 14;

  const boardNumText = "4.750.000".slice(0, Math.max(1, Math.round(numProg * 9)));
  const boardLunasText = "LUNAS".slice(0, Math.max(1, Math.round(lunasProg * 5)));

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="wetConcreteGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={warm > 0.4 ? "#273038" : "#16212c"} />
          <stop offset="28%" stopColor={warm > 0.4 ? "#232c35" : "#141f2a"} />
          <stop offset="68%" stopColor="#0f1822" />
          <stop offset="100%" stopColor="#080e15" />
        </linearGradient>

        <radialGradient id="floorPuddleSheen" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={warm > 0.35 ? "#ffd79c" : "#c6ddf0"} stopOpacity={(0.26 * floorDim).toFixed(3)} />
          <stop offset="65%" stopColor={warm > 0.35 ? "#9c8262" : "#5e7d9a"} stopOpacity={(0.1 * floorDim).toFixed(3)} />
          <stop offset="100%" stopColor="#0e1720" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="woodDarkGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#261a14" />
          <stop offset="32%" stopColor="#3d2a1f" />
          <stop offset="68%" stopColor="#322219" />
          <stop offset="100%" stopColor="#1e140f" />
        </linearGradient>

        <linearGradient id="woodTopGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4c3527" />
          <stop offset="100%" stopColor="#2d1e16" />
        </linearGradient>

        <linearGradient id="brassBellGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6a4b16" />
          <stop offset="24%" stopColor="#c49539" />
          <stop offset="46%" stopColor="#f6d87b" />
          <stop offset="68%" stopColor="#b9892e" />
          <stop offset="88%" stopColor="#7a561a" />
          <stop offset="100%" stopColor="#4c330c" />
        </linearGradient>

        <linearGradient id="brassLipGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2d275" />
          <stop offset="55%" stopColor="#a87924" />
          <stop offset="100%" stopColor="#4a310a" />
        </linearGradient>

        <linearGradient id="boardGreenGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#183029" />
          <stop offset="52%" stopColor="#122620" />
          <stop offset="100%" stopColor="#0c1b17" />
        </linearGradient>

        <linearGradient id="paperAgedGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#dfd1b2" />
          <stop offset="65%" stopColor="#cbb994" />
          <stop offset="100%" stopColor="#b29d76" />
        </linearGradient>

        <linearGradient id="basketBodyGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4a3723" />
          <stop offset="42%" stopColor="#755a3b" />
          <stop offset="76%" stopColor="#5d462d" />
          <stop offset="100%" stopColor="#362717" />
        </linearGradient>

        <linearGradient id="chalkStickGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#e4ebf0" />
          <stop offset="100%" stopColor="#b8c4cc" />
        </linearGradient>
      </defs>

      {/* ==================== LANTAI BETON BASAH ==================== */}
      <rect x={-380} y={FLOOR_Y} width={1840} height={1160} fill="url(#wetConcreteGrad)" />

      {/* Garis sambungan beton perspektif & retakan halus */}
      <g stroke="#0a121a" strokeWidth={2.4} opacity="0.72">
        <line x1={-340} y1={1088} x2={1420} y2={1088} />
        <line x1={-340} y1={1198} x2={1420} y2={1198} />
        <line x1={-340} y1={1348} x2={1420} y2={1348} />
        <line x1={-340} y1={1544} x2={1420} y2={1544} />
        <line x1={540} y1={FLOOR_Y} x2={540} y2={1980} />
        <line x1={380} y1={FLOOR_Y} x2={110} y2={1980} />
        <line x1={700} y1={FLOOR_Y} x2={970} y2={1980} />
        <line x1={220} y1={FLOOR_Y} x2={-280} y2={1760} />
        <line x1={860} y1={FLOOR_Y} x2={1360} y2={1760} />
      </g>
      <g fill="none" stroke="#081018" strokeWidth={1.8} opacity="0.58">
        {FLOOR_CRACKS.map(([x1, y1, x2, y2, x3, y3], i) => (
          <path key={i} d={`M ${x1} ${y1} L ${x2} ${y2} L ${x3} ${y3}`} />
        ))}
      </g>

      {/* Saluran drainase kisi besi memanjang di lantai beton */}
      <g opacity="0.78">
        <rect x={-260} y={1338} width={1600} height={18} fill="#0a1016" />
        {Array.from({ length: 38 }, (_, idx) => (
          <line key={idx} x1={-220 + idx * 42} y1={1339} x2={-232 + idx * 42} y2={1355} stroke="#24313d" strokeWidth={3} />
        ))}
      </g>

      {/* Genangan air reflektif di lantai beton basah */}
      <g>
        <ellipse cx={332} cy={1288} rx={154} ry={34} fill="url(#floorPuddleSheen)" />
        <ellipse cx={538} cy={1374} rx={220} ry={48} fill="url(#floorPuddleSheen)" />
        <ellipse cx={776} cy={1272} rx={152} ry={32} fill="url(#floorPuddleSheen)" />
        <ellipse cx={536} cy={1492} rx={246} ry={50} fill="url(#floorPuddleSheen)" />
        <ellipse cx={208} cy={1444} rx={124} ry={28} fill="url(#floorPuddleSheen)" />
        <ellipse cx={872} cy={1438} rx={134} ry={30} fill="url(#floorPuddleSheen)" />
      </g>

      {/* ==================== JEJAK KAKI BASAH DI LANTAI ==================== */}
      {state.footprintAlpha > 0.01 && (
        <g opacity={state.footprintAlpha.toFixed(3)}>
          {WET_FOOTPRINTS.map(([fx, fy, rot, isRight, revTime, sc], i) => {
            const appear = clamp01((state.footprintRevealTime - revTime) / 0.34);
            if (appear <= 0.01) return null;
            const ringScale = 1 + (1 - appear) * 0.55;
            const flip = isRight ? 1 : -1;
            const sheenCol = warm > 0.35 ? "#ffd7a0" : "#b8d9f0";
            return (
              <g
                key={i}
                transform={`translate(${fx}, ${fy}) rotate(${rot}) scale(${(sc * flip).toFixed(2)}, ${sc.toFixed(2)})`}
                opacity={(appear * 0.86).toFixed(3)}
              >
                {appear < 0.95 && (
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={24 * ringScale}
                    ry={38 * ringScale}
                    fill="none"
                    stroke="#a4cde6"
                    strokeWidth={1.6}
                    opacity={(0.52 * (1 - appear)).toFixed(3)}
                  />
                )}
                <path
                  d="M -11 -26 C -15 -14 -14 -2 -9 4 C -3 9 7 8 12 2 C 16 -6 14 -20 8 -28 C 2 -34 -7 -32 -11 -26 Z"
                  fill="#071019"
                  opacity="0.78"
                />
                <path
                  d="M -8 12 C -10 20 -8 29 -2 32 C 5 34 11 28 11 19 C 10 13 6 10 0 10 C -4 10 -7 11 -8 12 Z"
                  fill="#071019"
                  opacity="0.8"
                />
                <path d="M -7 -24 C -10 -14 -9 -4 -5 1" fill="none" stroke={sheenCol} strokeWidth={2.2} strokeLinecap="round" opacity="0.54" />
                <path d="M -4 16 C -5 22 -3 27 2 28" fill="none" stroke={sheenCol} strokeWidth={1.8} strokeLinecap="round" opacity="0.48" />
              </g>
            );
          })}
        </g>
      )}

      {/* ==================== PAPAN TULIS HARGA HIJAU GELAP ==================== */}
      <g>
        <ellipse cx={BOARD_POS.x + BOARD_POS.w / 2} cy={1240} rx={154} ry={22} fill="#060c13" opacity="0.62" />

        {/* Kaki kuda-kuda kayu (easel) penyangga papan tulis */}
        <polygon points="694,1110 714,1110 676,1252 656,1252" fill="#2b1e16" />
        <polygon points="898,1110 918,1110 956,1252 936,1252" fill="#231811" />
        <rect x={682} y={1182} width={246} height={14} fill="#251a13" />
        <rect x={792} y={818} width={24} height={32} fill="#2d1f16" />

        {/* Bingkai kayu & bidang papan hijau gelap */}
        <rect x={BOARD_POS.x} y={BOARD_POS.y} width={BOARD_POS.w} height={BOARD_POS.h} rx={5} fill="#35241a" stroke="#1d140e" strokeWidth={4} />
        <rect x={BOARD_POS.x + 14} y={BOARD_POS.y + 14} width={BOARD_POS.w - 28} height={BOARD_POS.h - 28} fill="url(#boardGreenGrad)" />
        <ellipse cx={BOARD_POS.x + 112} cy={BOARD_POS.y + 116} rx={84} ry={34} fill="#b9cec4" opacity="0.06" />
        <ellipse cx={BOARD_POS.x + 214} cy={BOARD_POS.y + 178} rx={76} ry={34} fill="#b9cec4" opacity="0.05" />

        {/* Judul & baris tabel daftar harga lelang */}
        <text x={BOARD_POS.x + BOARD_POS.w / 2} y={BOARD_POS.y + 44} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize={16} fontWeight={700} letterSpacing={2.2} fill="#d2e0d8" opacity="0.7">
          PAPAN HARGA LELANG
        </text>
        <line x1={BOARD_POS.x + 24} y1={BOARD_POS.y + 56} x2={BOARD_POS.x + BOARD_POS.w - 24} y2={BOARD_POS.y + 56} stroke="#c8d8d0" strokeWidth={1.6} opacity="0.45" />
        <text x={BOARD_POS.x + 28} y={BOARD_POS.y + 82} fontFamily="Arial, Helvetica, sans-serif" fontSize={13} fill="#bed0c6" opacity="0.46">TONGKOL · 12 KRJ</text>
        <text x={BOARD_POS.x + 28} y={BOARD_POS.y + 102} fontFamily="Arial, Helvetica, sans-serif" fontSize={13} fill="#bed0c6" opacity="0.38">CAKALANG · 8 KRJ</text>
        <line x1={BOARD_POS.x + 24} y1={BOARD_POS.y + 114} x2={BOARD_POS.x + BOARD_POS.w - 24} y2={BOARD_POS.y + 114} stroke="#c8d8d0" strokeWidth={1} strokeDasharray="4 4" opacity="0.32" />

        {/* Goresan kapur angka harga muncul sendiri: "Rp 4.750.000" */}
        {numProg > 0.01 && (
          <g>
            <text x={BOARD_POS.x + 26} y={BOARD_POS.y + 150} fontFamily="Georgia, serif" fontSize={24} fontWeight={700} letterSpacing={0.6} fill="#eef4f0" opacity={clamp01(numProg * 1.4).toFixed(3)}>
              {numProg > 0.1 ? `Rp ${boardNumText}` : "Rp"}
            </text>
            <path
              d={`M ${BOARD_POS.x + 24} ${BOARD_POS.y + 160} Q ${BOARD_POS.x + 96} ${BOARD_POS.y + 157} ${BOARD_POS.x + 178} ${BOARD_POS.y + 161}`}
              fill="none" stroke="#e6efe9" strokeWidth={2.2} strokeLinecap="round" strokeDasharray={165} strokeDashoffset={Math.max(0, 165 * (1 - numProg)).toFixed(1)} opacity="0.82"
            />
          </g>
        )}

        {/* Kata "LUNAS" tertulis kapur tepat di samping angka kapur pada Bagian 3 beat 5 */}
        {lunasProg > 0.01 && (
          <g>
            <ellipse cx={BOARD_POS.x + 236} cy={BOARD_POS.y + 144} rx={58} ry={28} fill="#ffe4b5" opacity={(0.18 * lunasProg).toFixed(3)} />
            <text x={BOARD_POS.x + 236} y={BOARD_POS.y + 151} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize={27} fontWeight={900} letterSpacing={2.2} fill="#fff9eb" opacity={clamp01(lunasProg * 1.35).toFixed(3)}>
              {boardLunasText}
            </text>
            <path d={`M ${BOARD_POS.x + 190} ${BOARD_POS.y + 160} L ${BOARD_POS.x + 282} ${BOARD_POS.y + 158}`} fill="none" stroke="#fff4d8" strokeWidth={2.8} strokeLinecap="round" strokeDasharray={100} strokeDashoffset={Math.max(0, 100 * (1 - lunasProg)).toFixed(1)} />
            <path d={`M ${BOARD_POS.x + 196} ${BOARD_POS.y + 167} L ${BOARD_POS.x + 276} ${BOARD_POS.y + 166}`} fill="none" stroke="#ffe9be" strokeWidth={1.8} strokeLinecap="round" strokeDasharray={90} strokeDashoffset={Math.max(0, 90 * (1 - clamp01((lunasProg - 0.25) / 0.75))).toFixed(1)} />
            <rect x={BOARD_POS.x + 186} y={BOARD_POS.y + 123} width={100} height={49} rx={5} fill="none" stroke="#ffe6b2" strokeWidth={1.6} strokeDasharray="6 4" opacity={(0.55 * lunasProg).toFixed(3)} />
            <text x={BOARD_POS.x + BOARD_POS.w / 2} y={BOARD_POS.y + 214} textAnchor="middle" fontFamily="Georgia, serif" fontSize={16} fontStyle="italic" fill="#ffeec9" opacity={(0.76 * lunasProg).toFixed(3)}>
              Upah Pekerja · Lelang Ditutup
            </text>
          </g>
        )}

        {/* Baki kapur bawah papan tulis + penghapus papan + potongan kapur */}
        <rect x={BOARD_POS.x - 6} y={BOARD_POS.y + BOARD_POS.h - 4} width={BOARD_POS.w + 12} height={14} rx={2} fill="#422d20" stroke="#1b120c" strokeWidth={2} />
        <rect x={BOARD_POS.x + 28} y={BOARD_POS.y + BOARD_POS.h - 14} width={44} height={12} rx={2} fill="#2d3438" />
        <rect x={BOARD_POS.x + 30} y={BOARD_POS.y + BOARD_POS.h - 18} width={40} height={6} rx={1} fill="#634530" />
        <rect x={BOARD_POS.x + 92} y={BOARD_POS.y + BOARD_POS.h - 9} width={18} height={4.5} rx={1.5} fill="#dfe7ec" opacity="0.82" />
      </g>

      {/* ==================== TIANG MIMBAR & LONCENG KUNINGAN (HERO) ==================== */}
      <g>
        <ellipse cx={PODIUM_POS.cx} cy={PODIUM_POS.baseY + 26} rx={182} ry={34} fill="#050b11" opacity="0.72" />

        {/* Rangka tiang kayu & besi tempa penopang lonceng kuningan */}
        <rect x={426} y={752} width={22} height={282} fill="url(#woodDarkGrad)" />
        <rect x={632} y={752} width={22} height={282} fill="url(#woodDarkGrad)" />
        <rect x={412} y={744} width={256} height={24} rx={4} fill="#342319" stroke="#1b120d" strokeWidth={3} />
        <path d="M 448 806 Q 448 768 486 768" fill="none" stroke="#2c241e" strokeWidth={7} />
        <path d="M 632 806 Q 632 768 594 768" fill="none" stroke="#2c241e" strokeWidth={7} />
        <rect x={424} y={746} width={26} height={22} fill="#1f252c" opacity="0.9" />
        <rect x={630} y={746} width={26} height={22} fill="#1f252c" opacity="0.9" />
        <circle cx={437} cy={757} r={3} fill="#6b5632" />
        <circle cx={643} cy={757} r={3} fill="#6b5632" />

        {/* Cincin gelombang getar bunyi saat lonceng berdentang */}
        {state.bellRingPulse > 0.04 && (
          <g>
            {[0, 1, 2].map((ringIdx) => {
              const prog = (t * 1.9 + ringIdx * 0.33) % 1;
              const radius = 58 + prog * 176;
              const ringOp = state.bellRingPulse * (1 - prog) * 0.5;
              const ringCol = state.part === 3 ? "#ffe0a8" : state.part === 2 ? "#f8c97e" : "#dbeeff";
              return (
                <circle
                  key={ringIdx}
                  cx={BELL_PIVOT.cx}
                  cy={BELL_PIVOT.cy + 104}
                  r={radius.toFixed(1)}
                  fill="none"
                  stroke={ringCol}
                  strokeWidth={(3.4 - prog * 2.2).toFixed(2)}
                  opacity={ringOp.toFixed(3)}
                />
              );
            })}
          </g>
        )}

        {/* Tali lonceng rami yang berayun / ditarik */}
        <g>
          <path
            d={`M ${leverX.toFixed(1)} ${leverY.toFixed(1)} Q ${ropeMidX.toFixed(1)} ${ropeMidY.toFixed(1)} ${ropeEndX.toFixed(1)} ${ropeEndY.toFixed(1)}`}
            fill="none"
            stroke="#8c7351"
            strokeWidth={7}
            strokeLinecap="round"
          />
          <path
            d={`M ${leverX.toFixed(1)} ${leverY.toFixed(1)} Q ${ropeMidX.toFixed(1)} ${ropeMidY.toFixed(1)} ${ropeEndX.toFixed(1)} ${ropeEndY.toFixed(1)}`}
            fill="none"
            stroke="#bfa27a"
            strokeWidth={2.4}
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          <ellipse cx={ropeEndX.toFixed(1)} cy={ropeEndY.toFixed(1)} rx={8.5} ry={11} fill="#7d6443" />
          <line x1={ropeEndX - 3} y1={ropeEndY + 9} x2={ropeEndX - 6} y2={ropeEndY + 24} stroke="#9a7f5a" strokeWidth={2.4} />
          <line x1={ropeEndX + 2} y1={ropeEndY + 9} x2={ropeEndX + 5} y2={ropeEndY + 26} stroke="#876d4b" strokeWidth={2.4} />
        </g>

        {/* Lonceng kuningan besar berayun pada poros (BELL_PIVOT) */}
        <g transform={`translate(${BELL_PIVOT.cx}, ${BELL_PIVOT.cy}) rotate(${state.bellAngle.toFixed(2)})`}>
          <rect x={-36} y={-8} width={72} height={16} rx={4} fill="#252c34" />
          <line x1={0} y1={0} x2={54} y2={8} stroke="#2f3740" strokeWidth={7} strokeLinecap="round" />
          <circle cx={54} cy={8} r={5} fill="#5e4926" />
          <circle cx={0} cy={0} r={8} fill="#463a28" stroke="#181c22" strokeWidth={2} />

          {/* Mahkota kuningan atas lonceng */}
          <path d="M -18 8 L -14 28 L 14 28 L 18 8 Z" fill="url(#brassBellGrad)" stroke="#3b270b" strokeWidth={2} />

          {/* Bandul (clapper) menggantung di dalam rongga lonceng */}
          <g transform={`rotate(${(state.clapperAngle - state.bellAngle).toFixed(2)})`}>
            <line x1={0} y1={32} x2={0} y2={148} stroke="#2a2218" strokeWidth={6} />
            <circle cx={0} cy={154} r={14} fill="#8a6522" stroke="#362409" strokeWidth={2.5} />
            <circle cx={-4} cy={150} r={4.5} fill="#f4d67c" opacity="0.7" />
          </g>

          {/* Badan utama lonceng kuningan */}
          <path
            d="M -24 26 C -48 34 -56 76 -64 114 C -68 134 -80 144 -86 150 L 86 150 C 80 144 68 134 64 114 C 56 76 48 34 24 26 Z"
            fill="url(#brassBellGrad)"
            stroke="#3f2a0c"
            strokeWidth={3}
          />
          <path d="M -50 74 Q 0 82 50 74" fill="none" stroke="#ffe699" strokeWidth={2.6} opacity="0.58" />
          <path d="M -60 116 Q 0 126 60 116" fill="none" stroke="#593c11" strokeWidth={3} opacity="0.68" />
          <path d="M -62 121 Q 0 131 62 121" fill="none" stroke="#f9dc84" strokeWidth={2} opacity="0.52" />

          {/* Bibir bawah lonceng + rongga gelap */}
          <ellipse cx={0} cy={150} rx={86} ry={14} fill="url(#brassLipGrad)" stroke="#3b2609" strokeWidth={2.5} />
          <ellipse cx={0} cy={152} rx={72} ry={9} fill="#1d1409" opacity="0.88" />

          {/* Kilauan logam spekular vertikal */}
          <path
            d="M -18 34 C -26 68 -32 108 -42 142"
            fill="none"
            stroke="#fff4c4"
            strokeWidth={7}
            strokeLinecap="round"
            opacity={(0.36 + state.bellRingPulse * 0.42 + warm * 0.2).toFixed(3)}
          />
          <path d="M 28 42 C 34 74 40 108 48 138" fill="none" stroke="#d4aa4c" strokeWidth={3.5} strokeLinecap="round" opacity="0.34" />
        </g>

        {/* ==================== MIMBAR LELANG KAYU ==================== */}
        <rect x={PODIUM_POS.cx - 162} y={PODIUM_POS.baseY - 12} width={324} height={32} rx={3} fill="#231812" stroke="#130d09" strokeWidth={3} />
        <rect x={PODIUM_POS.cx - 158} y={PODIUM_POS.baseY - 12} width={316} height={6} fill="#3d2b20" opacity="0.7" />
        <rect
          x={PODIUM_POS.cx - PODIUM_POS.w / 2}
          y={PODIUM_POS.topY}
          width={PODIUM_POS.w}
          height={PODIUM_POS.baseY - PODIUM_POS.topY - 8}
          fill="url(#woodDarkGrad)"
          stroke="#170f0b"
          strokeWidth={4}
        />

        {/* Panel bingkai kayu & siku kuningan mimbar */}
        <rect x={PODIUM_POS.cx - 110} y={PODIUM_POS.topY + 114} width={220} height={90} fill="#261a13" stroke="#463123" strokeWidth={3} />
        <rect x={PODIUM_POS.cx - 98} y={PODIUM_POS.topY + 124} width={196} height={70} fill="none" stroke="#18100b" strokeWidth={2} />
        <path
          d={`M ${PODIUM_POS.cx - 130} ${PODIUM_POS.topY + 24} L ${PODIUM_POS.cx - 130} ${PODIUM_POS.topY + 6} L ${PODIUM_POS.cx - 110} ${PODIUM_POS.topY + 6}`}
          fill="none"
          stroke="#8a6c32"
          strokeWidth={4}
        />
        <path
          d={`M ${PODIUM_POS.cx + 130} ${PODIUM_POS.topY + 24} L ${PODIUM_POS.cx + 130} ${PODIUM_POS.topY + 6} L ${PODIUM_POS.cx + 110} ${PODIUM_POS.topY + 6}`}
          fill="none"
          stroke="#8a6c32"
          strokeWidth={4}
        />

        {/* Meja miring atas mimbar lelang */}
        <polygon
          points={`${PODIUM_POS.cx - 150},${PODIUM_POS.topY + 6} ${PODIUM_POS.cx + 150},${PODIUM_POS.topY + 6} ${PODIUM_POS.cx + 134},${PODIUM_POS.topY - 26} ${PODIUM_POS.cx - 134},${PODIUM_POS.topY - 26}`}
          fill="url(#woodTopGrad)"
          stroke="#18100b"
          strokeWidth={3}
        />
        <rect x={PODIUM_POS.cx - 150} y={PODIUM_POS.topY + 4} width={300} height={12} fill="#2a1d15" />

        {/* ==================== LACI MIMBAR & BUKU ARSIP TUA (PART 2-3) ==================== */}
        <rect x={PODIUM_POS.cx - 102} y={PODIUM_POS.topY + 34} width={204} height={62} fill="#120c09" stroke="#211610" strokeWidth={3} />

        <g transform={`translate(0, ${drawerShift.toFixed(1)})`}>
          {state.drawerOpen > 0.02 && (
            <g>
              <polygon
                points={`${PODIUM_POS.cx - 98},${PODIUM_POS.topY + 36 - drawerShift} ${PODIUM_POS.cx + 98},${PODIUM_POS.topY + 36 - drawerShift} ${PODIUM_POS.cx + 108},${PODIUM_POS.topY + 36} ${PODIUM_POS.cx - 108},${PODIUM_POS.topY + 36}`}
                fill="#211610"
                stroke="#140d09"
                strokeWidth={2}
              />
              {/* Buku Arsip Tua terbuka di dalam/atas laci mimbar */}
              <g
                transform={`translate(${PODIUM_POS.cx}, ${(PODIUM_POS.topY + 12 - drawerShift * 0.2).toFixed(1)}) scale(${(0.76 + state.drawerOpen * 0.34).toFixed(3)})`}
                opacity={clamp01(state.drawerOpen * 1.4).toFixed(3)}
              >
                <rect x={-96} y={-44} width={192} height={92} rx={4} fill="#362118" stroke="#180e0a" strokeWidth={3} />
                <path d="M -88 -38 Q -44 -42 -2 -34 L -2 40 Q -44 34 -88 38 Z" fill="url(#paperAgedGrad)" />
                <path d="M 2 -34 Q 44 -42 88 -38 L 88 38 Q 44 34 2 40 Z" fill="url(#paperAgedGrad)" />
                <line x1={0} y1={-36} x2={0} y2={42} stroke="#6d583c" strokeWidth={2.5} />
                {/* Pita pembatas buku tua */}
                <path d="M 0 38 L -4 52 L 2 49 L 6 53 L 2 38 Z" fill="#6b2824" opacity="0.85" />

                {/* Halaman kiri: nama Pak Darmo & catatan mandor */}
                <text x={-46} y={-22} textAnchor="middle" fontFamily="Georgia, serif" fontSize={9} fontWeight={700} fill="#3b2b1d">
                  ARSIP LELANG
                </text>
                <line x1={-80} y1={-16} x2={-10} y2={-16} stroke="#7e6a4c" strokeWidth={1} />
                <text x={-78} y={-4} fontFamily="Georgia, serif" fontSize={8.8} fontWeight={700} fill="#2f2014">
                  Pak Darmo
                </text>
                <text x={-78} y={8} fontFamily="Georgia, serif" fontSize={7.2} fill="#4d3b28">
                  Juru Lelang · 2021
                </text>
                <line x1={-78} y1={16} x2={-14} y2={16} stroke="#8c7758" strokeWidth={1} />
                <text x={-78} y={27} fontFamily="Georgia, serif" fontSize={6.8} fontStyle="italic" fill="#5c3627">
                  Wafat sblm tutup
                </text>

                {/* Halaman kanan: angka sama dengan papan harga + baris bawah upah pekerja */}
                <text x={46} y={-22} textAnchor="middle" fontFamily="Georgia, serif" fontSize={8.5} fontWeight={700} fill="#3b2b1d">
                  CATATAN AKHIR
                </text>
                <line x1={10} y1={-16} x2={80} y2={-16} stroke="#7e6a4c" strokeWidth={1} />
                <text x={45} y={-2} textAnchor="middle" fontFamily="Georgia, serif" fontSize={10.5} fontWeight={700} fill="#25180e">
                  Rp 4.750.000
                </text>
                <line x1={14} y1={6} x2={78} y2={6} stroke="#7d684a" strokeWidth={1} />
                <text x={45} y={18} textAnchor="middle" fontFamily="Georgia, serif" fontSize={7.6} fontWeight={700} fill="#3a2314">
                  UPAH TERAKHIR
                </text>
                <text x={45} y={29} textAnchor="middle" fontFamily="Georgia, serif" fontSize={7.2} fill="#4a311e">
                  PARA PEKERJA
                </text>
                {(state.warmMemory > 0.05 || state.part === 3) && (
                  <ellipse
                    cx={0}
                    cy={2}
                    rx={90}
                    ry={42}
                    fill="#ffda9e"
                    opacity={(0.12 * state.warmMemory + (state.part === 3 ? 0.08 : 0)).toFixed(3)}
                  />
                )}
              </g>
            </g>
          )}

          {/* Muka depan panel laci + gagang kuningan */}
          <rect x={PODIUM_POS.cx - 102} y={PODIUM_POS.topY + 36} width={204} height={58} rx={2} fill="#342319" stroke="#1a110c" strokeWidth={3} />
          <rect x={PODIUM_POS.cx - 92} y={PODIUM_POS.topY + 44} width={184} height={42} fill="none" stroke="#4a3425" strokeWidth={1.6} />
          <path
            d={`M ${PODIUM_POS.cx - 22} ${PODIUM_POS.topY + 64} Q ${PODIUM_POS.cx} ${PODIUM_POS.topY + 76} ${PODIUM_POS.cx + 22} ${PODIUM_POS.topY + 64}`}
            fill="none"
            stroke="#b8903e"
            strokeWidth={5}
            strokeLinecap="round"
          />
          <circle cx={PODIUM_POS.cx - 22} cy={PODIUM_POS.topY + 64} r={4.5} fill="#d9b259" />
          <circle cx={PODIUM_POS.cx + 22} cy={PODIUM_POS.topY + 64} r={4.5} fill="#d9b259" />
        </g>
      </g>

      {/* ==================== KERANJANG ANYAMAN KOSONG BERJAJAR ==================== */}
      {WOVEN_BASKETS.map(([bx, by, sc, sdx, sdy, srot, delay], i) => {
        const localShift = clamp01((state.basketShift - delay * 0.25) / 0.72);
        const eased = easeInOut(localShift);
        const jitterX =
          state.basketScrape > 0.02 ? Math.sin(t * 38 + i * 2.1) * 3.4 * state.basketScrape : 0;
        const curX = bx + sdx * eased + jitterX;
        const curY = by + sdy * eased;
        const curRot = srot * eased;

        return (
          <g key={i}>
            {eased > 0.04 && (
              <line
                x1={bx}
                y1={by + 28 * sc}
                x2={curX}
                y2={curY + 28 * sc}
                stroke="#6b8ca8"
                strokeWidth={(16 * sc).toFixed(1)}
                strokeLinecap="round"
                opacity={(0.22 * (1 - dawn * 0.7)).toFixed(3)}
              />
            )}
            <g transform={`translate(${curX.toFixed(1)}, ${curY.toFixed(1)}) rotate(${curRot.toFixed(2)}) scale(${sc})`}>
              <ellipse cx={0} cy={38} rx={68} ry={17} fill="#050b12" opacity="0.66" />
              <path d="M -64 -26 L -48 34 Q 0 46 48 34 L 64 -26 Z" fill="url(#basketBodyGrad)" stroke="#261b10" strokeWidth={3} />
              <g stroke="#2d2013" strokeWidth={2.2} opacity="0.72">
                <line x1={-46} y1={-22} x2={-34} y2={34} />
                <line x1={-24} y1={-20} x2={-18} y2={38} />
                <line x1={0} y1={-19} x2={0} y2={40} />
                <line x1={24} y1={-20} x2={18} y2={38} />
                <line x1={46} y1={-22} x2={34} y2={34} />
                <path d="M -59 -6 Q 0 6 59 -6" fill="none" />
                <path d="M -55 12 Q 0 23 55 12" fill="none" />
                <path d="M -51 27 Q 0 37 51 27" fill="none" />
              </g>
              <g stroke="#967752" strokeWidth={1.5} opacity="0.36">
                <path d="M -57 -12 Q 0 0 57 -12" fill="none" />
                <path d="M -53 6 Q 0 17 53 6" fill="none" />
              </g>
              <ellipse cx={0} cy={-26} rx={64} ry={17} fill="#1f160d" stroke="#7d6140" strokeWidth={5} />
              <ellipse cx={0} cy={-26} rx={56} ry={12} fill="#140e08" />
              <path d="M -66 -26 C -78 -36 -74 -50 -56 -40" fill="none" stroke="#6b5134" strokeWidth={5.5} strokeLinecap="round" />
              <path d="M 66 -26 C 78 -36 74 -50 56 -40" fill="none" stroke="#6b5134" strokeWidth={5.5} strokeLinecap="round" />
            </g>
          </g>
        );
      })}

      {/* ==================== KAPUR PUTIH MELAYANG & JATUH ==================== */}
      {state.chalkFloatOpacity > 0.01 && (
        <g opacity={state.chalkFloatOpacity.toFixed(3)}>
          {state.chalkDustOpacity > 0.02 && (
            <g opacity={state.chalkDustOpacity.toFixed(3)}>
              <circle cx={state.chalkX - 10} cy={state.chalkY + 6} r={14} fill="#eef5f8" opacity="0.28" />
              <circle cx={state.chalkX + 8} cy={state.chalkY + 12} r={9} fill="#ffffff" opacity="0.35" />
              <circle cx={state.chalkX - 4} cy={state.chalkY - 6} r={6} fill="#ffffff" opacity="0.3" />
            </g>
          )}
          {state.chalkY > 1300 && (
            <ellipse
              cx={state.chalkX}
              cy={1374}
              rx={24}
              ry={6}
              fill="#040910"
              opacity={clamp01((state.chalkY - 1300) / 70).toFixed(3)}
            />
          )}
          <g transform={`translate(${state.chalkX.toFixed(1)}, ${state.chalkY.toFixed(1)}) rotate(${state.chalkRot.toFixed(1)})`}>
            <rect x={-18} y={-4.5} width={36} height={9} rx={2.5} fill="url(#chalkStickGrad)" stroke="#9eb0bc" strokeWidth={1.2} />
            <ellipse cx={-17} cy={0} rx={2.5} ry={4.2} fill="#ffffff" />
          </g>
        </g>
      )}
      {/* Debu kapur halus saat kata LUNAS ditulis di Bagian 3 */}
      {state.part === 3 && state.chalkDustOpacity > 0.02 && (
        <g opacity={state.chalkDustOpacity.toFixed(3)}>
          <circle cx={BOARD_POS.x + 196 + lunasProg * 78} cy={BOARD_POS.y + 148 + Math.sin(t * 18) * 6} r={10} fill="#fff7e2" opacity="0.32" />
          <circle cx={BOARD_POS.x + 190 + lunasProg * 78} cy={BOARD_POS.y + 156} r={5} fill="#ffffff" opacity="0.4" />
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 4: Sorot lampu pucat berkedip/padam separuh/menyala penuh, kabut dingin
// partikel melayang, tetesan air dari atap, pantulan cahaya di lantai basah
// ============================================================================
const Layer4Atmosphere: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const warm = clamp01(state.warmMemory * 0.65 + state.lampFullWarm * 0.88 + dawn * 0.85);

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="beamPaleGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={warm > 0.35 ? "#ffdfaa" : "#d8e6cc"} stopOpacity="0.32" />
          <stop offset="58%" stopColor={warm > 0.35 ? "#f5c278" : "#9fbcd2"} stopOpacity="0.11" />
          <stop offset="100%" stopColor="#1b2b3a" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="floorReflectGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={warm > 0.35 ? "#ffdca4" : "#cfe0d0"} stopOpacity="0.28" />
          <stop offset="65%" stopColor="#6a89a4" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#0b131d" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="dawnShaftGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd79e" stopOpacity={(0.26 * dawn).toFixed(3)} />
          <stop offset="60%" stopColor="#f5b476" stopOpacity={(0.1 * dawn).toFixed(3)} />
          <stop offset="100%" stopColor="#f5b476" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Sorot lampu pucat volumetrik dari 6 lampu langit-langit + pantulan lantai basah */}
      {FLOODLIGHTS.map(([lx, , fy, staysOn, phase], i) => {
        const halfCut = staysOn ? 0 : state.lampsHalfOut;
        const flickDip = state.lampFlicker * (0.58 + 0.42 * Math.sin(t * 29 + phase));
        const power = clamp01((1 - halfCut) * (1 - flickDip));
        if (power <= 0.03) return null;

        const pulse = 0.88 + 0.12 * Math.sin(t * 2.1 + phase) * (0.6 + 0.4 * state.beatGlowPulse);
        const op = power * pulse * (0.76 + warm * 0.28);
        const shimmer = Math.sin(t * 1.8 + phase) * 8;

        return (
          <g key={i} opacity={op.toFixed(3)}>
            <polygon points={`${lx - 26},${fy + 6} ${lx + 26},${fy + 6} ${lx + 172},1488 ${lx - 172},1488`} fill="url(#beamPaleGrad)" />
            <ellipse cx={(lx + shimmer * 0.4).toFixed(1)} cy={1318} rx={54} ry={12} fill={mixRgba([206, 224, 212], [255, 218, 158], warm, 0.22)} />
            <polygon points={`${lx - 34},1180 ${lx + 34},1180 ${lx + 58 + shimmer},1680 ${lx - 58 + shimmer},1680`} fill="url(#floorReflectGrad)" opacity="0.72" />
          </g>
        );
      })}

      {/* Berkas sinar fajar samar miring menembus kolom terbuka di akhir Bagian 3 */}
      {dawn > 0.02 && (
        <g>
          <polygon points="940,560 1140,620 680,1480 420,1420" fill="url(#dawnShaftGrad)" />
          <polygon points="780,620 930,680 460,1520 260,1460" fill="url(#dawnShaftGrad)" opacity="0.7" />
        </g>
      )}

      {/* Kepulan kabut dingin rendah melayang melintasi aula */}
      <g>
        {HALL_MIST_PLUMES.map(([cx, baseY, rx, ry, driftX, riseSpeed, phase, baseOp], i) => {
          const cycle = (t * 0.08 * (riseSpeed / 14) + phase) % 1;
          const x = cx + Math.sin(t * 0.36 + phase) * driftX;
          const y = baseY - cycle * 48;
          const op = baseOp * state.mistDensity * Math.sin(cycle * Math.PI);
          const col = mixRgba([162, 202, 228], [244, 216, 184], warm * 0.72, op);
          return <ellipse key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} rx={rx} ry={ry} fill={col} />;
        })}
      </g>

      {/* Partikel kabut & debu garam laut melayang lembut di sorot lampu */}
      <g>
        {MIST_PARTICLES.map(([px, py, r, dx, dy, phase, baseOp], i) => {
          const x = px + Math.sin(t * 0.56 + phase) * dx;
          const y = py + Math.cos(t * 0.44 + phase * 1.15) * dy;
          const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + phase);
          const op = baseOp * twinkle * (0.45 + 0.55 * state.mistDensity + warm * 0.2);
          const col = mixRgba([206, 232, 246], [255, 232, 188], warm * 0.82, op);
          return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r} fill={col} />;
        })}
      </g>

      {/* Tetesan air jatuh dari atap aula + percikan riak di lantai beton basah */}
      <g>
        {ROOF_DRIPS.map(([dx, startY, endY, cycleSec, offset], i) => {
          const prog = ((t + offset) % cycleSec) / cycleSec;
          const fallWindow = 0.46;
          if (prog < fallWindow) {
            const fp = prog / fallWindow;
            const curY = startY + (endY - startY) * fp * fp;
            const dropOp = 0.45 + 0.35 * fp;
            return (
              <line
                key={i}
                x1={dx}
                y1={(curY - 16).toFixed(1)}
                x2={dx}
                y2={curY.toFixed(1)}
                stroke={mixRgba([186, 220, 242], [255, 226, 182], warm * 0.65, dropOp)}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            );
          }
          const sp = clamp01((prog - fallWindow) / 0.24);
          if (sp >= 1) return null;
          return (
            <ellipse
              key={i}
              cx={dx}
              cy={endY}
              rx={(6 + sp * 24).toFixed(1)}
              ry={(2 + sp * 7).toFixed(1)}
              fill="none"
              stroke={mixRgba([184, 218, 240], [255, 224, 180], warm * 0.65, 0.42 * (1 - sp))}
              strokeWidth={1.6}
            />
          );
        })}
      </g>
    </svg>
  );
};

// ============================================================================
// LAPIS 5 (FOREGROUND BURAM): Tepi keranjang anyaman sangat dekat + tetes air
// di lensa kamera buram + bokeh kabut pantai
// ============================================================================
const Layer5Foreground: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const warm = clamp01(state.warmMemory * 0.5 + state.lampFullWarm * 0.7 + dawn * 0.8);

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="foreBasketGradL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2c2014" />
          <stop offset="55%" stopColor="#1c140c" />
          <stop offset="100%" stopColor="#0c0805" />
        </linearGradient>

        <linearGradient id="foreBasketGradR" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2c2014" />
          <stop offset="55%" stopColor="#1b130b" />
          <stop offset="100%" stopColor="#0b0704" />
        </linearGradient>

        <radialGradient id="lensDropGrad" cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#eef8ff" stopOpacity="0.65" />
          <stop offset="52%" stopColor="#9bc4df" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#162838" stopOpacity="0.14" />
        </radialGradient>
      </defs>

      {/* Tepi keranjang anyaman sangat dekat di sudut kiri bawah */}
      <g opacity="0.9">
        <path d="M -140 1510 Q 74 1468 214 1598 L 166 2020 L -160 2020 Z" fill="url(#foreBasketGradL)" />
        <path d="M -130 1516 Q 72 1474 206 1598" fill="none" stroke="#59432b" strokeWidth={18} strokeLinecap="round" />
        <g stroke="#3c2c1b" strokeWidth={8} opacity="0.62">
          <line x1={-40} y1={1520} x2={-10} y2={1980} />
          <line x1={38} y1={1526} x2={72} y2={1980} />
          <line x1={116} y1={1554} x2={142} y2={1980} />
          <path d="M -120 1626 Q 48 1608 196 1678" fill="none" />
          <path d="M -120 1726 Q 44 1712 184 1776" fill="none" />
        </g>
      </g>

      {/* Tepi keranjang anyaman sangat dekat di sudut kanan bawah */}
      <g opacity="0.9">
        <path d="M 1220 1528 Q 1006 1484 868 1612 L 914 2020 L 1240 2020 Z" fill="url(#foreBasketGradR)" />
        <path d="M 1210 1534 Q 1008 1492 876 1612" fill="none" stroke="#59432b" strokeWidth={18} strokeLinecap="round" />
        <g stroke="#3c2c1b" strokeWidth={8} opacity="0.62">
          <line x1={1116} y1={1536} x2={1088} y2={1980} />
          <line x1={1038} y1={1542} x2={1008} y2={1980} />
          <line x1={962} y1={1568} x2={938} y2={1980} />
          <path d="M 1200 1644 Q 1032 1624 886 1692" fill="none" />
          <path d="M 1200 1742 Q 1036 1726 898 1790" fill="none" />
        </g>
      </g>

      {/* Tetesan air buram menempel di tepi lensa kamera */}
      <g>
        {LENS_WATER_DROPS.map(([x, y, rx, ry, rot, baseOp], i) => {
          const slide = Math.sin(t * 0.22 + i) * 3.5;
          const op = baseOp * (0.72 + 0.35 * state.mistDensity) * (1 - dawn * 0.35);
          return (
            <g key={i} transform={`translate(${x}, ${(y + slide).toFixed(1)}) rotate(${rot})`} opacity={op.toFixed(3)}>
              <ellipse cx={0} cy={0} rx={rx} ry={ry} fill="url(#lensDropGrad)" />
              <ellipse cx={-rx * 0.28} cy={-ry * 0.3} rx={rx * 0.32} ry={ry * 0.24} fill={warm > 0.35 ? "#fff0d0" : "#e8f6ff"} opacity="0.72" />
            </g>
          );
        })}
      </g>

      {/* Partikel bokeh kabut pantai sangat dekat lensa kamera */}
      {FORE_MIST_BOKEH.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const bx = x + Math.sin(t * 0.5 + phase) * dx;
        const by = y + Math.cos(t * 0.42 + phase * 1.2) * dy;
        const op = baseOp * (0.62 + 0.55 * state.mistDensity);
        return (
          <circle
            key={i}
            cx={bx.toFixed(1)}
            cy={by.toFixed(1)}
            r={r}
            fill={mixRgba([198, 228, 246], [255, 224, 184], warm * 0.72, op)}
          />
        );
      })}
    </svg>
  );
};

// ============================================================================
// CAPTION KATA-PER-KATA (mengikuti persis pola acuan)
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
// KOMPONEN UTAMA: Cerita #22 LONCENG PELELANGAN IKAN BERDENTANG SENDIRI
// ============================================================================
export const Scene: React.FC<{ part: number }> = ({ part }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const narTime = t - TITLE_FRAMES / FPS;

  const words = part === 1 ? WORDS1 : part === 2 ? WORDS2 : WORDS3;
  const lastWordEnd = words[words.length - 1].end;
  const state = computeSceneState(part, t, narTime);

  const titleOpacity = interpolate(frame, [0, 14, 74, 89], [0, 1, 1, 0], clamp);
  const dimOpacity = interpolate(frame, [0, 89], [0.34, 0], clamp);
  const endOpacity = interpolate(narTime, [lastWordEnd - 0.3, lastWordEnd + 0.5], [0, 1], clamp);

  const endTitle = part === 3 ? "TAMAT" : "BERSAMBUNG...";
  const endSubtitle =
    part === 1
      ? "Bagian 2 malam ini · ikuti Cerita Fiksi Malam"
      : part === 2
        ? "Bagian 3 besok siang · ikuti Cerita Fiksi Malam"
        : "Ikuti Cerita Fiksi Malam untuk cerita baru";

  const chillPulse =
    state.coldChill *
    (0.07 + 0.05 * Math.sin(t * 2.1)) *
    (1 - state.warmMemory * 0.65) *
    (1 - state.dawnProgress * 0.88);

  const warmGlowStrength =
    0.13 * state.warmMemory + 0.14 * state.lampFullWarm + 0.16 * state.dawnProgress;

  return (
    <AbsoluteFill style={{ backgroundColor: "#04080f", overflow: "hidden" }}>
      {/* LAPIS 1: Langit malam berawan bulan pucat, laut gelap jauh, siluet perahu & tiang dermaga, kabut pantai */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.SKY)}>
        <Layer1SkySea t={t} state={state} />
      </div>

      {/* LAPIS 2: Bangunan aula pelelangan besar beratap seng miring, dinding terbuka berkolom beton, papan nama samar, lampu sorot */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.HALL)}>
        <Layer2HallStructure t={t} state={state} />
      </div>

      {/* LAPIS 3 (TAJAM): Interior aula — mimbar kayu, lonceng kuningan + tali, papan harga + kapur/LUNAS, buku arsip, keranjang, jejak basah */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.INTERIOR)}>
        <Layer3AuctionInterior t={t} state={state} />
      </div>

      {/* LAPIS 4: Sorot lampu pucat berkedip/padam separuh/menyala penuh, kabut dingin partikel melayang, tetesan atap, pantulan lantai */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.ATMOSPHERE)}>
        <Layer4Atmosphere t={t} state={state} />
      </div>

      {/* LAPIS 5 (foreground buram): Tepi keranjang anyaman sangat dekat + tetes air di lensa kamera buram */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.FOREGROUND)}>
        <Layer5Foreground t={t} state={state} />
      </div>

      {/* Nuansa hangat, dingin & kilat kuningan lonceng */}
      {warmGlowStrength > 0.01 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 84% 72% at 50% 46%, rgba(255,208,136,${Math.min(0.28, warmGlowStrength).toFixed(3)}) 0%, rgba(255,172,96,0) 78%)` }} />
      )}
      {chillPulse > 0.008 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 80% 68% at 50% 46%, rgba(154,212,248,0) 34%, rgba(110,178,224,${chillPulse.toFixed(3)}) 84%, rgba(164,216,248,${(chillPulse * 1.32).toFixed(3)}) 100%)` }} />
      )}
      {state.bellRingPulse > 0.04 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(circle at 50% 46%, rgba(255,222,146,${(state.bellRingPulse * 0.16).toFixed(3)}) 0%, rgba(255,204,112,0) 56%)` }} />
      )}

      {/* Vignette sinematik mengarah ke lonceng (50% 46%) + gradasi atas/bawah untuk caption */}
      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse 74% 64% at 50% 46%, rgba(0,0,0,0) 36%, rgba(3,6,11,0.52) 78%, rgba(2,4,8,0.86) 100%)" }} />
      <AbsoluteFill style={{ pointerEvents: "none", background: "linear-gradient(to bottom, rgba(2,5,9,0.44) 0%, rgba(2,5,9,0) 14%, rgba(2,5,9,0) 76%, rgba(2,5,9,0.8) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: "#020408", opacity: Math.max(dimOpacity, state.dreadDim), pointerEvents: "none" }} />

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
          opacity: 0.72,
          textShadow: "2px 2px 0 #000",
        }}
      >
        Cerita Fiksi Malam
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
        cerita fiksi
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
          padding: "0 44px",
        }}
      >
        <div
          style={{
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 56,
            fontWeight: 900,
            lineHeight: 1.14,
            letterSpacing: 1.2,
            color: "#ffffff",
            textShadow:
              "4px 4px 0 #000, -2px 2px 0 #000, 2px -2px 0 #000, 0 10px 24px rgba(0,0,0,0.75)",
          }}
        >
          LONCENG PELELANGAN IKAN
          <br />
          BERDENTANG SENDIRI
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 40,
            fontWeight: 600,
            color: "#d7e1ea",
            textShadow: "2px 2px 0 #000",
          }}
        >
          {`Bagian ${part} dari 3 · cerita fiksi`}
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
            color: "#dce6f0",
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
