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
  SKY: { parallax: 0.14, scaleStart: 1.02, scaleEnd: 1.14, blur: 1.5 },
  HALL: { parallax: 0.36, scaleStart: 1.03, scaleEnd: 1.25, blur: 0.85 },
  WELL: { parallax: 0.64, scaleStart: 1.04, scaleEnd: 1.52, blur: 0 },
  ATMOSPHERE: { parallax: 1.0, scaleStart: 1.05, scaleEnd: 1.66, blur: 0.35 },
  FOREGROUND: { parallax: 1.48, scaleStart: 1.06, scaleEnd: 1.82, blur: 3.6 },
} as const;

// Titik fokus kamera mengarah ke sumur & katrol di tengah halaman belakang (50% 46%)
const CAMERA_ORIGIN = "50% 46%";

// Koordinat kunci adegan konsisten antar-bagian (kanvas vertikal 1080x1920)
const WELL_POS = { cx: 548, rimY: 1032, outerRx: 146, innerRx: 112, rimRy: 38 } as const;
const PULLEY_POS = { cx: 548, cy: 618, r: 44 } as const;
const DOOR_POS = { x: 132, y: 724, w: 162, h: 424 } as const;
const HANDLE_POS = { x: 266, y: 954 } as const;
const LAMP_POS = { cx: 312, topY: 598, bulbY: 682 } as const;
const CABINET_POS = { x: 756, y: 778, w: 196, h: 318 } as const;
const BOOK_POS = { cx: 854, cy: 948 } as const;
const TERRACE_BUCKET_POS = { x: 292, y: 1174 } as const;
const PLANTS_POS = { cx: 818, baseY: 1312 } as const;
const MOON_POS = { cx: 834, cy: 224, r: 54 } as const;

// Bintang malam samar di langit desa: [x, y, r, baseOp, phase]
const NIGHT_STARS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [-120, 96, 1.5, 0.38, 0.4],
  [44, 128, 1.4, 0.42, 1.1],
  [146, 84, 1.6, 0.44, 2.3],
  [254, 152, 1.3, 0.34, 0.7],
  [362, 102, 1.5, 0.38, 3.1],
  [478, 138, 1.2, 0.32, 1.9],
  [586, 88, 1.7, 0.45, 2.8],
  [694, 146, 1.4, 0.36, 4.2],
  [792, 92, 1.3, 0.34, 0.9],
  [938, 114, 1.6, 0.42, 3.6],
  [1042, 168, 1.4, 0.36, 1.5],
  [1156, 118, 1.5, 0.34, 2.6],
  [98, 224, 1.2, 0.28, 3.9],
  [284, 238, 1.3, 0.3, 1.4],
  [426, 206, 1.4, 0.32, 4.7],
  [544, 248, 1.2, 0.28, 0.5],
  [672, 228, 1.3, 0.3, 2.1],
  [974, 246, 1.4, 0.3, 3.3],
  [184, 314, 1.2, 0.24, 2.7],
  [498, 326, 1.3, 0.26, 1.2],
  [724, 308, 1.2, 0.24, 4.4],
  [1096, 286, 1.3, 0.28, 0.8],
];

// Awan malam melayang perlahan di langit desa: [cx, cy, rx, ry, driftSpeed, phase, opacity]
const NIGHT_CLOUDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [82, 198, 310, 58, 3.4, 0.3, 0.46],
  [468, 168, 360, 68, 2.9, 1.5, 0.5],
  [884, 228, 330, 62, 3.9, 2.7, 0.44],
  [244, 336, 384, 66, 4.6, 1.1, 0.4],
  [728, 358, 398, 72, 3.8, 3.4, 0.44],
  [106, 462, 342, 58, 5.1, 2.1, 0.34],
  [596, 456, 424, 74, 4.3, 4.1, 0.36],
  [982, 488, 348, 62, 4.8, 1.4, 0.32],
  [412, 578, 466, 68, 5.4, 2.6, 0.26],
];

// Siluet pohon besar & rumpun rimbun jauh di tepi halaman balai desa: [x, baseY, h, spread, shade]
const DISTANT_TREES: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [-140, 868, 210, 118, "#071019"],
  [-24, 864, 248, 134, "#091521"],
  [102, 870, 196, 108, "#07111b"],
  [238, 868, 226, 124, "#081420"],
  [372, 872, 178, 96, "#060f18"],
  [512, 874, 168, 92, "#07111c"],
  [648, 870, 214, 116, "#08141f"],
  [788, 866, 262, 144, "#091622"],
  [934, 868, 232, 128, "#07111b"],
  [1078, 864, 246, 136, "#081420"],
  [1212, 868, 218, 120, "#071019"],
];

// Kabut tipis halaman belakang (Lapis 1): [cx, cy, rx, ry, drift, phase, opacity]
const YARD_DISTANT_MIST: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [120, 862, 320, 44, 16, 0.4, 0.26],
  [540, 878, 390, 48, -14, 1.8, 0.28],
  [948, 868, 340, 46, 18, 3.0, 0.26],
  [280, 948, 410, 54, 22, 0.9, 0.22],
  [790, 964, 420, 56, -20, 3.5, 0.24],
];

// Papan dinding kayu & kapur kusam balai desa tua (Lapis 2): [x, y, w, h, shade]
const HALL_WALL_PLANKS: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [-260, 540, 668, 32, "#1c242a"],
  [-260, 574, 668, 34, "#192026"],
  [-260, 610, 668, 32, "#1f272d"],
  [-260, 644, 668, 34, "#182025"],
  [-260, 680, 668, 34, "#1d252b"],
  [-260, 716, 668, 36, "#1a2228"],
  [-260, 754, 668, 34, "#1e272d"],
  [-260, 790, 668, 36, "#171e24"],
  [-260, 828, 668, 36, "#1c242b"],
  [-260, 866, 668, 38, "#192127"],
  [-260, 906, 668, 38, "#1e262c"],
  [-260, 946, 668, 38, "#171f25"],
  [-260, 986, 668, 40, "#1b2329"],
  [-260, 1028, 668, 40, "#182026"],
  [-260, 1070, 668, 42, "#151c21"],
];

// Gelombang atap seng balai desa (Lapis 2): posisi x
const HALL_ROOF_RIBS: ReadonlyArray<number> = [
  -210, -168, -126, -84, -42, 0, 42, 84, 126, 168, 210, 252, 294, 336, 378, 412,
];

// Gelombang atap seng miring di atas sumur (Lapis 3): posisi x
const WELL_CANOPY_RIBS: ReadonlyArray<number> = [
  366, 398, 430, 462, 494, 526, 558, 590, 622, 654, 686, 718, 750,
];

// Susunan batu melingkar dinding sumur (Lapis 3): [x, y, w, h, shade, mossAmt]
const WELL_STONES: ReadonlyArray<readonly [number, number, number, number, string, number]> = [
  [412, 1044, 52, 34, "#2d393a", 0.7],
  [466, 1048, 56, 34, "#354342", 0.55],
  [524, 1050, 56, 34, "#2b3738", 0.8],
  [582, 1048, 54, 34, "#344140", 0.5],
  [638, 1044, 48, 34, "#293435", 0.65],
  [408, 1080, 40, 36, "#263132", 0.8],
  [450, 1084, 58, 36, "#323f3e", 0.45],
  [510, 1086, 56, 36, "#2a3536", 0.65],
  [568, 1086, 58, 36, "#364442", 0.4],
  [628, 1082, 58, 36, "#273234", 0.7],
  [408, 1118, 54, 38, "#2c3839", 0.6],
  [464, 1122, 58, 38, "#242f30", 0.85],
  [524, 1124, 54, 38, "#313e3d", 0.5],
  [580, 1122, 56, 38, "#273334", 0.75],
  [638, 1118, 48, 38, "#2d3a3a", 0.6],
  [410, 1158, 42, 40, "#232e2f", 0.9],
  [454, 1162, 58, 40, "#2d3a39", 0.55],
  [514, 1164, 60, 40, "#253132", 0.75],
  [576, 1162, 56, 40, "#2f3c3b", 0.5],
  [634, 1158, 52, 40, "#232e30", 0.85],
  [412, 1200, 56, 40, "#1f2a2b", 0.95],
  [470, 1204, 58, 40, "#263332", 0.8],
  [530, 1206, 56, 40, "#202b2c", 0.9],
  [588, 1204, 54, 40, "#273433", 0.75],
  [644, 1200, 44, 40, "#1e292a", 0.92],
];

// Bercak lumut hijau gelap di bibir & dinding sumur: [cx, cy, rx, ry, rotDeg, shade]
const WELL_MOSS_PATCHES: ReadonlyArray<
  readonly [number, number, number, number, number, string]
> = [
  [428, 1028, 28, 11, -10, "#264e36"],
  [486, 1054, 34, 12, 4, "#2f5f41"],
  [558, 1060, 40, 13, -3, "#244a33"],
  [646, 1034, 32, 11, 14, "#2c583d"],
  [434, 1114, 26, 18, -8, "#21442f"],
  [522, 1148, 38, 16, 5, "#2b553b"],
  [622, 1134, 30, 18, -6, "#224630"],
  [456, 1206, 44, 18, 3, "#1c3d29"],
  [568, 1220, 48, 18, -2, "#244b33"],
  [654, 1196, 32, 16, 10, "#1d3e2a"],
  [416, 982, 14, 24, 4, "#244932"],
  [682, 992, 14, 22, -5, "#224630"],
];

// Batu pijakan di halaman tanah antara teras dan sumur: [cx, cy, rx, ry, rot]
const YARD_STEPPING_STONES: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [354, 1264, 42, 16, -6],
  [424, 1296, 46, 17, 4],
  [496, 1324, 44, 16, -3],
  [554, 1364, 52, 18, 2],
  [544, 1438, 56, 19, -4],
  [668, 1294, 44, 16, 8],
  [734, 1314, 42, 15, -5],
];

// Daun tanaman halaman (Lapis 3 kanan bawah): [dx, dy, len, width, angleDeg, shade]
const YARD_PLANT_LEAVES: ReadonlyArray<
  readonly [number, number, number, number, number, string]
> = [
  [-74, -18, 86, 26, -138, "#1b3a29"],
  [-52, -34, 98, 28, -118, "#244d35"],
  [-26, -46, 106, 30, -96, "#2c5c3f"],
  [2, -50, 104, 29, -76, "#224a33"],
  [30, -42, 96, 28, -56, "#2a583d"],
  [58, -26, 88, 26, -36, "#1f432e"],
  [-86, 4, 74, 24, -158, "#173323"],
  [78, -4, 78, 24, -18, "#193626"],
  [-40, -14, 76, 24, -126, "#2e6344"],
  [16, -18, 82, 26, -64, "#316948"],
  [-10, -24, 88, 24, -88, "#387450"],
];

// Deretan buku arsip tua di rak atas lemari kayu: [dx, height, width, color]
const CABINET_BOOKS: ReadonlyArray<readonly [number, number, number, string]> = [
  [18, 62, 18, "#3e2d24"],
  [38, 68, 16, "#2c3834"],
  [56, 60, 20, "#4a2c28"],
  [78, 66, 17, "#363029"],
  [98, 58, 22, "#2b323b"],
  [122, 66, 18, "#453324"],
  [142, 62, 18, "#312822"],
  [162, 65, 16, "#3b2c25"],
];

// Kepulan kabut dingin rendah melayang di halaman (Lapis 4):
// [cx, baseY, rx, ry, driftX, riseY, phase, baseOp]
const COLD_MIST_CLOUDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number, number]
> = [
  [160, 1084, 240, 56, 34, -14, 0.3, 0.3],
  [486, 1046, 260, 62, -26, -18, 1.2, 0.36],
  [824, 1098, 250, 58, 30, -16, 2.3, 0.3],
  [292, 1218, 280, 66, -32, -12, 0.8, 0.32],
  [618, 1236, 310, 72, 28, -14, 1.9, 0.34],
  [934, 1244, 260, 64, -24, -10, 3.1, 0.28],
  [194, 1384, 290, 68, 36, -10, 2.7, 0.26],
  [544, 1396, 330, 74, -28, -12, 0.5, 0.3],
  [884, 1412, 280, 66, 26, -10, 3.8, 0.24],
  [448, 924, 210, 48, -22, -20, 1.6, 0.28],
  [652, 938, 220, 50, 24, -22, 2.9, 0.28],
];

// Partikel kabut & embun melayang (Lapis 4): [x, y, r, dx, dy, phase, baseOp]
const FLOATING_MOTES: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [112, 564, 2.2, 20, -16, 0.2, 0.56],
  [196, 692, 2.6, -16, -20, 1.1, 0.68],
  [274, 742, 2.8, 18, -18, 2.0, 0.76],
  [352, 626, 2.3, -18, -22, 0.7, 0.66],
  [446, 718, 2.7, 22, -18, 2.8, 0.74],
  [524, 612, 2.5, -14, -20, 1.5, 0.78],
  [586, 704, 2.9, 16, -24, 3.4, 0.8],
  [664, 818, 2.4, -20, -16, 0.5, 0.72],
  [748, 684, 2.6, 24, -20, 2.3, 0.66],
  [842, 796, 2.3, -18, -22, 4.0, 0.68],
  [934, 672, 2.6, 20, -18, 1.3, 0.62],
  [218, 948, 2.5, 18, -20, 3.0, 0.68],
  [334, 1024, 2.2, -22, -16, 4.5, 0.66],
  [468, 962, 2.9, 16, -24, 1.9, 0.78],
  [558, 916, 2.8, -14, -26, 2.5, 0.82],
  [632, 988, 2.5, 18, -20, 0.9, 0.74],
  [736, 1068, 2.4, -18, -18, 3.7, 0.68],
  [864, 968, 2.7, 16, -22, 1.7, 0.74],
  [952, 1044, 2.3, -20, -16, 4.2, 0.62],
  [148, 1146, 2.6, 20, -20, 0.4, 0.6],
  [276, 1192, 2.7, -16, -18, 2.1, 0.72],
  [412, 1244, 2.4, 18, -22, 3.2, 0.64],
  [544, 1168, 2.8, -14, -20, 1.4, 0.76],
  [684, 1228, 2.3, 20, -18, 4.6, 0.64],
  [828, 1184, 2.7, -18, -22, 2.6, 0.72],
  [916, 1286, 2.5, 16, -20, 0.8, 0.7],
  [498, 524, 2.2, -16, -14, 1.2, 0.62],
  [622, 548, 2.4, 18, -16, 3.5, 0.62],
  [318, 868, 2.5, -14, -18, 0.6, 0.68],
  [794, 886, 2.6, 18, -16, 2.9, 0.68],
  [478, 1348, 2.4, -16, -18, 3.9, 0.58],
  [608, 1372, 2.5, 14, -16, 1.6, 0.58],
];

// Tetesan air jatuh dari atap seng (Lapis 4): [x, topY, botY, periodSec, phase]
const ROOF_DRIPS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [358, 554, 1252, 2.3, 0.1],
  [392, 544, 1268, 2.7, 1.2],
  [448, 536, 1256, 3.1, 0.6],
  [698, 538, 1274, 2.5, 1.9],
  [744, 548, 1286, 2.9, 0.4],
  [244, 594, 1196, 2.6, 1.5],
  [354, 598, 1218, 3.2, 2.2],
];

// Tetesan air buram menempel di lensa kamera (Lapis 5): [x, y, rx, ry, rotDeg, opacity]
const LENS_WATER_DROPS: ReadonlyArray<
  readonly [number, number, number, number, number, number]
> = [
  [76, 268, 18, 26, -8, 0.34],
  [148, 412, 12, 16, 12, 0.28],
  [54, 678, 22, 32, -5, 0.36],
  [118, 964, 14, 20, 8, 0.3],
  [68, 1268, 20, 28, -10, 0.34],
  [998, 254, 19, 27, 9, 0.34],
  [934, 442, 13, 18, -12, 0.28],
  [1018, 728, 22, 30, 6, 0.36],
  [952, 1024, 15, 22, -9, 0.3],
  [1004, 1312, 18, 26, 11, 0.34],
  [262, 174, 11, 15, -4, 0.24],
  [818, 168, 12, 16, 7, 0.24],
];

// Partikel bokeh embun & kabut sangat dekat lensa (Lapis 5): [x, y, r, dx, dy, phase, opacity]
const FORE_BOKEH: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [118, 468, 10.5, 22, -24, 0.4, 0.16],
  [276, 738, 8.2, -18, -20, 1.7, 0.14],
  [864, 488, 10.8, 24, -26, 2.8, 0.17],
  [948, 962, 9.2, -20, -24, 4.1, 0.16],
  [174, 1326, 11.2, 26, -28, 1.1, 0.17],
  [792, 1384, 8.0, -16, -22, 3.3, 0.15],
  [512, 304, 7.6, 18, -18, 5.0, 0.13],
  [656, 1244, 9.4, -22, -24, 0.9, 0.15],
  [96, 892, 9.8, 22, -22, 2.3, 0.15],
  [976, 1446, 8.8, -24, -24, 4.5, 0.15],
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

// Interpolasi warna RGB deterministik (biru malam <-> kuning teras <-> hangat fajar)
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
// STATUS ADEGAN DETERMINISTIK PER BAGIAN & BEAT
// ============================================================================
interface SceneState {
  camX: number;
  camY: number;
  dolly: number;
  lampPower: number;
  lampFlicker: number;
  flashlightPower: number;
  flashlightX: number;
  flashlightY: number;
  pulleyAngle: number;
  pulleyCreak: number;
  ropeScroll: number;
  ropeToTerrace: number;
  ropeSlack: number;
  bucketX: number;
  bucketY: number;
  bucketTilt: number;
  bucketOpacity: number;
  bucketClipInWell: boolean;
  bucketWaterLevel: number;
  pourType: "none" | "trail" | "plants";
  pourStrength: number;
  waterTrailProgress: number;
  ribbonOnBucket: number;
  ribbonInBook: number;
  ribbonSway: number;
  ribbonGlow: number;
  memoryBucketGhost: number;
  doorLocked: boolean;
  doorOpen: number;
  knockPulse: number;
  handlePull: number;
  wellReflectionOp: number;
  cabinetGlow: number;
  bookOpen: number;
  crackedRimEmphasis: number;
  plantHydration: number;
  mistDensity: number;
  warmMemory: number;
  dawnProgress: number;
  dreadDim: number;
  coldPulse: number;
}

const computeSceneState = (part: number, t: number, narTime: number): SceneState => {
  const nt = Math.max(-3, narTime);
  const breatheX = Math.sin(t * 0.55) * 3.2;
  const breatheY = Math.cos(t * 0.43) * 2.4;

  // --- BAGIAN 1: SUMUR TUA, KATROL BERPUTAR SENDIRI, EMBER NAIK & MIRING ---
  if (part === 1) {
    const camTimes = [
      -3.0, 0.0, 2.08, 2.46, 4.82, 5.34, 8.08, 8.54, 11.82, 12.58, 14.88, 15.44, 18.28, 18.7,
      20.78, 21.42, 24.04, 24.56, 26.98, 29.88, 30.4, 33.22, 35.2,
    ];
    const camX =
      smoothTimeline(nt, camTimes, [
        118, 102, 42, 24, -8, 16, 66, 24, -10, 188, 214, 34, -12, -48, -82, -16, -8, -10, -12, 8,
        4, 0, 0,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        34, 30, 14, 4, -36, -10, 16, 146, 218, 158, 134, 186, 236, 28, -18, -58, 92, 22, -26, -64,
        -128, -244, -252,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.06, 0.08, 0.16, 0.22, 0.46, 0.36, 0.2, 0.44, 0.68, 0.54, 0.48, 0.68, 0.82, 0.32, 0.14, 0.42,
      0.66, 0.74, 0.84, 0.94, 0.78, 0.56, 0.52,
    ]);

    const rawFlicker =
      0.5 + 0.24 * Math.sin(t * 17.5) + 0.16 * Math.sin(t * 31.3 + 1.1) + 0.1 * Math.cos(t * 47.0);
    const beat4Flicker = smoothTimeline(nt, [11.9, 12.6, 14.88, 15.6], [0, 1, 1, 0.38]);
    const lampPower =
      smoothTimeline(
        nt,
        [-3, 12.2, 13.6, 14.8, 18.5, 29.8, 33.5],
        [0.84, 0.82, 0.44, 0.54, 0.46, 0.34, 0.28]
      ) *
      (1 - beat4Flicker * (0.58 * clamp01(1 - rawFlicker)));
    const lampFlicker = beat4Flicker * (0.4 + 0.6 * clamp01(rawFlicker));

    const flashlightPower = smoothTimeline(
      nt,
      [20.9, 21.45, 24.0, 29.8, 33.2, 35.0],
      [0, 0.92, 0.98, 0.96, 0.86, 0.78]
    );
    const flashlightX =
      smoothTimeline(nt, [21.0, 22.4, 24.5, 27.0, 30.4, 33.2], [516, 548, 548, 544, 542, 540]) +
      Math.sin(t * 2.1) * 7;
    const flashlightY =
      smoothTimeline(nt, [21.0, 22.8, 24.4, 26.8, 29.5, 32.8], [980, 818, 868, 916, 976, 1286]) +
      Math.cos(t * 1.7) * 5;

    const spinElapsed = Math.max(0, nt - 15.44);
    const spinRamp = easeInOut((nt - 15.44) / 1.4);
    const spinStop = 1 - easeInOut((nt - 26.9) / 0.8);
    const pulleyAngle =
      spinElapsed > 0
        ? (spinElapsed * 74 * Math.min(1, spinRamp + 0.15) - Math.max(0, nt - 26.9) * 66) * 0.95 +
          Math.sin(t * 5.2) * 2.2 * spinRamp * spinStop
        : 0;
    const pulleyCreak =
      smoothTimeline(nt, [15.2, 15.6, 18.2, 24.5, 27.1, 28.0], [0, 0.95, 0.82, 0.72, 0.15, 0]) *
      (0.65 + 0.35 * Math.sin(t * 11.4));
    const ropeScroll = spinElapsed * 56 * Math.max(0.08, spinStop);

    const bucketY = smoothTimeline(
      nt,
      [-3.0, 22.4, 24.2, 25.4, 26.98, 29.88, 33.4],
      [1138, 1130, 1020, 932, 912, 918, 922]
    );
    const bucketX =
      WELL_POS.cx +
      smoothTimeline(nt, [24.2, 26.98, 29.88, 33.4], [0, 0, -8, -10]) +
      Math.sin(t * 1.9) * (nt > 24.2 && nt < 27.2 ? 3.2 : 1.0);
    const bucketTilt = smoothTimeline(nt, [26.85, 27.8, 29.88, 31.2, 33.5], [0, -14, -44, -52, -48]);
    const bucketOpacity = smoothTimeline(nt, [22.8, 23.8], [0, 1]);
    const pourStrength = smoothTimeline(nt, [29.6, 30.45, 32.8, 34.4], [0, 0.98, 0.92, 0.48]);
    const waterTrailProgress = smoothTimeline(nt, [30.35, 31.5, 33.22, 34.6], [0, 0.44, 0.96, 1]);

    return {
      camX,
      camY,
      dolly,
      lampPower,
      lampFlicker,
      flashlightPower,
      flashlightX,
      flashlightY,
      pulleyAngle,
      pulleyCreak,
      ropeScroll,
      ropeToTerrace: 0,
      ropeSlack: 0,
      bucketX,
      bucketY,
      bucketTilt,
      bucketOpacity,
      bucketClipInWell: nt < 25.15,
      bucketWaterLevel: smoothTimeline(nt, [24.5, 29.8, 33.4], [0.94, 0.9, 0.42]),
      pourType: pourStrength > 0.02 ? "trail" : "none",
      pourStrength,
      waterTrailProgress,
      ribbonOnBucket: 1,
      ribbonInBook: 0,
      ribbonSway: Math.sin(t * 2.8) * 9 + Math.cos(t * 4.5) * 3,
      ribbonGlow: smoothTimeline(nt, [24.4, 25.8, 27.2, 30.0], [0, 0.85, 0.65, 0.4]),
      memoryBucketGhost: 0,
      doorLocked: false,
      doorOpen: 0,
      knockPulse: 0,
      handlePull: 0,
      wellReflectionOp: 0.22,
      cabinetGlow: 0.16,
      bookOpen: 0,
      crackedRimEmphasis: 0.12,
      plantHydration: 0.12,
      mistDensity: smoothTimeline(nt, [-3, 15.0, 18.7, 20.8, 27.0, 33.4], [0.46, 0.56, 0.88, 0.96, 0.82, 0.9]),
      warmMemory: 0,
      dawnProgress: 0,
      dreadDim: smoothTimeline(nt, [-3, 12.5, 15.5, 20.6, 27.0, 31.5, 34.8], [0.04, 0.14, 0.2, 0.24, 0.18, 0.26, 0.34]),
      coldPulse: smoothTimeline(nt, [15.2, 18.8, 27.0, 30.5, 33.4], [0, 0.55, 0.72, 0.94, 0.88]),
    };
  }

  // --- BAGIAN 2: PINTU DIKUNCI, BUKU CATATAN DESA, KENANGAN IBU SARI, KETUKAN & GAGANG ---
  if (part === 2) {
    const camTimes = [
      -3.0, 0.0, 2.1, 2.6, 4.66, 8.1, 8.6, 10.52, 11.2, 13.38, 14.04, 16.28, 16.72, 19.3, 19.76,
      22.48, 23.02, 25.5, 25.98, 28.32, 31.42, 33.4,
    ];
    const camX =
      smoothTimeline(nt, camTimes, [
        232, 246, 266, -214, -278, -310, 122, 164, 16, -12, -18, -24, 6, 18, 244, 266, 224, 212, 92,
        24, 294, 298,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        14, 10, -14, -28, -42, -56, -18, -10, -16, -24, -36, -48, -118, -158, 8, 14, -144, -188,
        -96, -54, -42, -40,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.34, 0.38, 0.56, 0.58, 0.68, 0.78, 0.54, 0.46, 0.54, 0.64, 0.78, 0.9, 0.82, 0.72, 0.54, 0.58,
      0.7, 0.76, 0.44, 0.34, 0.88, 0.9,
    ]);

    const rawFlicker = 0.55 + 0.25 * Math.sin(t * 14.2) + 0.2 * Math.cos(t * 27.4);
    const dreadFlicker = smoothTimeline(nt, [16.5, 18.0, 22.0, 28.2, 31.4], [0.15, 0.45, 0.35, 0.7, 0.9]);
    const lampPower =
      smoothTimeline(
        nt,
        [-3, 4.5, 16.5, 19.2, 22.8, 28.4, 31.6],
        [0.68, 0.64, 0.58, 0.34, 0.58, 0.48, 0.36]
      ) *
      (1 - dreadFlicker * 0.42 * clamp01(1 - rawFlicker));

    // Tiga ketukan pelan deterministik di kaca pintu belakang (beat 7: 19.76-22.48)
    const k1 = Math.exp(-Math.pow((nt - 20.52) / 0.22, 2));
    const k2 = Math.exp(-Math.pow((nt - 21.14) / 0.22, 2));
    const k3 = Math.exp(-Math.pow((nt - 21.78) / 0.26, 2));
    const knockPulse = clamp01(k1 + k2 + k3);

    // Gagang pintu berderit keras ditarik dari luar (beat 10: 28.32-31.42)
    const pullEnv = smoothTimeline(nt, [28.25, 28.7, 30.8, 31.8, 33.2], [0, 1, 1, 0.78, 0.45]);
    const pullWave = 0.55 + 0.45 * Math.sin((nt - 28.3) * 9.5) + 0.16 * Math.sin((nt - 28.3) * 23.0);
    const pulleySpin = Math.max(0, nt - 19.6) * 34;

    return {
      camX,
      camY,
      dolly,
      lampPower,
      lampFlicker: dreadFlicker * clamp01(rawFlicker),
      flashlightPower: 0,
      flashlightX: WELL_POS.cx,
      flashlightY: WELL_POS.rimY,
      pulleyAngle: 128 + pulleySpin,
      pulleyCreak: smoothTimeline(nt, [19.6, 20.4, 26.2, 31.4], [0, 0.42, 0.76, 0.68]),
      ropeScroll: pulleySpin * 0.75,
      ropeToTerrace: smoothTimeline(nt, [22.4, 23.6, 26.0], [0, 0.85, 1]),
      ropeSlack: 0,
      bucketX: TERRACE_BUCKET_POS.x,
      bucketY: TERRACE_BUCKET_POS.y,
      bucketTilt: 0,
      bucketOpacity: smoothTimeline(nt, [22.2, 23.2], [0, 1]),
      bucketClipInWell: false,
      bucketWaterLevel: 0.94,
      pourType: "none",
      pourStrength: 0,
      waterTrailProgress: 0.24,
      ribbonOnBucket: 1,
      ribbonInBook: 0,
      ribbonSway: Math.sin(t * 2.4) * 7 + Math.cos(t * 3.8) * 2.5,
      ribbonGlow: smoothTimeline(nt, [13.8, 15.0, 16.3, 23.5, 25.5], [0, 0.95, 0.75, 0.55, 0.45]),
      memoryBucketGhost: smoothTimeline(nt, [10.9, 11.7, 15.8, 16.7], [0, 0.86, 0.96, 0]),
      doorLocked: nt >= 0.9,
      doorOpen: 0,
      knockPulse,
      handlePull: pullEnv * clamp01(pullWave),
      wellReflectionOp: smoothTimeline(nt, [8.2, 9.0, 10.6, 11.4], [0.24, 0.92, 0.88, 0.28]),
      cabinetGlow: smoothTimeline(nt, [2.2, 3.0, 8.0, 9.0], [0.22, 0.92, 0.95, 0.26]),
      bookOpen: smoothTimeline(nt, [2.5, 4.1, 32.0], [0.15, 1, 1]),
      crackedRimEmphasis: smoothTimeline(nt, [16.5, 17.4, 19.2, 20.0], [0.16, 1, 0.95, 0.28]),
      plantHydration: 0.14,
      mistDensity: smoothTimeline(nt, [-3, 16.5, 20.0, 26.0, 31.4], [0.58, 0.68, 0.84, 0.88, 0.92]),
      warmMemory: smoothTimeline(nt, [4.2, 5.2, 13.5, 16.1, 17.0], [0, 0.88, 0.92, 0.76, 0]),
      dawnProgress: 0,
      dreadDim: smoothTimeline(nt, [-3, 4.6, 16.2, 18.6, 19.8, 28.4, 31.4, 33.2], [0.1, 0.06, 0.08, 0.34, 0.22, 0.24, 0.32, 0.38]),
      coldPulse: smoothTimeline(nt, [16.6, 19.6, 23.2, 28.4, 31.4], [0.18, 0.64, 0.72, 0.96, 0.9]),
    };
  }

  // --- BAGIAN 3: PINTU DIBUKA, PITA DISIMPAN, AIR DISIRAMKAN, SUMUR TENANG FAJAR ---
  const camTimes = [
    -3.0, 0.0, 2.12, 2.7, 4.98, 5.5, 7.62, 8.28, 10.14, 10.82, 13.02, 13.72, 16.04, 16.64, 19.54,
    20.14, 22.6, 23.3, 26.14, 26.76, 29.84, 30.0, 33.8, 35.6,
  ];
  const camX =
    smoothTimeline(nt, camTimes, [
      258, 250, 212, 224, 236, 228, 214, 134, 82, 46, 14, 144, 172, 92, 18, -236, -298, -264, -248,
      -42, -12, -8, 0, 0,
    ]) + breatheX;
  const camY =
    smoothTimeline(nt, camTimes, [
      -18, -16, -34, -142, -196, -178, -158, -74, -26, -8, 10, -108, -128, -94, -68, -48, -56,
      -212, -254, 132, 198, 168, 20, 14,
    ]) + breatheY;
  const dolly = smoothTimeline(nt, camTimes, [
    0.58, 0.56, 0.44, 0.62, 0.76, 0.84, 0.9, 0.64, 0.46, 0.38, 0.28, 0.54, 0.64, 0.58, 0.54, 0.7,
    0.78, 0.72, 0.68, 0.62, 0.58, 0.5, 0.1, 0.06,
  ]);

  const bucketX = smoothTimeline(
    nt,
    [-3, 13.7, 15.6, 19.6, 22.6, 23.4, 26.1, 27.6, 33.8],
    [TERRACE_BUCKET_POS.x, TERRACE_BUCKET_POS.x, 336, 468, 694, 742, 748, 680, 680]
  );
  const bucketY =
    smoothTimeline(
      nt,
      [-3, 13.7, 15.6, 19.6, 22.6, 23.4, 26.1, 27.6, 33.8],
      [TERRACE_BUCKET_POS.y, TERRACE_BUCKET_POS.y, 1084, 1072, 1122, 1144, 1148, 1216, 1216]
    ) + (nt >= 14.0 && nt <= 26.5 ? Math.sin(t * 2.2) * 4.5 : 0);
  const pourStrength = smoothTimeline(nt, [23.3, 23.8, 25.7, 26.3], [0, 0.96, 0.92, 0]);
  const windBoost = smoothTimeline(nt, [5.2, 6.2, 7.6, 8.6], [1, 2.2, 2.0, 0.9]);
  const pulleyStopDecay = Math.max(0, 1 - easeInOut((nt - 26.6) / 1.4));

  return {
    camX,
    camY,
    dolly,
    lampPower: smoothTimeline(nt, [-3, 2.0, 10.0, 26.0, 33.8], [0.56, 0.86, 0.94, 0.82, 0.54]),
    lampFlicker: 0,
    flashlightPower: 0,
    flashlightX: WELL_POS.cx,
    flashlightY: WELL_POS.rimY,
    pulleyAngle: 216 + Math.sin(t * 1.4) * 3.5 * pulleyStopDecay,
    pulleyCreak: smoothTimeline(nt, [0, 8.0, 26.5, 27.6], [0.18, 0.08, 0.06, 0]),
    ropeScroll: 0,
    ropeToTerrace: smoothTimeline(nt, [0, 13.8, 16.0], [1, 1, 0]),
    ropeSlack: smoothTimeline(nt, [26.7, 27.9, 29.6], [0, 0.72, 1]),
    bucketX,
    bucketY,
    bucketTilt: smoothTimeline(nt, [22.8, 23.5, 25.8, 26.6], [0, 38, 42, 0]),
    bucketOpacity: 1,
    bucketClipInWell: false,
    bucketWaterLevel: smoothTimeline(nt, [0, 23.3, 26.2], [0.94, 0.94, 0.16]),
    pourType: pourStrength > 0.02 ? "plants" : "none",
    pourStrength,
    waterTrailProgress: smoothTimeline(nt, [0, 12.0, 26.0], [0.22, 0.14, 0.06]),
    ribbonOnBucket: smoothTimeline(nt, [19.8, 20.5], [1, 0]),
    ribbonInBook: smoothTimeline(nt, [20.2, 21.1], [0, 1]),
    ribbonSway: (Math.sin(t * 3.1) * 9 + Math.cos(t * 5.3) * 3.5) * windBoost,
    ribbonGlow: smoothTimeline(nt, [5.4, 6.6, 7.8, 20.4, 22.4, 23.6], [0.3, 0.85, 0.4, 0.9, 0.88, 0.3]),
    memoryBucketGhost: 0,
    doorLocked: false,
    doorOpen: smoothTimeline(nt, [0.85, 2.12], [0, 1]),
    knockPulse: 0,
    handlePull: 0,
    wellReflectionOp: 0.24,
    cabinetGlow: smoothTimeline(nt, [0, 19.8, 20.6, 22.8, 24.0], [0.34, 0.42, 0.96, 0.9, 0.48]),
    bookOpen: 1,
    crackedRimEmphasis: 0.12,
    plantHydration: smoothTimeline(nt, [23.3, 24.4, 26.2, 33.8], [0.16, 0.64, 1, 1]),
    mistDensity: smoothTimeline(nt, [-3, 8.2, 12.8, 24.0, 33.8], [0.76, 0.62, 0.36, 0.24, 0.18]),
    warmMemory: smoothTimeline(nt, [8.0, 10.2, 18.0, 24.0, 30.0], [0, 0.42, 0.55, 0.48, 0.22]),
    dawnProgress: smoothTimeline(nt, [8.2, 14.0, 22.0, 27.0, 30.2, 33.8, 35.4], [0, 0.14, 0.32, 0.52, 0.76, 0.96, 1]),
    dreadDim: smoothTimeline(nt, [-3, 2.1, 8.4, 29.8, 34.0], [0.18, 0.08, 0.02, 0, 0]),
    coldPulse: smoothTimeline(nt, [0, 7.8, 11.2], [0.32, 0.14, 0]),
  };
};

// ============================================================================
// LAPIS 1: LANGIT MALAM BERAWAN BULAN PUCAT, POHON BESAR, ATAP BALAI JAUH, KABUT
// ============================================================================
const Layer1SkyYard: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const mem = state.warmMemory;
  const skyTop = mixRgba([4, 9, 19], [28, 42, 68], dawn, 1);
  const skyMid = mixRgba([10, 22, 40], [74, 68, 92], dawn * 0.9 + mem * 0.15, 1);
  const skyHorizon = mixRgba([16, 34, 52], [208, 146, 108], dawn * 0.95 + mem * 0.18, 1);
  const moonAlpha = clamp01(1 - dawn * 0.58);

  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="52%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyHorizon} />
        </linearGradient>
        <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={mixRgba([226, 240, 255], [255, 232, 194], dawn, 0.44 * moonAlpha)} />
          <stop offset="38%" stopColor={mixRgba([146, 186, 224], [242, 188, 142], dawn, 0.16 * moonAlpha)} />
          <stop offset="100%" stopColor="rgba(18, 34, 56, 0)" />
        </radialGradient>
        <radialGradient id="dawnHorizonGlow" cx="56%" cy="84%" r="58%">
          <stop offset="0%" stopColor={mixRgba([130, 178, 210], [255, 190, 128], dawn, 0.42 * dawn)} />
          <stop offset="60%" stopColor={mixRgba([62, 98, 134], [224, 136, 98], dawn, 0.22 * dawn)} />
          <stop offset="100%" stopColor="rgba(12, 24, 38, 0)" />
        </radialGradient>
        <linearGradient id="distantMistGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([154, 196, 222], [248, 216, 182], dawn * 0.85, 0.26)} />
          <stop offset="100%" stopColor="rgba(12, 24, 36, 0)" />
        </linearGradient>
      </defs>

      {/* Langit utama (diperluas keluar kanvas agar aman saat kamera pan) */}
      <rect x="-420" y="-360" width="1920" height="1520" fill="url(#skyGrad)" />
      <rect x="-420" y="760" width="1920" height="1520" fill={mixRgba([7, 15, 22], [24, 32, 40], dawn, 1)} />
      {dawn > 0.01 && <rect x="-420" y="280" width="1920" height="720" fill="url(#dawnHorizonGlow)" />}

      {/* Bintang malam berkedip halus (memudar menjelang fajar) */}
      <g opacity={clamp01(1 - dawn * 0.88)}>
        {NIGHT_STARS.map(([x, y, r, baseOp, phase], i) => {
          const op = baseOp * (0.62 + 0.38 * Math.sin(t * 1.4 + phase));
          return <circle key={i} cx={x} cy={y} r={r} fill="#dceeff" opacity={op.toFixed(3)} />;
        })}
      </g>

      {/* Bulan pucat + halo atmosfer + kawah halus */}
      <g opacity={moonAlpha}>
        <circle cx={MOON_POS.cx} cy={MOON_POS.cy} r={240} fill="url(#moonHalo)" />
        <circle cx={MOON_POS.cx} cy={MOON_POS.cy} r={MOON_POS.r} fill={mixRgba([228, 238, 248], [255, 242, 220], dawn * 0.6, 0.94)} />
        <circle cx={MOON_POS.cx - 14} cy={MOON_POS.cy - 10} r={14} fill="#b8cadc" opacity="0.28" />
        <circle cx={MOON_POS.cx + 16} cy={MOON_POS.cy + 12} r={11} fill="#aebfd1" opacity="0.24" />
        <circle cx={MOON_POS.cx + 4} cy={MOON_POS.cy - 20} r={8} fill="#c0d1e2" opacity="0.22" />
      </g>

      {/* Awan malam berlapis melayang lambat */}
      {NIGHT_CLOUDS.map(([cx, cy, rx, ry, speed, phase, baseOp], i) => {
        const drift = Math.sin(t * 0.08 * speed + phase) * 56 + t * speed * 1.15;
        const wrappedX = ((cx + drift + 480) % 1920) - 420;
        const cloudColor = mixRgba([24, 42, 66], [156, 114, 112], dawn * 0.72, baseOp);
        return (
          <g key={i}>
            <ellipse cx={wrappedX.toFixed(1)} cy={cy} rx={rx} ry={ry} fill={cloudColor} />
            <ellipse cx={(wrappedX + rx * 0.34).toFixed(1)} cy={cy + 10} rx={rx * 0.68} ry={ry * 0.76} fill={cloudColor} />
          </g>
        );
      })}

      {/* Siluet atap balai desa tambahan & rumah warga jauh di kejauhan */}
      <g fill={mixRgba([8, 16, 26], [24, 30, 42], dawn * 0.75, 0.95)}>
        <polygon points="338,874 522,746 706,874" />
        <rect x="372" y="838" width="298" height="72" />
        <polygon points="694,878 824,784 958,878" />
        <rect x="726" y="846" width="194" height="64" />
      </g>

      {/* Siluet pepohonan besar tepi halaman balai desa */}
      {DISTANT_TREES.map(([x, baseY, h, spread, shade], i) => {
        const sway = Math.sin(t * 0.65 + i * 0.9) * 5;
        return (
          <g key={i} fill={shade}>
            <rect x={x - 10} y={baseY - h * 0.48} width={20} height={h * 0.56} />
            <ellipse cx={(x + sway).toFixed(1)} cy={baseY - h * 0.66} rx={spread} ry={h * 0.44} />
            <ellipse cx={(x - spread * 0.42 + sway * 0.7).toFixed(1)} cy={baseY - h * 0.5} rx={spread * 0.72} ry={h * 0.34} />
            <ellipse cx={(x + spread * 0.45 + sway * 0.8).toFixed(1)} cy={baseY - h * 0.52} rx={spread * 0.68} ry={h * 0.32} />
          </g>
        );
      })}

      {/* Kabut tipis halaman melayang di garis horizon */}
      {YARD_DISTANT_MIST.map(([cx, cy, rx, ry, drift, phase, baseOp], i) => {
        const mx = cx + Math.sin(t * 0.28 + phase) * drift;
        const op = baseOp * (0.55 + 0.75 * state.mistDensity);
        return <ellipse key={i} cx={mx.toFixed(1)} cy={cy} rx={rx} ry={ry} fill="url(#distantMistGrad)" opacity={clamp01(op).toFixed(3)} />;
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 2: BALAI DESA TUA, TERAS BELAKANG, DINDING PAPAN/KAPUR, LAMPU TERAS, PAGAR
// ============================================================================
const Layer2HallShell: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const lamp = state.lampPower;
  const lampSwing = Math.sin(t * 1.15) * (2.2 + state.lampFlicker * 1.8);

  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id="yardGroundGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([14, 24, 27], [36, 44, 42], dawn, 1)} />
          <stop offset="44%" stopColor={mixRgba([11, 18, 22], [28, 36, 36], dawn, 1)} />
          <stop offset="100%" stopColor={mixRgba([6, 10, 14], [18, 24, 26], dawn, 1)} />
        </linearGradient>
        <linearGradient id="hallWallGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={mixRgba([22, 29, 36], [42, 46, 52], dawn, 1)} />
          <stop offset="68%" stopColor={mixRgba([30, 38, 44], [58, 60, 62], dawn, 1)} />
          <stop offset="100%" stopColor={mixRgba([18, 24, 30], [34, 38, 44], dawn, 1)} />
        </linearGradient>
        <linearGradient id="terraceFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([36, 42, 48], [64, 62, 60], dawn, 1)} />
          <stop offset="100%" stopColor={mixRgba([20, 26, 32], [40, 42, 44], dawn, 1)} />
        </linearGradient>
        <linearGradient id="hallRoofGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16202a" />
          <stop offset="55%" stopColor="#25323e" />
          <stop offset="100%" stopColor="#121a22" />
        </linearGradient>
        <radialGradient id="lampWashWall" cx="50%" cy="35%" r="60%">
          <stop offset="0%" stopColor={`rgba(255, 206, 114, ${(0.42 * lamp).toFixed(3)})`} />
          <stop offset="55%" stopColor={`rgba(232, 162, 72, ${(0.16 * lamp).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(232, 162, 72, 0)" />
        </radialGradient>
        <linearGradient id="rightAlcoveWall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#151d24" />
          <stop offset="50%" stopColor={mixRgba([26, 33, 38], [50, 52, 54], dawn, 1)} />
          <stop offset="100%" stopColor="#141b22" />
        </linearGradient>
      </defs>

      {/* Tanah halaman belakang balai desa */}
      <rect x="-420" y="960" width="1920" height="1360" fill="url(#yardGroundGrad)" />
      <path
        d="M-380,978 Q-120,956 80,974 T480,966 T880,972 T1420,962 L1420,1044 L-380,1044 Z"
        fill={mixRgba([14, 28, 24], [30, 50, 38], dawn, 0.92)}
      />

      {/* Pagar kayu tua & batas halaman kanan */}
      <g opacity="0.92">
        {[694, 738, 782, 826, 870, 914, 958, 1002, 1046, 1090, 1134, 1178].map((x, i) => (
          <rect key={i} x={x} y={828 + (i % 3) * 6} width={16} height={176} rx={3} fill={i % 2 === 0 ? "#182026" : "#1f282e"} />
        ))}
        <rect x="684" y="876" width="520" height="12" fill="#151c22" />
        <rect x="684" y="948" width="520" height="12" fill="#131a20" />
      </g>

      {/* Relung kanan balai desa tempat lemari buku catatan */}
      <g>
        <rect x="726" y="646" width="540" height="532" fill="url(#rightAlcoveWall)" />
        <polygon points="706,658 1280,616 1280,668 706,692" fill="#1c2630" stroke="#0d1319" strokeWidth="3" />
        <rect x="720" y="688" width="18" height="486" fill="#211b17" />
        <rect x="706" y="1146" width="560" height="36" fill="#222a30" />
      </g>

      {/* BANGUNAN BALAI DESA TUA — SISI KIRI & TERAS BELAKANG */}
      <g>
        <rect x="-280" y="534" width="692" height="638" fill="url(#hallWallGrad)" />
        {HALL_WALL_PLANKS.map(([x, y, w, h, shade], i) => (
          <rect key={i} x={x} y={y} width={w} height={h - 2} fill={shade} opacity="0.56" />
        ))}
        <ellipse cx="68" cy="842" rx="48" ry="82" fill="#3a454b" opacity="0.2" />
        <ellipse cx="352" cy="962" rx="44" ry="74" fill="#2d3a38" opacity="0.28" />
        <path d="M294,1040 Q336,1022 400,1048 L400,1152 L294,1152 Z" fill="#1d3528" opacity="0.36" />

        {/* Jendela kayu berkisi di samping kanan pintu belakang */}
        <g>
          <rect x="318" y="758" width="74" height="132" rx="4" fill="#1a1614" stroke="#0d0b0a" strokeWidth="3" />
          <rect
            x="328"
            y="768"
            width="54"
            height="112"
            fill={mixRgba([28, 36, 44], [148, 114, 70], state.warmMemory * 0.65 + dawn * 0.35, 0.72)}
          />
          <line x1="355" y1="768" x2="355" y2="880" stroke="#1b1613" strokeWidth="4" />
          <line x1="328" y1="824" x2="382" y2="824" stroke="#1b1613" strokeWidth="4" />
          <rect x="312" y="886" width="86" height="12" rx="2" fill="#28221e" />
        </g>

        {/* Pendar kuning lampu teras menyapu dinding */}
        <ellipse cx={LAMP_POS.cx} cy={LAMP_POS.bulbY + 128} rx="246" ry="270" fill="url(#lampWashWall)" />

        {/* Atap seng miring teras belakang */}
        <polygon points="-320,554 446,596 432,632 -320,598" fill="url(#hallRoofGrad)" />
        {HALL_ROOF_RIBS.map((rx, i) => (
          <line
            key={i}
            x1={rx}
            y1={562 + (rx + 280) * 0.056}
            x2={rx - 14}
            y2={598 + (rx + 280) * 0.052}
            stroke="#0e161d"
            strokeWidth="3"
            opacity="0.72"
          />
        ))}
        <rect x="136" y="586" width="110" height="10" fill="#4b2e20" opacity="0.45" transform="rotate(3.4 191 591)" />
        <rect x="296" y="596" width="96" height="9" fill="#523121" opacity="0.42" transform="rotate(3.4 344 600)" />

        {/* Tiang kayu penyangga teras & lantai semen teras */}
        <rect x="386" y="612" width="24" height="584" fill="#231c18" />
        <rect x="390" y="612" width="6" height="584" fill="#342a24" opacity="0.55" />
        <rect x="52" y="600" width="22" height="582" fill="#1d1714" />
        <polygon points="-320,1148 418,1148 390,1252 -320,1252" fill="url(#terraceFloorGrad)" />
        <polygon points="-320,1252 390,1252 382,1278 -320,1278" fill="#182026" />
        <line x1="94" y1="1148" x2="74" y2="1252" stroke="#161d23" strokeWidth="2.5" opacity="0.65" />
        <line x1="202" y1="1148" x2="182" y2="1252" stroke="#161d23" strokeWidth="2.5" opacity="0.65" />
        <line x1="308" y1="1148" x2="288" y2="1252" stroke="#161d23" strokeWidth="2.5" opacity="0.65" />
        <line x1="-260" y1="1198" x2="404" y2="1198" stroke="#161d23" strokeWidth="2" opacity="0.6" />

        {/* Lampu teras kuning tua bergantung pada kabel */}
        <g transform={`rotate(${lampSwing.toFixed(2)} ${LAMP_POS.cx} ${LAMP_POS.topY})`}>
          <line x1={LAMP_POS.cx} y1={LAMP_POS.topY} x2={LAMP_POS.cx} y2={LAMP_POS.bulbY - 14} stroke="#161a1e" strokeWidth="3.5" />
          <path
            d={`M${LAMP_POS.cx - 32},${LAMP_POS.bulbY - 2} L${LAMP_POS.cx - 10},${LAMP_POS.bulbY - 20} L${LAMP_POS.cx + 10},${LAMP_POS.bulbY - 20} L${LAMP_POS.cx + 32},${LAMP_POS.bulbY - 2} Z`}
            fill="#2d3438"
            stroke="#14181b"
            strokeWidth="2.5"
          />
          <ellipse cx={LAMP_POS.cx} cy={LAMP_POS.bulbY - 2} rx="31" ry="6" fill="#4f3b22" opacity="0.8" />
          <circle cx={LAMP_POS.cx} cy={LAMP_POS.bulbY + 4} r="11" fill={mixRgba([72, 58, 36], [255, 224, 136], lamp, 0.96)} />
          {lamp > 0.12 && (
            <circle cx={LAMP_POS.cx} cy={LAMP_POS.bulbY + 4} r="24" fill={`rgba(255, 214, 118, ${(0.52 * lamp).toFixed(3)})`} />
          )}
        </g>
      </g>

      {/* Batu pijakan halaman tanah */}
      {YARD_STEPPING_STONES.map(([cx, cy, rx, ry, rot], i) => (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill={mixRgba([28, 36, 38], [52, 58, 56], dawn, 0.88)}
          stroke="#12191c"
          strokeWidth="2"
          transform={`rotate(${rot} ${cx} ${cy})`}
        />
      ))}
    </svg>
  );
};

// ============================================================================
// LAPIS 3 (TAJAM): SUMUR BATU BERLUMUT, KATROL, TALI, EMBER+PITA, PINTU, LEMARI, TANAMAN
// ============================================================================
const Layer3WellHero: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const mem = state.warmMemory;

  // Posisi engkol katrol yang berputar bersama roda katrol
  const pulleyRad = (state.pulleyAngle * Math.PI) / 180;
  const crankX = PULLEY_POS.cx + 68 + Math.cos(pulleyRad) * 34;
  const crankY = PULLEY_POS.cy + Math.sin(pulleyRad) * 34;

  // Geometri tali tambang: vertikal di sumur + memanjang ke teras + mengendur di Bagian 3
  const ropeDashOffset = -(state.ropeScroll % 24);
  const bucketInWellCol = state.bucketOpacity > 0.05 && Math.abs(state.bucketX - WELL_POS.cx) < 42;
  const verticalRopeEndX = bucketInWellCol && state.ropeToTerrace <= 0.1 ? state.bucketX : WELL_POS.cx;
  const verticalRopeEndY =
    state.ropeToTerrace > 0.1
      ? WELL_POS.rimY + 12
      : bucketInWellCol
        ? Math.min(WELL_POS.rimY + 34, state.bucketY - 66)
        : WELL_POS.rimY + 36;
  const terraceRopeCtrlX = 414;
  const terraceRopeCtrlY = 1094 + 28 + state.ropeSlack * 58;
  const slackBowX = WELL_POS.cx + state.ropeSlack * 34;
  const slackBowY = 842 + state.ropeSlack * 38;

  // Getaran lembut pintu saat ketukan atau gagang ditarik keras
  const doorShakeX =
    state.handlePull > 0.15
      ? Math.sin(t * 42) * 2.4 * state.handlePull
      : state.knockPulse > 0.1
        ? Math.sin(t * 36) * 1.4 * state.knockPulse
        : 0;
  const handleAngleDeg = state.handlePull * 34;
  const openLeafScaleX = 1 - state.doorOpen * 0.68;
  const trailLen = 396 * state.waterTrailProgress;

  // Helper gambar ember timba kaleng + pita kain merah
  const renderBucket = (
    bx: number,
    by: number,
    tiltDeg: number,
    waterLevel: number,
    showRibbon: number,
    opacity: number,
    isMemoryGlow: boolean
  ) => {
    const sw = state.ribbonSway;
    const metalLight = isMemoryGlow ? "#d8b482" : mixRgba([114, 130, 142], [176, 174, 168], dawn, 1);
    const metalMid = isMemoryGlow ? "#a47f52" : mixRgba([64, 78, 88], [116, 118, 118], dawn, 1);
    const metalDark = isMemoryGlow ? "#684c2e" : mixRgba([34, 44, 52], [68, 72, 76], dawn, 1);
    const waterColor = isMemoryGlow
      ? "rgba(255, 224, 168, 0.72)"
      : mixRgba([116, 184, 212], [224, 236, 238], dawn * 0.8, 0.84);
    const ribbonMain = isMemoryGlow ? "#d95b54" : "#a83336";
    const ribbonShadow = isMemoryGlow ? "#983430" : "#6b1c20";
    const ribbonHighlight = isMemoryGlow ? "#f28e82" : "#cf5558";

    return (
      <g transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)}) rotate(${tiltDeg.toFixed(2)})`} opacity={clamp01(opacity).toFixed(3)}>
        {(isMemoryGlow || state.ribbonGlow > 0.15) && (
          <ellipse
            cx="0"
            cy="-10"
            rx={isMemoryGlow ? 94 : 74}
            ry={isMemoryGlow ? 88 : 66}
            fill={isMemoryGlow ? "rgba(255, 206, 132, 0.24)" : `rgba(210, 74, 74, ${(0.16 * state.ribbonGlow).toFixed(3)})`}
          />
        )}
        {/* Pegangan kawat melengkung */}
        <path d="M-40,-34 C-44,-74 44,-74 40,-34" fill="none" stroke={isMemoryGlow ? "#cbb08a" : "#7c8a92"} strokeWidth="4.5" strokeLinecap="round" />
        {/* Badan ember timba kaleng */}
        <path d="M-44,-34 L44,-34 L34,42 C24,50 -24,50 -34,42 Z" fill={metalMid} stroke={metalDark} strokeWidth="2.8" />
        <path d="M-36,-32 L-14,-32 L-10,44 L-28,41 Z" fill={metalLight} opacity="0.34" />
        <path d="M18,-32 L41,-32 L32,41 L14,44 Z" fill={metalDark} opacity="0.46" />
        <ellipse cx="-20" cy="14" rx="11" ry="7" fill="#5e3724" opacity="0.42" />
        <ellipse cx="22" cy="-6" rx="9" ry="12" fill="#553220" opacity="0.38" />
        <line x1="-41" y1="-8" x2="41" y2="-8" stroke={metalDark} strokeWidth="1.8" opacity="0.65" />
        <line x1="-38" y1="18" x2="38" y2="18" stroke={metalDark} strokeWidth="1.8" opacity="0.65" />
        <circle cx="-39" cy="-30" r="2.8" fill={metalLight} />
        <circle cx="39" cy="-30" r="2.8" fill={metalLight} />
        {/* Mulut ember & permukaan air beriak */}
        <ellipse cx="0" cy="-34" rx="44" ry="11.5" fill={metalDark} stroke={metalLight} strokeWidth="2.5" />
        {waterLevel > 0.08 && (
          <g>
            <ellipse cx="0" cy={-34 + (1 - waterLevel) * 14} rx={39 - (1 - waterLevel) * 4} ry={9.2} fill={waterColor} />
            <ellipse
              cx={Math.sin(t * 2.4) * 3}
              cy={-34 + (1 - waterLevel) * 14}
              rx={22 + Math.sin(t * 3.1) * 3}
              ry={4.5}
              fill="none"
              stroke="#eef8ff"
              strokeWidth="1.4"
              opacity="0.58"
            />
          </g>
        )}
        {/* PITA KAIN MERAH PUDAR terikat di pegangan ember */}
        {showRibbon > 0.02 && (
          <g transform="translate(26, -54)" opacity={clamp01(showRibbon).toFixed(3)}>
            <path
              d={`M-2,2 Q${(-10 + sw * 0.45).toFixed(1)},22 ${(-16 + sw).toFixed(1)},44 L${(-8 + sw).toFixed(1)},47 Q${(-2 + sw * 0.42).toFixed(1)},24 4,4 Z`}
              fill={ribbonShadow}
            />
            <path
              d={`M2,2 Q${(12 + sw * 0.65).toFixed(1)},24 ${(18 + sw * 1.15).toFixed(1)},52 L${(27 + sw * 1.15).toFixed(1)},48 Q${(19 + sw * 0.6).toFixed(1)},21 7,1 Z`}
              fill={ribbonMain}
            />
            <path d="M0,0 C-15,-12 -21,6 -4,5 Z" fill={ribbonMain} stroke={ribbonShadow} strokeWidth="1.3" />
            <path d="M3,0 C18,-13 24,5 6,5 Z" fill={ribbonHighlight} stroke={ribbonShadow} strokeWidth="1.3" />
            <circle cx="2" cy="1" r="4.8" fill={ribbonHighlight} stroke={ribbonShadow} strokeWidth="1.4" />
          </g>
        )}
      </g>
    );
  };

  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <clipPath id="wellShaftClip">
          <rect x="340" y="520" width="420" height="514" />
        </clipPath>
        <linearGradient id="wellInteriorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#091014" />
          <stop offset="65%" stopColor="#04080b" />
          <stop offset="100%" stopColor="#0b1a22" />
        </linearGradient>
        <linearGradient id="wellCanopyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#28353f" />
          <stop offset="55%" stopColor="#1c2730" />
          <stop offset="100%" stopColor="#121a20" />
        </linearGradient>
        <linearGradient id="timberGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#251c16" />
          <stop offset="45%" stopColor="#3c2e24" />
          <stop offset="100%" stopColor="#1d1510" />
        </linearGradient>
        <linearGradient id="rustIronGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6a4430" />
          <stop offset="50%" stopColor="#463228" />
          <stop offset="100%" stopColor="#2a201c" />
        </linearGradient>
        <linearGradient id="waterTrailGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(128, 198, 228, 0.56)" />
          <stop offset="55%" stopColor="rgba(64, 118, 150, 0.44)" />
          <stop offset="100%" stopColor="rgba(34, 68, 96, 0.2)" />
        </linearGradient>
        <linearGradient id="doorInteriorGlow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={mixRgba([42, 34, 24], [218, 168, 102], 0.35 + dawn * 0.45 + state.doorOpen * 0.3, 0.9)} />
          <stop offset="100%" stopColor="rgba(18, 22, 26, 0.88)" />
        </linearGradient>
        <radialGradient id="cabinetLampGlow" cx="50%" cy="38%" r="62%">
          <stop offset="0%" stopColor={`rgba(255, 206, 134, ${(0.52 * state.cabinetGlow).toFixed(3)})`} />
          <stop offset="62%" stopColor={`rgba(220, 152, 76, ${(0.18 * state.cabinetGlow).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(220, 152, 76, 0)" />
        </radialGradient>
        <linearGradient id="pourStreamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(220, 246, 255, 0.92)" />
          <stop offset="65%" stopColor="rgba(156, 218, 242, 0.72)" />
          <stop offset="100%" stopColor="rgba(126, 194, 224, 0.25)" />
        </linearGradient>
      </defs>

      {/* 1. PINTU BELAKANG BERKACA + KUNCI + GAGANG + KETUKAN + PANTULAN SUMUR */}
      <g transform={`translate(${doorShakeX.toFixed(2)}, 0)`}>
        <rect x={DOOR_POS.x - 10} y={DOOR_POS.y - 10} width={DOOR_POS.w + 20} height={DOOR_POS.h + 14} rx="4" fill="#1b1512" stroke="#0c0a09" strokeWidth="3" />
        <rect x={DOOR_POS.x} y={DOOR_POS.y} width={DOOR_POS.w} height={DOOR_POS.h} fill="url(#doorInteriorGlow)" />
        {state.doorOpen > 0.04 && (
          <polygon
            points={`${DOOR_POS.x},${DOOR_POS.y + DOOR_POS.h} ${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y + DOOR_POS.h} ${DOOR_POS.x + DOOR_POS.w + 96},1258 ${DOOR_POS.x - 42},1258`}
            fill={`rgba(255, 208, 134, ${(0.24 * state.doorOpen).toFixed(3)})`}
          />
        )}

        {/* Daun pintu kayu berkaca */}
        <g transform={`translate(${DOOR_POS.x}, ${DOOR_POS.y}) scale(${openLeafScaleX.toFixed(3)}, 1)`}>
          <rect x="0" y="0" width={DOOR_POS.w} height={DOOR_POS.h} fill="#2a2420" stroke="#14110f" strokeWidth="3" />
          <rect x="16" y="256" width={DOOR_POS.w - 32} height="148" fill="#211c18" stroke="#120f0d" strokeWidth="2.5" />
          <rect x="26" y="268" width={DOOR_POS.w - 52} height="124" fill="#29231f" />
          <rect
            x="18"
            y="18"
            width={DOOR_POS.w - 36}
            height="218"
            fill={mixRgba([22, 36, 48], [94, 110, 118], dawn * 0.65, 0.86)}
            stroke="#161210"
            strokeWidth="3"
          />

          {/* Bayangan samar sumur batu di kaca pintu (Bagian 2 beat 3) */}
          <g opacity={state.wellReflectionOp.toFixed(3)}>
            <ellipse cx="81" cy="158" rx="34" ry="12" fill="#8bb4ca" opacity="0.28" />
            <rect x="51" y="160" width="60" height="58" rx="6" fill="#6b96ad" opacity="0.22" />
            <line x1="55" y1="84" x2="55" y2="160" stroke="#8bb4ca" strokeWidth="4" opacity="0.25" />
            <line x1="107" y1="84" x2="107" y2="160" stroke="#8bb4ca" strokeWidth="4" opacity="0.25" />
            <circle cx="81" cy="96" r="10" fill="none" stroke="#a6cde0" strokeWidth="2.5" opacity="0.34" />
          </g>

          <polygon points="24,24 68,24 38,228 22,228" fill="#d8eeff" opacity="0.1" />
          <polygon points="88,24 106,24 76,228 60,228" fill="#d8eeff" opacity="0.06" />
          <line x1={DOOR_POS.w / 2} y1="18" x2={DOOR_POS.w / 2} y2="236" stroke="#1e1916" strokeWidth="6" />
          <line x1="18" y1="90" x2={DOOR_POS.w - 18} y2="90" stroke="#1e1916" strokeWidth="6" />
          <line x1="18" y1="164" x2={DOOR_POS.w - 18} y2="164" stroke="#1e1916" strokeWidth="6" />

          {/* Kunci slot besi */}
          <g transform="translate(122, 198)">
            <rect x="0" y="0" width="24" height="14" rx="2" fill="#3a332e" stroke="#14110f" strokeWidth="1.6" />
            <rect x={state.doorLocked ? 14 : 4} y="4" width="12" height="6" rx="1.5" fill={state.doorLocked ? "#c9a66b" : "#6c625a"} />
          </g>

          {/* Gagang pintu kuningan berkarat yang berderit ditarik */}
          <g transform={`translate(${HANDLE_POS.x - DOOR_POS.x}, ${HANDLE_POS.y - DOOR_POS.y})`}>
            <rect x="-8" y="-22" width="16" height="48" rx="4" fill="#3d3228" stroke="#16110e" strokeWidth="2" />
            <circle cx="0" cy="-10" r="3" fill="#231c17" />
            <circle cx="0" cy="14" r="3.5" fill="#17120e" />
            <g transform={`rotate(${handleAngleDeg.toFixed(2)})`}>
              <rect
                x="-34"
                y="-5"
                width="40"
                height="10"
                rx="4.5"
                fill={state.handlePull > 0.2 ? "#c29456" : "#876942"}
                stroke="#2c2015"
                strokeWidth="2"
              />
              <circle cx="0" cy="0" r="7" fill="#9a774a" stroke="#2a1e13" strokeWidth="2" />
            </g>
            {state.handlePull > 0.2 && (
              <circle cx="-16" cy="4" r={18 + state.handlePull * 16} fill="none" stroke="rgba(255, 214, 152, 0.45)" strokeWidth="2.5" opacity={(state.handlePull * 0.72).toFixed(3)} />
            )}
          </g>
        </g>

        {/* Riak akustik ketukan pelan di kaca pintu belakang (Bagian 2 beat 7) */}
        {state.knockPulse > 0.04 && (
          <g>
            <circle cx={DOOR_POS.x + 82} cy={DOOR_POS.y + 132} r={18 + (1 - state.knockPulse) * 44} fill="none" stroke="rgba(220, 238, 255, 0.65)" strokeWidth="3" opacity={(state.knockPulse * 0.78).toFixed(3)} />
            <circle cx={DOOR_POS.x + 82} cy={DOOR_POS.y + 132} r={34 + (1 - state.knockPulse) * 68} fill="none" stroke="rgba(186, 220, 246, 0.45)" strokeWidth="2" opacity={(state.knockPulse * 0.56).toFixed(3)} />
          </g>
        )}
      </g>

      {/* 2. LEMARI KAYU & BUKU CATATAN DESA (tertutup Bag.1, terbuka Bag.2-3 + pita Bag.3) */}
      <g>
        <ellipse cx={CABINET_POS.x + CABINET_POS.w / 2} cy={CABINET_POS.y + 148} rx="164" ry="182" fill="url(#cabinetLampGlow)" />
        <rect x={CABINET_POS.x} y={CABINET_POS.y} width={CABINET_POS.w} height={CABINET_POS.h} rx="5" fill="#261b14" stroke="#120c08" strokeWidth="3.5" />
        <rect x={CABINET_POS.x - 8} y={CABINET_POS.y - 10} width={CABINET_POS.w + 16} height="16" rx="3" fill="#34251b" />
        <rect x={CABINET_POS.x + 12} y={CABINET_POS.y + 18} width={CABINET_POS.w - 24} height="86" fill="#18110c" />
        <rect x={CABINET_POS.x + 12} y={CABINET_POS.y + 114} width={CABINET_POS.w - 24} height="112" fill="#1b130e" />
        <rect x={CABINET_POS.x + 12} y={CABINET_POS.y + 236} width={CABINET_POS.w - 24} height="68" fill="#2e2118" stroke="#140e0a" strokeWidth="2" />
        <circle cx={CABINET_POS.x + CABINET_POS.w / 2} cy={CABINET_POS.y + 270} r="5.5" fill="#8b6f47" />

        {CABINET_BOOKS.map(([dx, bh, bw, col], i) => (
          <rect key={i} x={CABINET_POS.x + dx} y={CABINET_POS.y + 104 - bh} width={bw} height={bh} rx="1.5" fill={col} stroke="#120c08" strokeWidth="1.5" />
        ))}

        {/* BUKU CATATAN DESA di rak tengah (membuka halus sesuai state.bookOpen) */}
        <g transform={`translate(${BOOK_POS.cx}, ${BOOK_POS.cy})`}>
          {state.bookOpen < 0.08 ? (
            <g>
              <rect x="-46" y="-22" width="92" height="46" rx="4" fill="#3d2719" stroke="#180f0a" strokeWidth="2.5" />
              <line x1="-34" y1="-22" x2="-34" y2="24" stroke="#5b3d28" strokeWidth="3" />
              <rect x="-18" y="-8" width="46" height="10" rx="2" fill="#9a825c" opacity="0.65" />
            </g>
          ) : (
            <g transform={`scale(${(0.62 + 0.38 * state.bookOpen).toFixed(3)}, 1)`}>
              <rect x="-74" y="-32" width="148" height="66" rx="4" fill="#3b2619" stroke="#180f0a" strokeWidth="2.5" />
              <path
                d="M-66,-28 Q-34,-35 0,-26 Q34,-35 66,-28 L66,26 Q34,20 0,28 Q-34,20 -66,26 Z"
                fill={mixRgba([196, 178, 144], [244, 226, 186], state.cabinetGlow * 0.7 + mem * 0.3, 0.96)}
                stroke="#7d6746"
                strokeWidth="1.6"
              />
              <line x1="0" y1="-26" x2="0" y2="28" stroke="#6c563a" strokeWidth="2.2" />
              {[-16, -8, 0, 8, 16].map((ly, i) => (
                <React.Fragment key={i}>
                  <line x1="-54" y1={ly} x2={-12 - (i % 2) * 9} y2={ly} stroke="#4e3b28" strokeWidth="2" opacity="0.72" />
                  <line x1="12" y1={ly} x2={54 - (i % 3) * 8} y2={ly} stroke="#4e3b28" strokeWidth="2" opacity="0.68" />
                </React.Fragment>
              ))}
              <circle cx="-34" cy="10" r="8" fill="none" stroke="#5c4630" strokeWidth="1.5" opacity="0.6" />
              {/* PITA MERAH tersimpan rapi di dalam buku catatan (Bagian 3 beat 7-10) */}
              {state.ribbonInBook > 0.02 && (
                <g opacity={clamp01(state.ribbonInBook).toFixed(3)}>
                  <path d="M16,-20 C28,-16 40,-8 46,14 C48,24 42,34 36,44 L27,40 C32,30 36,20 33,10 C29,-2 20,-8 12,-12 Z" fill="#b83438" stroke="#6b1b1e" strokeWidth="1.4" />
                  <path d="M12,-12 C4,-24 22,-26 24,-14 C34,-24 44,-12 30,-6 Z" fill="#d44d50" stroke="#6b1b1e" strokeWidth="1.3" />
                  <circle cx="22" cy="-11" r="4.2" fill="#e26a6d" />
                </g>
              )}
            </g>
          )}
        </g>
      </g>

      {/* 3. GENANGAN & JEJAK AIR DINGIN DI TANAH DAN LANTAI TERAS */}
      <g>
        <ellipse
          cx={TERRACE_BUCKET_POS.x + 4}
          cy={TERRACE_BUCKET_POS.y + 42}
          rx={78}
          ry={20}
          fill="rgba(22, 46, 64, 0.68)"
          opacity={state.bucketOpacity > 0.2 && state.bucketX < 360 ? 0.85 : 0.35}
        />
        <ellipse cx={WELL_POS.cx} cy={1256} rx={178} ry={34} fill={mixRgba([16, 36, 48], [64, 92, 108], dawn * 0.6, 0.72)} />
        <ellipse cx={WELL_POS.cx - 18} cy={1258} rx={116} ry={16} fill={mixRgba([92, 152, 186], [238, 198, 152], dawn * 0.75, 0.24)} />
        {state.waterTrailProgress > 0.02 && (
          <g>
            <path
              d={`M${WELL_POS.cx - 26},1188 Q${WELL_POS.cx - 32},${1188 + trailLen * 0.45} ${WELL_POS.cx - 44},${1188 + trailLen} Q${WELL_POS.cx - 8},${1206 + trailLen} ${WELL_POS.cx + 28},${1188 + trailLen} Q${WELL_POS.cx + 20},${1188 + trailLen * 0.48} ${WELL_POS.cx + 18},1188 Z`}
              fill="url(#waterTrailGrad)"
            />
            <path d={`M${WELL_POS.cx - 8},1204 L${WELL_POS.cx - 14},${1184 + trailLen * 0.92}`} stroke="rgba(196, 236, 255, 0.48)" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx={WELL_POS.cx - 8} cy={1188 + trailLen} rx={38} ry={12} fill="rgba(124, 194, 224, 0.38)" />
          </g>
        )}
      </g>

      {/* 4. TIANG KAYU, ATAP SENG MIRING & KATROL BESI BERKARAT DI ATAS SUMUR */}
      <g>
        <rect x="404" y="544" width="28" height="496" fill="url(#timberGrad)" stroke="#120d0a" strokeWidth="2.5" />
        <rect x="664" y="544" width="28" height="496" fill="url(#timberGrad)" stroke="#120d0a" strokeWidth="2.5" />
        <rect x="386" y="556" width="324" height="28" rx="3" fill="#2d221b" stroke="#120d0a" strokeWidth="2.5" />
        <polygon points="432,584 468,584 432,626" fill="#261d17" stroke="#120d0a" strokeWidth="2" />
        <polygon points="664,584 628,584 664,626" fill="#261d17" stroke="#120d0a" strokeWidth="2" />

        {/* Atap seng miring di atas sumur */}
        <polygon points="348,554 552,472 764,548 756,568 552,498 354,572" fill="url(#wellCanopyGrad)" stroke="#0e1419" strokeWidth="3" />
        {WELL_CANOPY_RIBS.map((rx, i) => {
          const topY = 478 + Math.abs(rx - 552) * 0.36;
          return <line key={i} x1={rx} y1={topY} x2={rx} y2={topY + 20} stroke="#0c1217" strokeWidth="2.5" opacity="0.72" />;
        })}
        <ellipse cx="446" cy="526" rx="34" ry="8" fill="#5b3421" opacity="0.46" transform="rotate(-19 446 526)" />
        <ellipse cx="662" cy="524" rx="38" ry="8" fill="#522f1f" opacity="0.44" transform="rotate(18 662 524)" />

        {/* KATROL BESI BERKARAT + ENGKOL */}
        <g>
          <rect x={PULLEY_POS.cx - 10} y="576" width="20" height="44" rx="4" fill="#3a2a23" stroke="#140e0b" strokeWidth="2.5" />
          <circle cx={PULLEY_POS.cx} cy={PULLEY_POS.cy} r={PULLEY_POS.r + 3} fill="none" stroke="#8a7456" strokeWidth="7" strokeDasharray="10 6" strokeDashoffset={ropeDashOffset} />
          <g transform={`rotate(${state.pulleyAngle.toFixed(2)} ${PULLEY_POS.cx} ${PULLEY_POS.cy})`}>
            <circle cx={PULLEY_POS.cx} cy={PULLEY_POS.cy} r={PULLEY_POS.r} fill="none" stroke="url(#rustIronGrad)" strokeWidth="12" />
            <circle cx={PULLEY_POS.cx} cy={PULLEY_POS.cy} r={PULLEY_POS.r - 6} fill="none" stroke="#241915" strokeWidth="2.5" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <line
                key={deg}
                x1={PULLEY_POS.cx}
                y1={PULLEY_POS.cy}
                x2={PULLEY_POS.cx + Math.cos((deg * Math.PI) / 180) * (PULLEY_POS.r - 6)}
                y2={PULLEY_POS.cy + Math.sin((deg * Math.PI) / 180) * (PULLEY_POS.r - 6)}
                stroke="#4f3629"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
            ))}
            <circle cx={PULLEY_POS.cx} cy={PULLEY_POS.cy} r="10" fill="#6d4732" stroke="#1b120e" strokeWidth="2.5" />
          </g>
          <line x1={PULLEY_POS.cx + 10} y1={PULLEY_POS.cy} x2={PULLEY_POS.cx + 68} y2={PULLEY_POS.cy} stroke="#5a3b2c" strokeWidth="8" strokeLinecap="round" />
          <line x1={PULLEY_POS.cx + 68} y1={PULLEY_POS.cy} x2={crankX.toFixed(1)} y2={crankY.toFixed(1)} stroke="#6e4835" strokeWidth="7.5" strokeLinecap="round" />
          <circle cx={crankX.toFixed(1)} cy={crankY.toFixed(1)} r="8" fill="#8b5d42" stroke="#221611" strokeWidth="2.4" />

          {state.pulleyCreak > 0.08 && (
            <g opacity={(state.pulleyCreak * 0.72).toFixed(3)}>
              <path d={`M${PULLEY_POS.cx - 58},${PULLEY_POS.cy - 28} Q${PULLEY_POS.cx - 72},${PULLEY_POS.cy} ${PULLEY_POS.cx - 58},${PULLEY_POS.cy + 28}`} fill="none" stroke="rgba(226, 206, 178, 0.56)" strokeWidth="2.4" strokeLinecap="round" />
              <path d={`M${PULLEY_POS.cx + 96},${PULLEY_POS.cy - 24} Q${PULLEY_POS.cx + 112},${PULLEY_POS.cy} ${PULLEY_POS.cx + 96},${PULLEY_POS.cy + 24}`} fill="none" stroke="rgba(226, 206, 178, 0.52)" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          )}
        </g>
      </g>

      {/* 5. SUMUR BATU BERLUMUT — BIBIR BELAKANG & LUBANG DALAM */}
      <g>
        <ellipse cx={WELL_POS.cx} cy={WELL_POS.rimY} rx={WELL_POS.outerRx} ry={WELL_POS.rimRy + 8} fill="#2d3b3a" stroke="#121a1b" strokeWidth="3.5" />
        <ellipse cx={WELL_POS.cx} cy={WELL_POS.rimY + 2} rx={WELL_POS.innerRx} ry={WELL_POS.rimRy - 6} fill="url(#wellInteriorGrad)" />
        <ellipse cx={WELL_POS.cx} cy={WELL_POS.rimY + 14} rx={56 + Math.sin(t * 2.1) * 6} ry={9} fill="none" stroke={mixRgba([92, 148, 178], [220, 192, 152], dawn * 0.7, 0.24)} strokeWidth="2" />
      </g>

      {/* 6. TALI TAMBANG BASAH VERTIKAL & EMBER NAIK TERKLIP */}
      <g>
        <path
          d={`M${PULLEY_POS.cx},${PULLEY_POS.cy + PULLEY_POS.r} Q${slackBowX.toFixed(1)},${slackBowY.toFixed(1)} ${verticalRopeEndX.toFixed(1)},${verticalRopeEndY.toFixed(1)}`}
          fill="none"
          stroke="#6b563c"
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <path
          d={`M${PULLEY_POS.cx},${PULLEY_POS.cy + PULLEY_POS.r} Q${slackBowX.toFixed(1)},${slackBowY.toFixed(1)} ${verticalRopeEndX.toFixed(1)},${verticalRopeEndY.toFixed(1)}`}
          fill="none"
          stroke="#a28862"
          strokeWidth="4.5"
          strokeDasharray="8 8"
          strokeDashoffset={ropeDashOffset}
          strokeLinecap="round"
        />
        <path
          d={`M${PULLEY_POS.cx - 2},${PULLEY_POS.cy + PULLEY_POS.r + 12} Q${(slackBowX - 2).toFixed(1)},${slackBowY.toFixed(1)} ${(verticalRopeEndX - 2).toFixed(1)},${(verticalRopeEndY - 12).toFixed(1)}`}
          fill="none"
          stroke="rgba(198, 232, 248, 0.36)"
          strokeWidth="1.8"
        />
      </g>

      {state.bucketClipInWell && state.bucketOpacity > 0.02 && (
        <g clipPath="url(#wellShaftClip)">
          {renderBucket(state.bucketX, state.bucketY, state.bucketTilt, state.bucketWaterLevel, state.ribbonOnBucket, state.bucketOpacity, false)}
        </g>
      )}

      {/* 7. DINDING DEPAN SUMUR BATU BERLUMUT + BATU RETAK */}
      <g>
        <path
          d={`M${WELL_POS.cx - WELL_POS.outerRx},${WELL_POS.rimY} L${WELL_POS.cx - WELL_POS.outerRx + 4},1238 Q${WELL_POS.cx},1274 ${WELL_POS.cx + WELL_POS.outerRx - 4},1238 L${WELL_POS.cx + WELL_POS.outerRx},${WELL_POS.rimY} Q${WELL_POS.cx},${WELL_POS.rimY + 46} ${WELL_POS.cx - WELL_POS.outerRx},${WELL_POS.rimY} Z`}
          fill="#1b2526"
          stroke="#0d1415"
          strokeWidth="3.5"
        />
        {WELL_STONES.map(([sx, sy, sw, sh, shade, moss], i) => (
          <g key={i}>
            <rect x={sx} y={sy} width={sw} height={sh} rx="6" fill={shade} stroke="#121a1b" strokeWidth="2.4" />
            <rect x={sx + 4} y={sy + 3} width={sw - 8} height={6} rx="3" fill={mixRgba([96, 122, 126], [156, 152, 138], dawn * 0.6, 0.22)} />
            {moss > 0.55 && <ellipse cx={sx + sw * 0.5} cy={sy + sh * 0.72} rx={sw * 0.36} ry={sh * 0.24} fill="#224a32" opacity={(moss * 0.65).toFixed(2)} />}
          </g>
        ))}
        <path
          d={`M${WELL_POS.cx - WELL_POS.outerRx},${WELL_POS.rimY} Q${WELL_POS.cx},${WELL_POS.rimY + 52} ${WELL_POS.cx + WELL_POS.outerRx},${WELL_POS.rimY} L${WELL_POS.cx + WELL_POS.outerRx - 4},${WELL_POS.rimY + 26} Q${WELL_POS.cx},${WELL_POS.rimY + 76} ${WELL_POS.cx - WELL_POS.outerRx + 4},${WELL_POS.rimY + 26} Z`}
          fill="#354443"
          stroke="#121a1b"
          strokeWidth="3"
        />
        {WELL_MOSS_PATCHES.map(([mx, my, rx, ry, rot, shade], i) => (
          <ellipse key={i} cx={mx} cy={my} rx={rx} ry={ry} fill={shade} opacity="0.82" transform={`rotate(${rot} ${mx} ${my})`} />
        ))}

        {/* Retakan & serpihan batu bibir sumur runtuh (Bagian 2 beat 6) */}
        <g opacity={(0.45 + 0.55 * state.crackedRimEmphasis).toFixed(3)}>
          <path d="M498,1044 L512,1066 L504,1094 L522,1124" fill="none" stroke="#0b1012" strokeWidth={3.2 + state.crackedRimEmphasis * 2} strokeLinecap="round" />
          <path d="M512,1066 L536,1076 L544,1098" fill="none" stroke="#0b1012" strokeWidth={2.4 + state.crackedRimEmphasis * 1.4} strokeLinecap="round" />
          <polygon points="484,1046 502,1054 494,1066 478,1058" fill="#131b1c" />
          <polygon points="476,1252 494,1246 502,1260 482,1264" fill="#2c3738" stroke="#111718" strokeWidth="1.5" />
          <polygon points="512,1262 526,1256 534,1266 518,1270" fill="#242f30" stroke="#111718" strokeWidth="1.5" />
        </g>
      </g>

      {/* 8. TALI TAMBANG MEMANJANG DARI LUBANG SUMUR KE TERAS */}
      {state.ropeToTerrace > 0.02 && (
        <g opacity={clamp01(state.ropeToTerrace).toFixed(3)}>
          <path
            d={`M${WELL_POS.cx - 14},${WELL_POS.rimY + 6} Q${terraceRopeCtrlX},${terraceRopeCtrlY} ${TERRACE_BUCKET_POS.x + 18},${TERRACE_BUCKET_POS.y - 54}`}
            fill="none"
            stroke="#6a543a"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d={`M${WELL_POS.cx - 14},${WELL_POS.rimY + 6} Q${terraceRopeCtrlX},${terraceRopeCtrlY} ${TERRACE_BUCKET_POS.x + 18},${TERRACE_BUCKET_POS.y - 54}`}
            fill="none"
            stroke="#a98e67"
            strokeWidth="4.2"
            strokeDasharray="9 8"
            strokeDashoffset={ropeDashOffset}
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 9. TANAMAN HALAMAN (Segar berkilau disiram di Bagian 3) */}
      <g transform={`translate(${PLANTS_POS.cx}, ${PLANTS_POS.baseY})`}>
        <ellipse cx="0" cy="18" rx="112" ry="26" fill={mixRgba([20, 24, 22], [30, 44, 34], state.plantHydration, 0.94)} />
        <ellipse cx="0" cy="16" rx="94" ry="18" fill="rgba(16, 40, 48, 0.52)" opacity={(state.plantHydration * 0.85).toFixed(2)} />
        {YARD_PLANT_LEAVES.map(([dx, dy, len, w, ang, shade], i) => {
          const sway = Math.sin(t * 1.45 + i * 0.7) * 3.5;
          const perk = state.plantHydration * 6;
          return (
            <g key={i} transform={`translate(${dx}, ${dy}) rotate(${(ang + sway - perk * (ang < -90 ? -0.4 : 0.4)).toFixed(2)})`}>
              <path
                d={`M0,0 Q${len * 0.46},${-w} ${len},0 Q${len * 0.46},${w * 0.85} 0,0 Z`}
                fill={state.plantHydration > 0.35 ? mixRgba([34, 72, 48], [62, 126, 78], state.plantHydration * 0.75, 0.96) : shade}
                stroke="#102218"
                strokeWidth="1.8"
              />
              <line x1="6" y1="0" x2={len * 0.86} y2="0" stroke="#538f64" strokeWidth="1.4" opacity={(0.25 + state.plantHydration * 0.45).toFixed(2)} />
            </g>
          );
        })}
        {[
          [-38, -68],
          [14, -76],
          [52, -52],
          [-8, -46],
        ].map(([fx, fy], i) => (
          <g key={i} transform={`translate(${fx}, ${fy})`}>
            <circle cx="0" cy="0" r={4.2 + state.plantHydration * 2.2} fill={mixRgba([164, 178, 170], [252, 248, 232], state.plantHydration, 0.92)} />
            {state.plantHydration > 0.4 && (
              <circle cx="0" cy="0" r={10 + Math.sin(t * 4.2 + i) * 3} fill={`rgba(255, 240, 200, ${(0.28 * state.plantHydration).toFixed(3)})`} />
            )}
          </g>
        ))}
        {state.plantHydration > 0.3 &&
          [
            [-46, -42],
            [-14, -64],
            [24, -56],
            [48, -32],
            [4, -28],
            [-28, -22],
          ].map(([gx, gy], i) => {
            const glint = 0.45 + 0.55 * Math.sin(t * 4.6 + i * 1.3);
            return <circle key={i} cx={gx} cy={gy} r={2.8 + glint * 1.4} fill="#eefaff" opacity={(state.plantHydration * glint * 0.85).toFixed(3)} />;
          })}
      </g>

      {/* 10. EMBER TIMBA KALENG + PITA MERAH & ALIRAN AIR TUMPAH / SIRAM */}
      {state.memoryBucketGhost > 0.02 &&
        renderBucket(WELL_POS.cx + 4, WELL_POS.rimY - 76 + Math.sin(t * 1.6) * 4, -4, 0.95, 1, state.memoryBucketGhost * 0.82, true)}

      {!state.bucketClipInWell &&
        state.bucketOpacity > 0.02 &&
        renderBucket(state.bucketX, state.bucketY, state.bucketTilt, state.bucketWaterLevel, state.ribbonOnBucket, state.bucketOpacity, false)}

      {/* Aliran air dingin tumpah membentuk jejak (Bagian 1 beat 10) */}
      {state.pourType === "trail" && state.pourStrength > 0.02 && (
        <g opacity={clamp01(state.pourStrength).toFixed(3)}>
          <path d={`M${state.bucketX - 36},${state.bucketY - 12} Q${state.bucketX - 64},${state.bucketY + 112} ${WELL_POS.cx - 12},1204`} fill="none" stroke="url(#pourStreamGrad)" strokeWidth="12" strokeLinecap="round" />
          <path
            d={`M${state.bucketX - 36},${state.bucketY - 12} Q${state.bucketX - 62},${state.bucketY + 112} ${WELL_POS.cx - 12},1204`}
            fill="none"
            stroke="#eefaff"
            strokeWidth="3.5"
            strokeDasharray="16 12"
            strokeDashoffset={-(t * 180) % 28}
            strokeLinecap="round"
          />
          <ellipse cx={WELL_POS.cx - 12} cy={1206} rx={18 + Math.sin(t * 12) * 5} ry={6} fill="rgba(206, 240, 255, 0.56)" />
        </g>
      )}

      {/* Aliran air jernih disiramkan ke tanaman halaman (Bagian 3 beat 8) */}
      {state.pourType === "plants" && state.pourStrength > 0.02 && (
        <g opacity={clamp01(state.pourStrength).toFixed(3)}>
          <path d={`M${state.bucketX + 38},${state.bucketY - 8} Q${state.bucketX + 76},${state.bucketY + 56} ${PLANTS_POS.cx - 4},${PLANTS_POS.baseY - 36}`} fill="none" stroke="url(#pourStreamGrad)" strokeWidth="11" strokeLinecap="round" />
          <path
            d={`M${state.bucketX + 38},${state.bucketY - 8} Q${state.bucketX + 74},${state.bucketY + 56} ${PLANTS_POS.cx - 4},${PLANTS_POS.baseY - 36}`}
            fill="none"
            stroke="#fffaf0"
            strokeWidth="3.2"
            strokeDasharray="14 10"
            strokeDashoffset={-(t * 165) % 24}
            strokeLinecap="round"
          />
          {[0, 1, 2, 3, 4].map((k) => {
            const p = (t * 2.2 + k * 0.2) % 1;
            const sx = PLANTS_POS.cx - 10 + (k - 2) * 16 * p;
            const sy = PLANTS_POS.baseY - 38 - Math.sin(p * Math.PI) * 24 + p * 18;
            return <circle key={k} cx={sx.toFixed(1)} cy={sy.toFixed(1)} r={3.2 * (1 - p * 0.5)} fill="#eef9ff" opacity={(1 - p).toFixed(2)} />;
          })}
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 4: SOROT SENTER, LAMPU TERAS KUNING, KABUT DINGIN, TETESAN ATAP, PANTULAN
// ============================================================================
const Layer4Atmosphere: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const mem = state.warmMemory;
  const lamp = state.lampPower;
  const flash = state.flashlightPower;

  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <linearGradient id="porchLampCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={`rgba(255, 212, 122, ${(0.34 * lamp).toFixed(3)})`} />
          <stop offset="56%" stopColor={`rgba(238, 172, 78, ${(0.13 * lamp).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(238, 172, 78, 0)" />
        </linearGradient>
        <radialGradient id="porchHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(255, 224, 146, ${(0.56 * lamp).toFixed(3)})`} />
          <stop offset="42%" stopColor={`rgba(240, 176, 82, ${(0.18 * lamp).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(240, 176, 82, 0)" />
        </radialGradient>
        <linearGradient id="flashlightCone" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={`rgba(218, 240, 255, ${(0.34 * flash).toFixed(3)})`} />
          <stop offset="68%" stopColor={`rgba(186, 224, 252, ${(0.16 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(164, 210, 245, 0)" />
        </linearGradient>
        <radialGradient id="flashlightSpot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(236, 248, 255, ${(0.38 * flash).toFixed(3)})`} />
          <stop offset="52%" stopColor={`rgba(176, 220, 250, ${(0.15 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(160, 210, 246, 0)" />
        </radialGradient>
        <radialGradient id="coldMistGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={mixRgba([164, 206, 228], [248, 216, 176], dawn * 0.8 + mem * 0.35, 0.32)} />
          <stop offset="65%" stopColor={mixRgba([112, 158, 186], [224, 178, 134], dawn * 0.8 + mem * 0.35, 0.12)} />
          <stop offset="100%" stopColor="rgba(20, 36, 48, 0)" />
        </radialGradient>
      </defs>

      {/* Kerucut cahaya lampu teras kuning berkedip */}
      {lamp > 0.05 && (
        <g>
          <circle cx={LAMP_POS.cx} cy={LAMP_POS.bulbY + 4} r="136" fill="url(#porchHalo)" />
          <polygon
            points={`${LAMP_POS.cx - 24},${LAMP_POS.bulbY} ${LAMP_POS.cx + 24},${LAMP_POS.bulbY} ${LAMP_POS.cx + 258},1336 ${LAMP_POS.cx - 246},1336`}
            fill="url(#porchLampCone)"
          />
        </g>
      )}

      {/* Sorot senter genggam menyapu tali tambang & ember (Bagian 1 beat 7-10) */}
      {flash > 0.03 && (
        <g>
          <polygon
            points={`496,1780 584,1780 ${(state.flashlightX + 148).toFixed(1)},${(state.flashlightY - 120).toFixed(1)} ${(state.flashlightX - 148).toFixed(1)},${(state.flashlightY - 120).toFixed(1)}`}
            fill="url(#flashlightCone)"
          />
          <ellipse cx={state.flashlightX.toFixed(1)} cy={state.flashlightY.toFixed(1)} rx="168" ry="136" fill="url(#flashlightSpot)" />
        </g>
      )}

      {/* Tetesan air jatuh dari tepi atap seng + riak kecil di genangan */}
      {ROOF_DRIPS.map(([dx, topY, botY, period, phase], i) => {
        const prog = ((t + phase) % period) / period;
        const dropY = topY + prog * prog * (botY - topY);
        const splashEnv = prog > 0.88 ? (prog - 0.88) / 0.12 : 0;
        return (
          <g key={i}>
            {prog <= 0.9 && (
              <ellipse cx={dx} cy={dropY.toFixed(1)} rx="2.2" ry={5.5 + prog * 4} fill={mixRgba([192, 232, 250], [255, 226, 184], dawn * 0.7, 0.56)} />
            )}
            {splashEnv > 0.02 && (
              <ellipse
                cx={dx}
                cy={botY}
                rx={(6 + splashEnv * 18).toFixed(1)}
                ry={(2.5 + splashEnv * 5.5).toFixed(1)}
                fill="none"
                stroke={mixRgba([176, 222, 246], [255, 222, 178], dawn * 0.7, (1 - splashEnv) * 0.48)}
                strokeWidth="1.6"
              />
            )}
          </g>
        );
      })}

      {/* Pantulan cahaya berdenyut di genangan & jejak air */}
      <g>
        <ellipse
          cx={WELL_POS.cx - 8}
          cy={1258}
          rx={92 + Math.sin(t * 2.3) * 8}
          ry={12}
          fill={mixRgba([164, 216, 242], [255, 212, 152], dawn * 0.75 + lamp * 0.2, 0.16 + 0.08 * Math.sin(t * 2.8))}
        />
        {state.waterTrailProgress > 0.2 && (
          <ellipse
            cx={WELL_POS.cx - 10}
            cy={1188 + 396 * state.waterTrailProgress * 0.65}
            rx={22}
            ry={48}
            fill={mixRgba([188, 234, 255], [255, 218, 166], dawn * 0.5, 0.18 + 0.08 * Math.cos(t * 3.4))}
          />
        )}
      </g>

      {/* Lapisan kabut dingin melayang di halaman & sekitar sumur */}
      {COLD_MIST_CLOUDS.map(([cx, baseY, rx, ry, driftX, riseY, phase, baseOp], i) => {
        const mx = cx + Math.sin(t * 0.34 + phase) * driftX;
        const my = baseY + Math.cos(t * 0.28 + phase * 1.2) * riseY;
        const op = baseOp * (0.35 + 0.85 * state.mistDensity);
        return <ellipse key={i} cx={mx.toFixed(1)} cy={my.toFixed(1)} rx={rx} ry={ry} fill="url(#coldMistGrad)" opacity={clamp01(op).toFixed(3)} />;
      })}

      {/* Partikel embun & kabut dingin melayang */}
      {FLOATING_MOTES.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const mx = x + Math.sin(t * 0.48 + phase) * dx;
        const my = y + Math.cos(t * 0.4 + phase * 1.1) * dy;
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.9 + phase * 2.1);
        const op = baseOp * pulse * (0.55 + 0.55 * state.mistDensity + 0.35 * dawn);
        return <circle key={i} cx={mx.toFixed(1)} cy={my.toFixed(1)} r={r} fill={mixRgba([196, 234, 252], [255, 224, 174], clamp01(dawn * 0.85 + mem * 0.55), op)} />;
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 5 (FOREGROUND BURAM): DAUN/RANTING DEKAT + TETES AIR DI LENSA KAMERA
// ============================================================================
const Layer5Foreground: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const swayL = Math.sin(t * 0.9) * 8;
  const swayR = Math.cos(t * 0.82) * 9;
  const leafDark = mixRgba([5, 11, 12], [18, 28, 24], dawn * 0.8, 0.94);

  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <g transform={`translate(${swayL.toFixed(1)}, 0)`} fill={leafDark}>
        <path d="M-160,80 Q32,148 168,246" fill="none" stroke="#060c0d" strokeWidth="14" strokeLinecap="round" />
        <ellipse cx="44" cy="146" rx="74" ry="26" transform="rotate(26 44 146)" />
        <ellipse cx="118" cy="212" rx="68" ry="22" transform="rotate(38 118 212)" />
        <ellipse cx="16" cy="224" rx="62" ry="24" transform="rotate(-12 16 224)" />
      </g>
      <g transform={`translate(${swayR.toFixed(1)}, 0)`} fill={leafDark}>
        <path d="M1240,120 Q1048,186 924,284" fill="none" stroke="#060c0d" strokeWidth="14" strokeLinecap="round" />
        <ellipse cx="1046" cy="184" rx="78" ry="26" transform="rotate(-24 1046 184)" />
        <ellipse cx="964" cy="248" rx="68" ry="22" transform="rotate(-38 964 248)" />
        <ellipse cx="1062" cy="274" rx="64" ry="24" transform="rotate(14 1062 274)" />
      </g>
      <g transform={`translate(${(swayL * 0.7).toFixed(1)}, 0)`} fill={leafDark}>
        <ellipse cx="-16" cy="1668" rx="112" ry="38" transform="rotate(-28 -16 1668)" />
        <ellipse cx="48" cy="1794" rx="124" ry="42" transform="rotate(-18 48 1794)" />
      </g>
      <g transform={`translate(${(swayR * 0.7).toFixed(1)}, 0)`} fill={leafDark}>
        <ellipse cx="1096" cy="1682" rx="112" ry="38" transform="rotate(26 1096 1682)" />
        <ellipse cx="1032" cy="1806" rx="122" ry="42" transform="rotate(16 1032 1806)" />
      </g>

      {/* Tetesan air embun buram menempel di lensa kamera */}
      <g>
        {LENS_WATER_DROPS.map(([x, y, rx, ry, rot, baseOp], i) => {
          const dropOp = baseOp * (0.72 + 0.42 * state.mistDensity);
          return (
            <g key={i} transform={`translate(${x}, ${y}) rotate(${rot})`} opacity={clamp01(dropOp).toFixed(3)}>
              <ellipse
                cx="0"
                cy="0"
                rx={rx}
                ry={ry}
                fill={mixRgba([176, 220, 244], [255, 224, 184], dawn * 0.7, 0.34)}
                stroke={mixRgba([218, 242, 255], [255, 236, 206], dawn * 0.7, 0.56)}
                strokeWidth="2"
              />
              <ellipse cx={-rx * 0.28} cy={-ry * 0.32} rx={rx * 0.26} ry={ry * 0.22} fill="#ffffff" opacity="0.65" />
            </g>
          );
        })}
      </g>

      {/* Partikel bokeh embun & kabut sangat dekat lensa kamera */}
      {FORE_BOKEH.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const bx = x + Math.sin(t * 0.5 + phase) * dx;
        const by = y + Math.cos(t * 0.42 + phase * 1.2) * dy;
        const op = baseOp * (0.65 + 0.5 * state.mistDensity);
        return <circle key={i} cx={bx.toFixed(1)} cy={by.toFixed(1)} r={r} fill={mixRgba([198, 234, 252], [255, 222, 180], dawn * 0.75, op)} />;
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
// KOMPONEN UTAMA: Cerita #23 TIMBA SUMUR NAIK SENDIRI (Bagian 1, 2, 3)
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
      ? "Bagian 2 besok siang · ikuti Cerita Fiksi Malam"
      : part === 2
        ? "Bagian 3 malam ini · ikuti Cerita Fiksi Malam"
        : "Ikuti Cerita Fiksi Malam untuk cerita baru";

  const chillGlow =
    state.coldPulse *
    (0.08 + 0.05 * Math.sin(t * 2.4)) *
    (1 - state.warmMemory * 0.6) *
    (1 - state.dawnProgress * 0.9);

  return (
    <AbsoluteFill style={{ backgroundColor: "#04080f", overflow: "hidden" }}>
      {/* LAPIS 1: Langit malam berawan bulan pucat, siluet pohon & atap balai desa jauh, kabut tipis halaman */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.SKY)}>
        <Layer1SkyYard t={t} state={state} />
      </div>

      {/* LAPIS 2: Bangunan balai desa tua, teras belakang, dinding papan/kapur kusam, lampu teras kuning */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.HALL)}>
        <Layer2HallShell t={t} state={state} />
      </div>

      {/* LAPIS 3 (TAJAM): Sumur batu berlumut, katrol besi, tali tambang, ember+pita merah, pintu kaca, lemari+buku, tanaman, jejak air */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.WELL)}>
        <Layer3WellHero t={t} state={state} />
      </div>

      {/* LAPIS 4: Sorot senter genggam, lampu teras berkedip, kabut dingin & partikel melayang, tetesan atap, pantulan genangan */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.ATMOSPHERE)}>
        <Layer4Atmosphere t={t} state={state} />
      </div>

      {/* LAPIS 5 (foreground buram): Daun/ranting sangat dekat + tetes air di lensa kamera */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.FOREGROUND)}>
        <Layer5Foreground t={t} state={state} />
      </div>

      {/* Nuansa hangat samar kenangan kemarau Ibu Sari & fajar tenang akhir Bagian 3 */}
      {(state.warmMemory > 0.01 || state.dawnProgress > 0.01) && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 84% 72% at 50% 46%, rgba(255,204,132,${(0.14 * state.warmMemory + 0.18 * state.dawnProgress).toFixed(3)}) 0%, rgba(255,168,94,0) 78%)`,
          }}
        />
      )}

      {/* Nuansa dingin mencekam berdenyut saat katrol berputar & air dingin mengalir */}
      {chillGlow > 0.008 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 80% 68% at 50% 46%, rgba(146,214,242,0) 34%, rgba(92,164,204,${chillGlow.toFixed(3)}) 84%, rgba(154,218,244,${(chillGlow * 1.32).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Vignette sinematik mengarah ke sumur/katrol (50% 46%) + gradasi atas/bawah untuk caption */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse 74% 64% at 50% 46%, rgba(0,0,0,0) 36%, rgba(3,6,11,0.52) 78%, rgba(2,4,8,0.86) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(to bottom, rgba(2,5,9,0.44) 0%, rgba(2,5,9,0) 14%, rgba(2,5,9,0) 76%, rgba(2,5,9,0.82) 100%)",
        }}
      />

      {/* Dim selama layar judul & atmosfer gelap ketegangan */}
      <AbsoluteFill
        style={{
          backgroundColor: "#020408",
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
          TIMBA SUMUR
          <br />
          NAIK SENDIRI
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
