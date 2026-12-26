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
  FACTORY: { parallax: 0.36, scaleStart: 1.03, scaleEnd: 1.25, blur: 0.9 },
  MACHINE: { parallax: 0.64, scaleStart: 1.04, scaleEnd: 1.5, blur: 0 },
  ATMOSPHERE: { parallax: 1.0, scaleStart: 1.05, scaleEnd: 1.64, blur: 0.35 },
  FOREGROUND: { parallax: 1.48, scaleStart: 1.06, scaleEnd: 1.8, blur: 3.6 },
} as const;

// Titik fokus kamera diarahkan ke mesin pendingin ketiga di pusat ruang mesin (50% 48%)
const CAMERA_ORIGIN = "50% 48%";

// Koordinat kunci adegan konsisten antar-bagian (kanvas vertikal 1080x1920)
const MACHINE_POS = { cx: 540, cy: 960 } as const;
const VAT_POS = { x: 382, y: 786, w: 316, h: 138 } as const;
const PLUG_POS = { x: 326, y: 1236 } as const;
const SOCKET_POS = { x: 266, y: 1152 } as const;
const HOIST_POS = { cx: 540, railY: 468 } as const;
const LAMP_POS = { cx: 540, topY: 368, bulbY: 576 } as const;
const DESK_POS = { x: 842, y: 1112 } as const;
const BOOK_POS = { cx: 842, cy: 1036 } as const;
const DOOR_POS = { x: 146, y: 694, w: 158, h: 528 } as const;
const RIVER_ICE_POS = { cx: 342, cy: 1188 } as const;

// Bintang malam samar di langit tepi sungai: [x, y, r, baseOp, phase]
const NIGHT_STARS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [74, 118, 1.5, 0.4, 0.3],
  [184, 92, 1.3, 0.34, 1.7],
  [298, 156, 1.6, 0.42, 2.5],
  [426, 108, 1.2, 0.32, 0.8],
  [554, 144, 1.5, 0.36, 3.3],
  [672, 96, 1.7, 0.44, 2.0],
  [788, 148, 1.4, 0.34, 4.1],
  [924, 118, 1.5, 0.38, 1.2],
  [1018, 178, 1.3, 0.3, 3.7],
  [136, 232, 1.2, 0.28, 3.0],
  [372, 224, 1.3, 0.3, 0.6],
  [512, 204, 1.2, 0.28, 4.7],
  [648, 246, 1.3, 0.3, 2.3],
  [856, 238, 1.4, 0.32, 1.5],
  [978, 272, 1.2, 0.26, 4.3],
  [244, 306, 1.3, 0.25, 2.8],
  [728, 314, 1.3, 0.26, 0.9],
  [52, 278, 1.4, 0.3, 3.2],
  [596, 288, 1.2, 0.24, 1.1],
  [454, 286, 1.3, 0.26, 3.9],
];

// Awan malam melayang lambat di atas sungai: [cx, cy, rx, ry, driftSpeed, phase, opacity]
const NIGHT_CLOUDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [148, 206, 284, 58, 3.8, 0.3, 0.44],
  [512, 172, 340, 72, 3.2, 1.6, 0.48],
  [892, 236, 304, 62, 4.4, 2.9, 0.42],
  [272, 342, 356, 68, 5.0, 1.0, 0.4],
  [746, 366, 376, 74, 4.2, 3.5, 0.44],
  [118, 474, 316, 60, 5.6, 2.2, 0.34],
  [602, 468, 412, 78, 4.8, 4.0, 0.36],
  [964, 506, 330, 64, 5.3, 1.3, 0.32],
  [428, 594, 448, 70, 6.0, 2.6, 0.26],
];

// Siluet pepohonan gelap di seberang sungai: [x, baseY, h, spread, shade]
const DISTANT_TREES: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [36, 846, 128, 54, "#07111c"],
  [92, 848, 152, 66, "#091522"],
  [158, 845, 118, 52, "#07121e"],
  [234, 849, 140, 62, "#081421"],
  [308, 847, 112, 48, "#07101b"],
  [386, 850, 134, 58, "#091624"],
  [468, 848, 122, 54, "#07111d"],
  [552, 850, 146, 64, "#081422"],
  [634, 848, 116, 52, "#07121e"],
  [718, 849, 138, 60, "#091624"],
  [796, 847, 156, 68, "#081320"],
  [874, 848, 126, 56, "#07111c"],
  [952, 846, 144, 64, "#091523"],
  [1032, 848, 130, 58, "#07111c"],
];

// Garis riak air sungai gelap memantulkan bulan: [x, y, halfW, speed, phase, opacity]
const RIVER_RIPPLES: ReadonlyArray<
  readonly [number, number, number, number, number, number]
> = [
  [124, 878, 72, 0.62, 0.2, 0.22],
  [342, 886, 88, 0.68, 1.3, 0.24],
  [596, 882, 102, 0.64, 2.4, 0.26],
  [822, 892, 118, 0.72, 3.5, 0.34],
  [976, 888, 84, 0.66, 0.9, 0.24],
  [172, 926, 94, 0.74, 1.8, 0.24],
  [448, 934, 112, 0.78, 2.9, 0.26],
  [768, 938, 124, 0.76, 4.0, 0.36],
  [934, 946, 98, 0.8, 0.6, 0.26],
  [118, 984, 104, 0.82, 2.1, 0.24],
  [376, 992, 118, 0.86, 3.2, 0.26],
  [688, 998, 126, 0.84, 4.3, 0.3],
  [848, 1004, 134, 0.88, 1.1, 0.36],
  [214, 1054, 116, 0.9, 2.5, 0.24],
  [512, 1066, 132, 0.92, 3.7, 0.26],
  [808, 1072, 142, 0.94, 0.4, 0.34],
  [148, 1126, 124, 0.96, 1.7, 0.22],
  [432, 1142, 138, 0.98, 2.8, 0.24],
  [764, 1152, 146, 1.0, 4.2, 0.3],
  [264, 1212, 134, 1.02, 0.8, 0.22],
  [586, 1234, 142, 1.04, 2.2, 0.22],
  [838, 1248, 138, 1.06, 3.6, 0.26],
  [184, 1304, 136, 1.08, 1.5, 0.2],
  [496, 1332, 148, 1.1, 3.0, 0.18],
];

// Lapisan kabut tipis melayang di permukaan sungai: [cx, cy, rx, ry, drift, phase, opacity]
const RIVER_MIST_BANDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [180, 868, 280, 38, 18, 0.4, 0.24],
  [560, 882, 340, 44, -15, 1.7, 0.26],
  [920, 874, 290, 40, 20, 2.9, 0.24],
  [310, 956, 360, 48, 24, 0.9, 0.2],
  [760, 974, 380, 52, -22, 3.4, 0.22],
  [210, 1086, 320, 46, 26, 2.1, 0.18],
  [680, 1112, 390, 54, -18, 4.1, 0.18],
];

// Bata dinding pabrik es tua di sisi kiri & kanan (Lapis 2): [x, y, w, h, shade]
const FACTORY_BRICKS: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [-24, 512, 86, 34, "#1e2732"],
  [66, 512, 84, 34, "#242f3c"],
  [-8, 550, 82, 34, "#1a222c"],
  [78, 550, 80, 34, "#222c38"],
  [-20, 588, 88, 34, "#1d2630"],
  [72, 588, 84, 34, "#18202a"],
  [-12, 626, 84, 36, "#212b37"],
  [76, 626, 82, 36, "#1b242e"],
  [-24, 666, 90, 36, "#1a222b"],
  [70, 666, 78, 36, "#232d3a"],
  [932, 512, 84, 34, "#1f2833"],
  [1020, 512, 86, 34, "#25303d"],
  [948, 550, 80, 34, "#1a232d"],
  [1032, 550, 84, 34, "#222c38"],
  [936, 588, 86, 34, "#1d2631"],
  [1026, 588, 84, 34, "#182029"],
  [944, 626, 82, 36, "#202a36"],
  [1030, 626, 84, 36, "#1b232e"],
  [932, 666, 88, 36, "#19222c"],
  [1024, 666, 86, 36, "#222d39"],
  [946, 706, 82, 36, "#1c2530"],
  [1032, 706, 82, 36, "#171f28"],
  [934, 746, 86, 36, "#1f2935"],
  [1024, 746, 84, 36, "#1a232d"],
  [944, 786, 84, 36, "#1c2631"],
  [1032, 786, 84, 36, "#161e27"],
  [932, 826, 88, 38, "#1e2732"],
  [1024, 826, 86, 38, "#19222b"],
  [942, 868, 84, 38, "#1b242f"],
  [1030, 868, 84, 38, "#212b37"],
];

// Garis gelombang atap seng tua (Lapis 2): x positions
const ROOF_CORRUGATIONS: ReadonlyArray<number> = [
  40, 84, 128, 172, 216, 260, 304, 348, 392, 436, 480, 524, 568, 612, 656, 700, 744, 788,
  832, 876, 920, 964, 1008, 1052,
];

// Tumpukan es balok di teras pabrik dekat sungai (Lapis 2): [x, y, w, h]
const TERRACE_ICE_BLOCKS: ReadonlyArray<readonly [number, number, number, number]> = [
  [28, 1184, 78, 44],
  [110, 1188, 76, 42],
  [48, 1140, 74, 42],
  [986, 1178, 74, 42],
  [944, 1222, 82, 44],
];

// Paku keling badan baja Mesin Pendingin Ketiga (Lapis 3): [x, y]
const MACHINE_RIVETS: ReadonlyArray<readonly [number, number]> = [
  [324, 816],
  [324, 868],
  [324, 920],
  [324, 972],
  [324, 1024],
  [324, 1076],
  [324, 1128],
  [324, 1180],
  [756, 816],
  [756, 868],
  [756, 920],
  [756, 972],
  [756, 1024],
  [756, 1076],
  [756, 1128],
  [756, 1180],
  [364, 1196],
  [424, 1196],
  [484, 1196],
  [544, 1196],
  [604, 1196],
  [664, 1196],
  [724, 1196],
];

// Pipa pendingin tembaga & besi berembun beku di belakang Mesin Ketiga: [x, topY, botY, strokeW]
const COOLING_PIPES: ReadonlyArray<readonly [number, number, number, number]> = [
  [336, 486, 804, 14],
  [362, 502, 796, 10],
  [724, 496, 800, 12],
  [748, 484, 810, 14],
];

// 8 jejak sepatu karet basah di lantai beton (muncul satu per satu di Bagian 1 beat 7):
// [x, y, rotDeg, isRight, revealTime, scale]
const WET_BOOTPRINTS: ReadonlyArray<
  readonly [number, number, number, boolean, number, number]
> = [
  [258, 1252, 62, false, 21.74, 0.72],
  [310, 1278, 56, true, 22.02, 0.78],
  [362, 1300, 48, false, 22.3, 0.84],
  [416, 1320, 40, true, 22.58, 0.9],
  [468, 1340, 30, false, 22.86, 0.96],
  [518, 1362, 18, true, 23.14, 1.02],
  [560, 1388, 6, false, 23.42, 1.08],
  [586, 1418, -4, true, 23.68, 1.14],
];

// Kepulan uap dingin berlapis dari celah bak & ruang mesin (Lapis 4):
// [cx, baseY, rx, ry, riseSpeed, driftX, phase, baseOp]
const VAPOR_PLUMES: ReadonlyArray<
  readonly [number, number, number, number, number, number, number, number]
> = [
  [416, 824, 72, 34, 34, -22, 0.2, 0.44],
  [486, 816, 86, 38, 40, -10, 1.1, 0.5],
  [554, 814, 92, 42, 42, 14, 2.0, 0.52],
  [624, 820, 80, 36, 36, 26, 2.9, 0.46],
  [678, 828, 68, 32, 32, 32, 3.8, 0.4],
  [372, 886, 98, 44, 28, -36, 0.7, 0.34],
  [478, 898, 114, 48, 30, -14, 1.8, 0.38],
  [596, 894, 116, 50, 32, 18, 2.6, 0.38],
  [712, 904, 102, 46, 26, 38, 3.4, 0.32],
  [274, 1068, 148, 56, 22, -44, 1.4, 0.28],
  [492, 1094, 174, 64, 24, -16, 2.3, 0.32],
  [724, 1082, 162, 60, 22, 32, 3.9, 0.3],
  [358, 1264, 186, 68, 18, -38, 0.5, 0.28],
  [628, 1278, 194, 70, 20, 28, 2.8, 0.3],
  [184, 1348, 168, 62, 16, -24, 4.2, 0.24],
  [856, 1324, 172, 64, 18, 30, 1.9, 0.24],
];

// Partikel es halus & debu dingin melayang di sorot lampu/senter (Lapis 4):
// [x, y, r, dx, dy, phase, baseOp]
const FROST_MOTES: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [144, 548, 2.4, 22, -18, 0.2, 0.58],
  [226, 668, 2.7, -18, -22, 1.0, 0.64],
  [312, 782, 2.2, 20, -16, 2.1, 0.7],
  [404, 636, 2.9, -16, -24, 0.6, 0.74],
  [478, 732, 2.5, 22, -20, 2.7, 0.78],
  [562, 604, 2.3, -14, -18, 1.5, 0.76],
  [638, 708, 2.8, 18, -22, 3.4, 0.78],
  [718, 814, 2.4, -20, -16, 0.4, 0.72],
  [806, 682, 2.6, 24, -20, 2.3, 0.68],
  [894, 774, 2.3, -18, -24, 4.0, 0.64],
  [978, 648, 2.7, 20, -18, 1.3, 0.58],
  [268, 938, 2.5, 18, -22, 3.0, 0.64],
  [376, 1014, 2.2, -22, -18, 4.5, 0.66],
  [486, 954, 2.9, 16, -24, 1.9, 0.76],
  [612, 982, 2.6, -18, -20, 2.6, 0.74],
  [736, 1058, 2.4, 22, -16, 0.8, 0.7],
  [848, 964, 2.7, -16, -22, 3.8, 0.68],
  [942, 1032, 2.3, 18, -18, 1.7, 0.6],
  [178, 1128, 2.6, -20, -20, 4.3, 0.56],
  [332, 1186, 2.4, 16, -18, 0.1, 0.58],
  [462, 1252, 2.8, -18, -22, 1.8, 0.62],
  [588, 1174, 2.5, 20, -16, 3.2, 0.66],
  [706, 1226, 2.3, -14, -20, 4.7, 0.62],
  [832, 1132, 2.7, 18, -22, 2.4, 0.66],
  [518, 508, 2.2, -16, -14, 1.1, 0.64],
  [646, 532, 2.4, 18, -16, 3.6, 0.62],
  [370, 518, 2.3, -14, -18, 0.5, 0.6],
  [782, 558, 2.5, 20, -14, 2.8, 0.6],
  [438, 858, 2.6, 14, -20, 1.4, 0.74],
  [678, 876, 2.5, -16, -18, 3.1, 0.72],
  [544, 892, 2.8, 12, -26, 2.2, 0.8],
  [498, 1108, 2.5, -18, -24, 3.7, 0.68],
];

// Kepulan embun napas dingin di dekat kamera (Lapis 4): [offsetX, offsetY, rx, ry, phase]
const BREATH_PUFFS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [-36, 12, 92, 46, 0.0],
  [24, -16, 118, 56, 0.35],
  [-8, -42, 136, 64, 0.7],
  [52, -68, 108, 52, 1.1],
  [-58, -54, 102, 48, 1.45],
];

// Kristal embun beku buram di tepi lensa kamera (Lapis 5): [x, y, size, rotDeg, opacity]
const LENS_FROST_CRYSTALS: ReadonlyArray<
  readonly [number, number, number, number, number]
> = [
  [62, 236, 48, 18, 0.42],
  [124, 384, 36, 52, 0.34],
  [48, 612, 54, -14, 0.44],
  [92, 868, 42, 34, 0.38],
  [54, 1182, 56, 22, 0.46],
  [136, 1384, 44, -28, 0.38],
  [1014, 224, 50, -24, 0.42],
  [952, 408, 38, 42, 0.34],
  [1028, 672, 56, 16, 0.44],
  [964, 948, 44, -36, 0.38],
  [1018, 1228, 54, 28, 0.46],
  [924, 1412, 42, -18, 0.38],
  [268, 162, 34, 12, 0.3],
  [814, 154, 36, -16, 0.3],
];

// Partikel bokeh es & kabut sangat dekat lensa kamera (Lapis 5): [x, y, r, dx, dy, phase, opacity]
const FORE_ICE_BOKEH: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [128, 442, 10.2, 22, -26, 0.5, 0.16],
  [292, 708, 8.0, -18, -22, 1.8, 0.14],
  [858, 462, 10.6, 24, -28, 2.9, 0.17],
  [942, 938, 9.0, -20, -26, 4.2, 0.16],
  [186, 1306, 11.0, 26, -30, 1.2, 0.18],
  [778, 1390, 7.8, -16, -24, 3.4, 0.15],
  [506, 312, 7.4, 18, -20, 5.1, 0.13],
  [650, 1218, 9.2, -22, -26, 0.9, 0.15],
  [108, 878, 9.8, 22, -24, 2.4, 0.16],
  [970, 1422, 8.6, -24, -26, 4.6, 0.15],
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

// Interpolasi warna RGB deterministik (kuning lampu <-> biru es <-> hangat fajar)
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
    transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
    transformOrigin: CAMERA_ORIGIN,
    filter: cfg.blur > 0 ? `blur(${cfg.blur}px)` : undefined,
    willChange: "transform",
  };
};

interface SceneState {
  camX: number;
  camY: number;
  dolly: number;
  machinePower: number;
  floorShake: number;
  plugHighlight: number;
  lidOpen: number;
  vaporIntensity: number;
  lampPower: number;
  lampSway: number;
  hoistDrop: number;
  hoistSwing: number;
  iceInVat: number;
  iceDropProgress: number;
  icePushOutProgress: number;
  sariVisibility: number;
  footprintTime: number;
  footprintOpacity: number;
  drawerOpen: number;
  bookOpen: number;
  bookPageBack: number;
  bookHighlight: number;
  doorOpen: number;
  doorSlamImpact: number;
  flashlightPower: number;
  flashlightTargetX: number;
  flashlightTargetY: number;
  flashlightSpread: number;
  breathIntensity: number;
  frostCreep: number;
  warmMemory: number;
  dreadDim: number;
  riverViewProgress: number;
  dawnProgress: number;
}

const computeSceneState = (part: number, t: number, narTime: number): SceneState => {
  const nt = Math.max(-3, narTime);
  const driftX = Math.sin(t * 0.42) * 5.5;
  const driftY = Math.cos(t * 0.34) * 3.8;

  if (part === 1) {
    // BAGIAN 1: 10 beat (0.00 - 29.84 dtk)
    // 0: sungai -> bangunan (0.00-2.38), 1: mesin ketiga (2.88-5.80), 2: lantai bergetar (6.44-9.12),
    // 3: zoom kabel tercabut -> mesin menderu (9.62-12.80), 4: uap celah bak (13.36-15.32),
    // 5: lampu kuning berkedip (15.94-18.12), 6: rantai katrol turun (18.70-21.02),
    // 7: jejak sepatu karet basah (21.64-23.90), 8: hawa dingin tengkuk (24.46-26.60),
    // 9: tutup bak terbuka sendiri (26.60-29.84)
    const times = [
      -3.0, 0.0, 2.38, 2.88, 5.8, 6.44, 9.12, 9.62, 11.4, 12.8, 13.36, 15.32, 15.94, 18.12,
      18.7, 21.02, 21.64, 23.9, 24.46, 26.6, 27.5, 29.84, 32.0,
    ];
    const camXBase = smoothTimeline(nt, times, [
      185, 165, 92, 42, 6, 12, 18, 224, 248, 28, 12, -16, -24, 18, 8, -10, 14, -44, -22, 18,
      6, -4, -6,
    ]);
    const camYBase = smoothTimeline(nt, times, [
      54, 48, 26, 8, -8, -86, -124, -196, -222, -28, 36, 56, 188, 212, 168, 92, -158, -206,
      -52, 24, 62, 74, 78,
    ]);
    const dolly = smoothTimeline(nt, times, [
      0.04, 0.08, 0.2, 0.32, 0.44, 0.5, 0.56, 0.72, 0.86, 0.58, 0.7, 0.78, 0.54, 0.62, 0.58,
      0.66, 0.62, 0.74, 0.42, 0.56, 0.76, 0.9, 0.94,
    ]);

    const machinePower = smoothTimeline(
      nt,
      [-3, 6.2, 7.6, 9.5, 10.4, 29.84],
      [0, 0, 0.35, 0.45, 1.0, 1.0]
    );

    const floorShakeAmp = smoothTimeline(
      nt,
      [-3, 6.3, 7.2, 9.1, 9.6, 10.6, 12.8, 15.0, 26.5, 27.6, 29.0, 31.0],
      [0, 0, 0.7, 0.85, 0.8, 1.0, 0.75, 0.45, 0.45, 0.95, 0.55, 0.38]
    );
    const shakeX =
      floorShakeAmp * (Math.sin(t * 54) * 3.8 + Math.cos(t * 81) * 1.9);
    const shakeY =
      floorShakeAmp * (Math.cos(t * 47) * 3.2 + Math.sin(t * 73) * 1.6);

    const plugHighlight = smoothTimeline(
      nt,
      [9.4, 10.4, 12.6, 13.4],
      [0, 1, 1, 0.15]
    );

    const lidOpen = smoothTimeline(nt, [26.55, 27.1, 28.4, 29.84], [0, 0.12, 0.96, 1.0]);

    const vaporIntensity = smoothTimeline(
      nt,
      [-3, 9.5, 13.2, 15.2, 23.8, 26.5, 28.4, 30.8],
      [0.14, 0.22, 0.48, 0.74, 0.72, 0.92, 1.0, 1.0]
    );

    // Lampu gantung kuning berkedip redup tajam pada beat 5 (15.94-18.12)
    const flickerZone = smoothTimeline(nt, [15.5, 16.0, 18.2, 18.9], [0, 1, 1, 0.25]);
    const flickerWave =
      0.5 +
      0.32 * Math.sin(t * 23.5) +
      0.24 * Math.sin(t * 41.2) +
      0.18 * Math.cos(t * 67.0);
    const lampBase = smoothTimeline(nt, [-3, 15.6, 17.4, 24.4, 29.8], [0.88, 0.86, 0.46, 0.54, 0.42]);
    const lampPower = clamp01(
      lampBase * (1 - flickerZone * 0.62) + flickerZone * 0.44 * clamp01(flickerWave)
    );
    const lampSway =
      Math.sin(t * 1.45) * (1.2 + floorShakeAmp * 2.8) + Math.sin(t * 3.1) * flickerZone * 1.8;

    const hoistDrop = smoothTimeline(nt, [-3, 18.6, 19.4, 21.1, 29.84], [0.06, 0.06, 0.22, 0.46, 0.48]);
    const hoistSwing =
      Math.sin(t * 2.1) * smoothTimeline(nt, [18.5, 19.6, 22.0, 29.84], [0.4, 3.6, 1.8, 1.2]);

    const footprintOpacity = smoothTimeline(nt, [21.4, 21.8, 29.84], [0, 1, 0.9]);

    const breathIntensity = smoothTimeline(nt, [24.2, 25.0, 26.6, 28.0], [0, 0.85, 0.95, 0.45]);
    const frostCreep = smoothTimeline(nt, [-3, 13.0, 24.3, 26.8, 29.84], [0.18, 0.34, 0.68, 0.82, 0.88]);
    const dreadDim = smoothTimeline(nt, [-3, 15.8, 18.0, 24.4, 26.8, 29.84], [0.04, 0.08, 0.2, 0.26, 0.3, 0.24]);
    const riverViewProgress = smoothTimeline(nt, [-3, 0.0, 2.2, 3.3], [0.92, 0.88, 0.42, 0.0]);

    return {
      camX: camXBase + driftX + shakeX,
      camY: camYBase + driftY + shakeY,
      dolly,
      machinePower,
      floorShake: floorShakeAmp,
      plugHighlight,
      lidOpen,
      vaporIntensity,
      lampPower,
      lampSway,
      hoistDrop,
      hoistSwing,
      iceInVat: 1,
      iceDropProgress: 0,
      icePushOutProgress: 0,
      sariVisibility: smoothTimeline(nt, [27.8, 29.4], [0, 0.26]),
      footprintTime: nt,
      footprintOpacity,
      drawerOpen: 0,
      bookOpen: 0,
      bookPageBack: 0,
      bookHighlight: 0,
      doorOpen: 0.28,
      doorSlamImpact: 0,
      flashlightPower: smoothTimeline(nt, [26.8, 28.5], [0, 0.24]),
      flashlightTargetX: 540,
      flashlightTargetY: 850,
      flashlightSpread: 210,
      breathIntensity,
      frostCreep,
      warmMemory: 0,
      dreadDim,
      riverViewProgress,
      dawnProgress: 0,
    };
  }

  if (part === 2) {
    // BAGIAN 2: 11 beat (0.00 - 31.46 dtk)
    // 0: senter ke bak ketiga (0.00-1.94), 1: satu es balok baru (2.44-4.38),
    // 2: goresan nama Sari (4.96-7.42), 3: laci meja kayu mandor (8.14-10.18),
    // 4: buku catatan 10 tahun lalu (10.58-13.40), 5: pekerja malam Seno (13.88-16.30),
    // 6: meninggal kedinginan (16.74-19.46), 7: pintu besi terbanting tutup (20.02-22.66),
    // 8: lampu padam uap menebal (23.20-25.50), 9: napas sesak hawa membeku (26.18-28.32),
    // 10: rantai katrol meluncur cepat di depan (28.32-31.46)
    const times = [
      -3.0, 0.0, 1.94, 2.44, 4.38, 4.96, 7.42, 8.14, 10.18, 10.58, 13.4, 13.88, 16.3, 16.74,
      19.46, 20.02, 22.66, 23.2, 25.5, 26.18, 28.32, 29.2, 31.46, 33.4,
    ];
    const camXBase = smoothTimeline(nt, times, [
      12, 8, -4, -6, 2, 0, -4, -240, -338, -366, -384, -392, -378, -310, -184, 326, 362, 48,
      14, -12, -8, 4, 0, 0,
    ]);
    const camYBase = smoothTimeline(nt, times, [
      54, 62, 74, 82, 92, 106, 114, -56, -98, -112, -122, -128, -120, -96, -48, -18, -24, 162,
      104, 24, -18, 52, -64, -76,
    ]);
    const dolly = smoothTimeline(nt, times, [
      0.56, 0.62, 0.72, 0.8, 0.88, 0.96, 1.0, 0.62, 0.76, 0.86, 0.94, 0.98, 0.92, 0.76, 0.56,
      0.66, 0.74, 0.54, 0.64, 0.72, 0.64, 0.82, 0.96, 0.98,
    ]);

    const doorSlamImpact = smoothTimeline(
      nt,
      [20.6, 21.15, 21.35, 21.9, 22.6],
      [0, 0, 1.0, 0.35, 0]
    );
    const chainDropImpact = smoothTimeline(
      nt,
      [28.5, 29.3, 30.2, 31.3],
      [0, 0.8, 1.0, 0.4]
    );
    const tremorAmp = 0.28 + doorSlamImpact * 1.45 + chainDropImpact * 0.85;
    const shakeX =
      tremorAmp * (Math.sin(t * 58) * 4.4 + Math.cos(t * 92) * 2.2);
    const shakeY =
      tremorAmp * (Math.cos(t * 51) * 3.8 + Math.sin(t * 83) * 1.8);

    const doorOpen = smoothTimeline(nt, [-3, 20.4, 21.22, 31.46], [0.28, 0.28, 0, 0]);

    // Lampu berkedip sebentar lalu padam total pada beat 8 (23.20-25.50)
    const dyingSpasm = smoothTimeline(nt, [22.8, 23.3, 23.95, 24.3], [0, 1, 0.7, 0]);
    const spasmWave = Math.sin(t * 48) > 0.15 ? 0.55 : 0.08;
    const lampBase = smoothTimeline(nt, [-3, 19.6, 22.8, 23.95, 24.4], [0.46, 0.38, 0.3, 0.18, 0]);
    const lampPower = clamp01(lampBase * (1 - dyingSpasm) + dyingSpasm * spasmWave);
    const lampSway =
      Math.sin(t * 1.6) * 1.4 + doorSlamImpact * Math.sin(t * 11.5) * 9.5;

    const vaporIntensity = smoothTimeline(
      nt,
      [-3, 7.5, 16.5, 23.0, 24.6, 27.8, 31.46],
      [0.72, 0.62, 0.7, 0.78, 1.0, 1.0, 1.0]
    );

    const hoistDrop = smoothTimeline(
      nt,
      [-3, 28.3, 28.9, 29.8, 30.9, 31.46],
      [0.46, 0.46, 0.52, 0.88, 1.0, 1.0]
    );
    const hoistSwing =
      Math.sin(t * 2.2) * 1.1 +
      smoothTimeline(nt, [28.6, 29.7, 31.46], [0, 7.5, 4.2]) * Math.sin(t * 7.8);

    const drawerOpen = smoothTimeline(nt, [-3, 8.1, 9.6, 31.46], [0, 0, 1, 1]);
    const bookOpen = smoothTimeline(nt, [-3, 10.3, 11.4, 31.46], [0, 0, 1, 1]);
    const bookHighlight = smoothTimeline(nt, [10.4, 11.6, 16.4, 19.5], [0, 1, 1, 0.2]);

    const flashlightTargetX = smoothTimeline(
      nt,
      [-3, 0.0, 4.4, 7.4, 8.6, 11.2, 16.4, 20.4, 22.8, 24.5, 28.6, 30.8],
      [540, 540, 540, 540, 818, 842, 842, 210, 520, 540, 540, 540]
    );
    const flashlightTargetY = smoothTimeline(
      nt,
      [-3, 0.0, 4.4, 7.4, 8.6, 11.2, 16.4, 20.4, 22.8, 24.5, 28.6, 30.8],
      [840, 848, 842, 838, 1084, 1036, 1036, 948, 668, 880, 760, 1020]
    );
    const flashlightPower = smoothTimeline(
      nt,
      [-3, 0.0, 0.9, 23.4, 24.2, 28.4, 31.46],
      [0.32, 0.65, 0.95, 0.92, 1.0, 1.0, 1.0]
    );
    const flashlightSpread = smoothTimeline(
      nt,
      [-3, 4.8, 7.4, 11.0, 16.4, 24.5, 30.8],
      [215, 168, 160, 172, 178, 238, 196]
    );

    const sariVisibility = smoothTimeline(nt, [-3, 1.8, 4.8, 6.2, 8.2], [0.22, 0.45, 0.72, 1.0, 0.7]);
    const warmMemory = smoothTimeline(nt, [13.6, 14.8, 16.3, 17.6], [0, 0.78, 0.72, 0]);
    const breathIntensity = smoothTimeline(
      nt,
      [24.0, 26.0, 27.6, 28.8, 31.0],
      [0, 0.9, 1.0, 0.7, 0.5]
    );
    const frostCreep = smoothTimeline(
      nt,
      [-3, 7.5, 16.7, 23.2, 26.2, 28.4, 31.46],
      [0.52, 0.48, 0.74, 0.86, 0.98, 1.0, 1.0]
    );
    const dreadDim = smoothTimeline(
      nt,
      [-3, 13.8, 16.8, 19.6, 23.2, 24.4, 28.2, 31.46],
      [0.14, 0.08, 0.24, 0.28, 0.34, 0.48, 0.52, 0.42]
    );

    return {
      camX: camXBase + driftX + shakeX,
      camY: camYBase + driftY + shakeY,
      dolly,
      machinePower: 1,
      floorShake: tremorAmp,
      plugHighlight: 0.08,
      lidOpen: 1,
      vaporIntensity,
      lampPower,
      lampSway,
      hoistDrop,
      hoistSwing,
      iceInVat: 1,
      iceDropProgress: 0,
      icePushOutProgress: 0,
      sariVisibility,
      footprintTime: 30,
      footprintOpacity: 0.75,
      drawerOpen,
      bookOpen,
      bookPageBack: 0,
      bookHighlight,
      doorOpen,
      doorSlamImpact,
      flashlightPower,
      flashlightTargetX,
      flashlightTargetY,
      flashlightSpread,
      breathIntensity,
      frostCreep,
      warmMemory,
      dreadDim,
      riverViewProgress: 0,
      dawnProgress: 0,
    };
  }

  // BAGIAN 3: 11 beat (0.00 - 34.46 dtk)
  // 0: senter sorot rantai katrol berhenti pelan (0.00-2.70)
  // 1: pengait menurunkan es balok ke lantai (3.28-5.64)
  // 2: halaman belakang buku catatan terakhir Seno (6.32-9.18)
  // 3: anaknya Sari demam tinggi malam itu (9.82-12.66)
  // 4: lembur mencetak es untuk mengompresnya (13.38-15.56)
  // 5: tiada sebelum sempat membawa pulang (16.10-18.58)
  // 6: takut luruh menjadi haru (19.26-21.74)
  // 7: pintu besi terbuka saat es didorong keluar (22.50-24.66)
  // 8: mengantar es balok ke tepi sungai (25.42-27.38)
  // 9: berbisik tugasnya telah selesai (27.38-30.38)
  // 10: mesin ketiga padam pabrik tua tenang, fajar samar (30.94-34.46)
  const times = [
    -3.0, 0.0, 2.7, 3.28, 5.64, 6.32, 9.18, 9.82, 12.66, 13.38, 15.56, 16.1, 18.58, 19.26,
    21.74, 22.5, 24.66, 25.42, 27.38, 30.38, 30.94, 34.46, 36.4,
  ];
  const camXBase = smoothTimeline(nt, times, [
    0, 4, -2, 0, -6, -332, -374, -386, -364, -36, -8, 14, 18, 12, 68, 316, 348, 232, 198,
    176, 122, 68, 54,
  ]);
  const camYBase = smoothTimeline(nt, times, [
    22, 14, -10, -48, -132, -112, -122, -126, -116, -68, -48, -32, -18, 8, 18, -14, -28,
    -54, -46, 18, 36, 48, 52,
  ]);
  const dolly = smoothTimeline(nt, times, [
    0.72, 0.76, 0.68, 0.66, 0.72, 0.88, 0.96, 0.98, 0.92, 0.68, 0.64, 0.56, 0.5, 0.44, 0.42,
    0.58, 0.52, 0.36, 0.28, 0.2, 0.14, 0.06, 0.04,
  ]);

  const machinePower = smoothTimeline(nt, [-3, 29.8, 31.2, 32.6], [0.85, 0.7, 0.35, 0]);
  const tremorAmp = machinePower * 0.22;
  const shakeX = tremorAmp * Math.sin(t * 48) * 1.8;
  const shakeY = tremorAmp * Math.cos(t * 43) * 1.4;

  const hoistSwing =
    smoothTimeline(nt, [-3, 0.0, 2.5, 5.8], [5.8, 4.6, 0.5, 0.15]) * Math.sin(t * 4.2);
  const hoistDrop = smoothTimeline(
    nt,
    [-3, 2.8, 3.1, 5.55, 7.2, 19.0],
    [0.52, 0.52, 0.52, 0.96, 0.78, 0.68]
  );

  const iceDropProgress = smoothTimeline(nt, [-3, 3.1, 5.55, 22.0], [0, 0, 1, 1]);
  const icePushOutProgress = smoothTimeline(nt, [22.3, 24.6, 26.2], [0, 0.88, 1.0]);

  const drawerOpen = 1;
  const bookOpen = 1;
  const bookPageBack = smoothTimeline(nt, [6.1, 6.9], [0, 1]);
  const bookHighlight = smoothTimeline(nt, [6.2, 7.2, 12.8, 14.0], [0, 1, 1, 0.2]);

  const doorOpen = smoothTimeline(nt, [-3, 22.3, 24.1, 34.46], [0, 0, 1, 1]);
  const riverViewProgress = smoothTimeline(nt, [24.2, 25.6, 27.2, 34.46], [0, 0.58, 1.0, 1.0]);
  const dawnProgress = smoothTimeline(nt, [27.6, 30.6, 33.8, 35.6], [0, 0.35, 0.92, 1.0]);

  const warmMemory = smoothTimeline(
    nt,
    [9.4, 10.6, 15.6, 16.8, 19.0, 20.6, 24.8, 29.8, 34.46],
    [0, 0.82, 0.72, 0.25, 0.32, 0.84, 0.76, 0.64, 0.42]
  );

  const lampPower = smoothTimeline(
    nt,
    [-3, 18.8, 20.8, 25.0, 31.8],
    [0.06, 0.08, 0.36, 0.28, 0.08]
  );
  const lampSway = Math.sin(t * 1.15) * 1.0;

  const flashlightPower = smoothTimeline(
    nt,
    [-3, 0.0, 18.8, 22.4, 25.4],
    [0.95, 0.95, 0.88, 0.42, 0.0]
  );
  const flashlightTargetX = smoothTimeline(
    nt,
    [-3, 2.7, 5.4, 6.8, 12.6, 14.6, 20.5, 23.8],
    [540, 540, 540, 842, 842, 540, 420, 220]
  );
  const flashlightTargetY = smoothTimeline(
    nt,
    [-3, 2.7, 5.4, 6.8, 12.6, 14.6, 20.5, 23.8],
    [820, 860, 1180, 1036, 1036, 1180, 1060, 990]
  );
  const flashlightSpread = smoothTimeline(
    nt,
    [-3, 5.5, 9.2, 15.6, 22.5],
    [206, 218, 174, 234, 260]
  );

  const vaporIntensity = smoothTimeline(
    nt,
    [-3, 6.0, 16.0, 20.0, 25.5, 31.0, 34.46],
    [0.82, 0.64, 0.56, 0.44, 0.36, 0.24, 0.14]
  );
  const frostCreep = smoothTimeline(
    nt,
    [-3, 15.8, 19.2, 22.2, 26.8, 32.0],
    [0.72, 0.64, 0.36, 0.18, 0.08, 0.02]
  );
  const dreadDim = smoothTimeline(
    nt,
    [-3, 5.6, 9.8, 16.2, 19.0, 21.6, 26.0, 32.0],
    [0.28, 0.22, 0.12, 0.22, 0.14, 0.06, 0.04, 0.0]
  );

  return {
    camX: camXBase + driftX + shakeX,
    camY: camYBase + driftY + shakeY,
    dolly,
    machinePower,
    floorShake: tremorAmp,
    plugHighlight: 0.05,
    lidOpen: 1,
    vaporIntensity,
    lampPower,
    lampSway,
    hoistDrop,
    hoistSwing,
    iceInVat: iceDropProgress < 0.08 ? 1 : 0,
    iceDropProgress,
    icePushOutProgress,
    sariVisibility: 0.88,
    footprintTime: 30,
    footprintOpacity: smoothTimeline(nt, [19.0, 24.5], [0.5, 0.15]),
    drawerOpen,
    bookOpen,
    bookPageBack,
    bookHighlight,
    doorOpen,
    doorSlamImpact: 0,
    flashlightPower,
    flashlightTargetX,
    flashlightTargetY,
    flashlightSpread,
    breathIntensity: smoothTimeline(nt, [16.0, 18.4, 20.5], [0.22, 0.42, 0.08]),
    frostCreep,
    warmMemory,
    dreadDim,
    riverViewProgress,
    dawnProgress,
  };
};

// ============================================================================
// LAPIS 1: Langit malam berawan, bulan pucat, sungai gelap, siluet pohon & perahu jauh, kabut sungai
// ============================================================================
const Layer1SkyRiver: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const dawn = state.dawnProgress;
  const moonX = 816;
  const moonY = 278;
  const boatBobY = Math.sin(t * 1.15) * 3.2;
  const boatRock = Math.sin(t * 0.92 + 0.6) * 2.1;

  const skyTop = mixRgba([4, 10, 20], [26, 36, 58], dawn, 1);
  const skyMid = mixRgba([9, 20, 36], [56, 66, 94], dawn, 1);
  const skyHorizon = mixRgba([16, 36, 56], [148, 104, 92], dawn, 1);
  const riverTop = mixRgba([7, 19, 32], [44, 52, 74], dawn, 1);
  const riverBot = mixRgba([3, 9, 17], [16, 26, 40], dawn, 1);
  const moonFade = 1 - dawn * 0.48;

  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%">
      <defs>
        <linearGradient id="l1SkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="52%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyHorizon} />
        </linearGradient>
        <linearGradient id="l1RiverGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={riverTop} />
          <stop offset="48%" stopColor={mixRgba([5, 14, 26], [24, 34, 52], dawn, 1)} />
          <stop offset="100%" stopColor={riverBot} />
        </linearGradient>
        <radialGradient id="l1MoonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e8f4ff" stopOpacity={0.62 * moonFade} />
          <stop offset="35%" stopColor="#9bc4e8" stopOpacity={0.24 * moonFade} />
          <stop offset="100%" stopColor="#4c78a4" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="l1DawnGlow" cx="50%" cy="100%" r="72%">
          <stop offset="0%" stopColor="#ffbe84" stopOpacity={0.44 * dawn} />
          <stop offset="45%" stopColor="#cf8278" stopOpacity={0.22 * dawn} />
          <stop offset="100%" stopColor="#40324f" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="l1MoonReflect" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d8eeff" stopOpacity={0.34 * moonFade} />
          <stop offset="55%" stopColor="#86b7dc" stopOpacity={0.14 * moonFade} />
          <stop offset="100%" stopColor="#35587c" stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* Langit malam / fajar samar */}
      <rect x="0" y="0" width="1080" height="868" fill="url(#l1SkyGrad)" />

      {/* Pendaran fajar lembut di cakrawala sungai (akhir Bagian 3) */}
      {dawn > 0.01 && <rect x="0" y="420" width="1080" height="450" fill="url(#l1DawnGlow)" />}

      {/* Bintang malam berkelip samar */}
      {NIGHT_STARS.map(([x, y, r, baseOp, phase], i) => {
        const op = baseOp * (0.65 + 0.35 * Math.sin(t * 1.4 + phase)) * (1 - dawn * 0.82);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            fill="#d9ecff"
            opacity={op.toFixed(3)}
          />
        );
      })}

      {/* Bulan pucat + halo kabut langit */}
      <circle cx={moonX} cy={moonY} r={220} fill="url(#l1MoonHalo)" />
      <circle cx={moonX} cy={moonY} r={46} fill="#e8f3ff" opacity={(0.88 * moonFade).toFixed(3)} />
      <circle cx={moonX - 11} cy={moonY - 8} r={12} fill="#bfd3e6" opacity={(0.36 * moonFade).toFixed(3)} />
      <circle cx={moonX + 14} cy={moonY + 11} r={9} fill="#b5cadf" opacity={(0.3 * moonFade).toFixed(3)} />

      {/* Awan malam berlapis melayang pelan */}
      {NIGHT_CLOUDS.map(([cx, cy, rx, ry, speed, phase, op], i) => {
        const dx = ((t * speed + phase * 80) % 1460) - 190;
        const posX = ((cx + dx) % 1440) - 180;
        const cloudColor = mixRgba([16, 28, 44], [92, 78, 94], dawn, op);
        return (
          <g key={i}>
            <ellipse cx={posX} cy={cy} rx={rx} ry={ry} fill={cloudColor} />
            <ellipse
              cx={posX + rx * 0.34}
              cy={cy - ry * 0.24}
              rx={rx * 0.68}
              ry={ry * 0.72}
              fill={cloudColor}
            />
          </g>
        );
      })}

      {/* Garis tepi daratan seberang sungai & siluet pepohonan jauh */}
      <path
        d="M 0 846 Q 190 832 390 842 T 780 838 T 1080 844 L 1080 868 L 0 868 Z"
        fill={mixRgba([7, 16, 26], [26, 30, 42], dawn, 1)}
      />
      {DISTANT_TREES.map(([x, baseY, h, spread, shade], i) => (
        <g key={i} opacity={0.92}>
          <path
            d={`M ${x} ${baseY - h} Q ${x - spread * 0.62} ${baseY - h * 0.44} ${x - spread} ${baseY} L ${x + spread} ${baseY} Q ${x + spread * 0.56} ${baseY - h * 0.48} ${x} ${baseY - h} Z`}
            fill={shade}
          />
          <ellipse
            cx={x - spread * 0.24}
            cy={baseY - h * 0.52}
            rx={spread * 0.52}
            ry={h * 0.26}
            fill={shade}
          />
        </g>
      ))}

      {/* Permukaan sungai gelap memanjang */}
      <rect x="0" y="852" width="1080" height="1068" fill="url(#l1RiverGrad)" />

      {/* Kolom pantulan cahaya bulan & fajar di air sungai */}
      <polygon
        points={`${moonX - 36},854 ${moonX + 36},854 ${moonX + 168},1580 ${moonX - 148},1580`}
        fill="url(#l1MoonReflect)"
      />

      {/* Perahu kayu kecil jauh tertambat di tepi seberang sungai */}
      <g transform={`translate(216, ${896 + boatBobY}) rotate(${boatRock.toFixed(2)})`}>
        <ellipse cx="0" cy="14" rx="54" ry="5" fill="#040b14" opacity="0.65" />
        <path
          d="M -46 2 L -32 14 L 34 14 L 48 0 Q 2 8 -46 2 Z"
          fill="#0b1622"
          stroke="#253b52"
          strokeWidth="1.5"
        />
        <line x1="-18" y1="2" x2="-18" y2="-16" stroke="#1d3044" strokeWidth="2.4" />
        <line x1="-42" y1="3" x2="-68" y2="10" stroke="#22364c" strokeWidth="1.4" opacity="0.7" />
        {/* Pantulan tipis perahu di permukaan sungai */}
        <path
          d="M -40 18 Q 0 22 42 18 Q 10 28 -36 25 Z"
          fill="#040a12"
          opacity="0.48"
        />
      </g>

      {/* Riak air sungai mengalir perlahan */}
      {RIVER_RIPPLES.map(([x, y, halfW, speed, phase, baseOp], i) => {
        const shift = Math.sin(t * speed + phase) * 18;
        const glowBoost = Math.abs(x - moonX) < 190 ? 1.55 : 1.0;
        const rippleColor = mixRgba([146, 198, 236], [255, 206, 168], dawn * 0.65, baseOp * glowBoost);
        return (
          <line
            key={i}
            x1={x - halfW + shift}
            y1={y}
            x2={x + halfW + shift}
            y2={y}
            stroke={rippleColor}
            strokeWidth={y > 1050 ? 2.4 : 1.8}
            strokeLinecap="round"
          />
        );
      })}

      {/* Kabut sungai tipis melayang */}
      {RIVER_MIST_BANDS.map(([cx, cy, rx, ry, drift, phase, op], i) => {
        const ox = Math.sin(t * 0.24 + phase) * drift;
        const mistOp = op * (0.78 + 0.22 * state.vaporIntensity);
        return (
          <ellipse
            key={i}
            cx={cx + ox}
            cy={cy}
            rx={rx}
            ry={ry}
            fill={mixRgba([172, 212, 236], [238, 218, 206], dawn * 0.55, mistOp)}
          />
        );
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 2: Bangunan pabrik es tua (dinding bata/papan, atap seng, jendela berembun, tumpukan es di teras, tepi sungai)
// ============================================================================
const Layer2FactoryShell: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const rv = state.riverViewProgress;
  const dawn = state.dawnProgress;
  const lampGlow = state.lampPower;
  const interiorOpacity = 1 - rv * 0.84;
  const exteriorOpacity = 0.22 + rv * 0.78;
  const frostShimmer = 0.72 + 0.28 * Math.sin(t * 1.3);

  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%">
      <defs>
        <linearGradient id="l2WallShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#101822" />
          <stop offset="45%" stopColor="#16212d" />
          <stop offset="100%" stopColor="#0d141d" />
        </linearGradient>
        <linearGradient id="l2ZincRoof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#18222e" />
          <stop offset="65%" stopColor="#263342" />
          <stop offset="100%" stopColor="#111821" />
        </linearGradient>
        <linearGradient id="l2ConcreteJetty" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([44, 55, 68], [72, 74, 84], dawn, 1)} />
          <stop offset="50%" stopColor={mixRgba([30, 38, 48], [48, 52, 62], dawn, 1)} />
          <stop offset="100%" stopColor="#141b24" />
        </linearGradient>
        <linearGradient id="l2FrostGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={mixRgba([148, 198, 232], [244, 196, 168], dawn, 0.42)} />
          <stop offset="55%" stopColor="#7caac9" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#d2ecff" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id="l2IceBlock" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2f6ff" stopOpacity="0.82" />
          <stop offset="50%" stopColor="#8cc8e6" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#4c84a8" stopOpacity="0.72" />
        </linearGradient>
        <radialGradient id="l2WallLampWash" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor="#ffcf72" stopOpacity={(0.26 * lampGlow).toFixed(3)} />
          <stop offset="55%" stopColor="#d9963c" stopOpacity={(0.09 * lampGlow).toFixed(3)} />
          <stop offset="100%" stopColor="#101822" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* BAGIAN EKSTERIOR TEPI SUNGAI (jelas terlihat saat beat sungai di Bagian 1 & akhir Bagian 3) */}
      <g opacity={exteriorOpacity.toFixed(3)}>
        {/* Jalan beton & dermaga tepi sungai */}
        <path
          d="M -60 1124 L 1140 1124 L 1140 1920 L -60 1920 Z"
          fill="url(#l2ConcreteJetty)"
        />
        <line x1="-40" y1="1126" x2="1120" y2="1126" stroke="#7c98b4" strokeWidth="3" opacity="0.45" />
        {/* Garis retak & sambungan pelat beton tepi sungai */}
        <line x1="184" y1="1128" x2="128" y2="1520" stroke="#0d141d" strokeWidth="3" opacity="0.55" />
        <line x1="468" y1="1128" x2="492" y2="1520" stroke="#0d141d" strokeWidth="2.5" opacity="0.45" />
        <line x1="782" y1="1128" x2="848" y2="1520" stroke="#0d141d" strokeWidth="2.5" opacity="0.45" />

        {/* Tonggak tambat kayu tua di bibir sungai */}
        {[92, 344, 612].map((px, i) => (
          <g key={i}>
            <rect x={px} y={1072} width={22} height={64} rx={4} fill="#1d242c" stroke="#394654" strokeWidth="1.5" />
            <ellipse cx={px + 11} cy={1072} rx={11} ry={4} fill="#364250" />
          </g>
        ))}

        {/* Siluet fasad bangunan pabrik es tua di sisi kanan-tengah saat dilihat dari sungai */}
        <g transform="translate(490, 520)">
          {/* Badan bangunan bata & papan tua */}
          <rect x="0" y="136" width="540" height="472" fill="#131c26" stroke="#2c3a49" strokeWidth="2.5" />
          {/* Atap seng miring berkarat */}
          <polygon points="-32,146 276,22 572,146" fill="url(#l2ZincRoof)" stroke="#38495c" strokeWidth="2.5" />
          {/* Papan kayu vertikal tua di dinding atas */}
          {[28, 72, 116, 160, 204, 248, 292, 336, 380, 424, 468, 512].map((bx, i) => (
            <line key={i} x1={bx} y1="146" x2={bx} y2="334" stroke="#0a1017" strokeWidth="2" opacity="0.65" />
          ))}
          {/* Cerobong & pipa pendingin luar */}
          <rect x="424" y="-22" width="38" height="148" fill="#18232f" stroke="#304052" strokeWidth="2" />
          <ellipse cx="443" cy="-22" rx="19" ry="5" fill="#2c3c4e" />
          {/* Pintu besi besar fasad luar */}
          <rect x="64" y="346" width="152" height="262" fill="#0b1119" stroke="#3c4c5d" strokeWidth="3" />
          <line x1="140" y1="346" x2="140" y2="608" stroke="#2a3846" strokeWidth="3" />
          {/* Jendela kecil berembun bercahaya kuning/dingin dari dalam */}
          <rect
            x="278"
            y="244"
            width="92"
            height="68"
            fill={mixRgba([144, 204, 236], [255, 206, 118], lampGlow * 0.72, 0.55)}
            stroke="#394a5c"
            strokeWidth="3"
          />
          <line x1="324" y1="244" x2="324" y2="312" stroke="#1b2632" strokeWidth="3" />
          <line x1="278" y1="278" x2="370" y2="278" stroke="#1b2632" strokeWidth="3" />
          <rect
            x="404"
            y="244"
            width="92"
            height="68"
            fill={mixRgba([130, 192, 226], [255, 196, 108], lampGlow * 0.65, 0.48)}
            stroke="#394a5c"
            strokeWidth="3"
          />
          <line x1="450" y1="244" x2="450" y2="312" stroke="#1b2632" strokeWidth="3" />
          <line x1="404" y1="278" x2="496" y2="278" stroke="#1b2632" strokeWidth="3" />
          {/* Papan nama pudar "PABRIK ES" */}
          <rect x="112" y="182" width="214" height="36" rx="3" fill="#1d2834" stroke="#3a4c5e" strokeWidth="1.6" />
          <text
            x="219"
            y="207"
            textAnchor="middle"
            fill="#9ab0c4"
            fontFamily="Arial, sans-serif"
            fontSize="20"
            fontWeight="800"
            letterSpacing="3"
            opacity="0.72"
          >
            PABRIK ES
          </text>
        </g>

        {/* Tumpukan es balok di teras beton tepi sungai */}
        {TERRACE_ICE_BLOCKS.map(([x, y, w, h], i) => (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={3}
              fill="url(#l2IceBlock)"
              stroke="#d7f3ff"
              strokeWidth="1.4"
              opacity={0.78}
            />
            <line
              x1={x + 8}
              y1={y + 8}
              x2={x + w - 12}
              y2={y + 8}
              stroke="#ffffff"
              strokeWidth="2"
              opacity="0.45"
            />
          </g>
        ))}
      </g>

      {/* STRUKTUR INTERIOR PABRIK ES TUA (Lapis 2 bingkai ruang mesin) */}
      <g opacity={interiorOpacity.toFixed(3)}>
        {/* Dinding belakang ruang mesin (terbuka di celah pintu kiri agar sungai/langit mengintip) */}
        <path
          d={`M 0 380 L 1080 380 L 1080 1246 L 0 1246 Z M ${DOOR_POS.x} ${DOOR_POS.y} L ${DOOR_POS.x + DOOR_POS.w} ${DOOR_POS.y} L ${DOOR_POS.x + DOOR_POS.w} ${DOOR_POS.y + DOOR_POS.h} L ${DOOR_POS.x} ${DOOR_POS.y + DOOR_POS.h} Z`}
          fill="url(#l2WallShade)"
          fillRule="evenodd"
        />

        {/* Pendaran cahaya lampu gantung pada dinding belakang */}
        <rect x="0" y="380" width="1080" height="866" fill="url(#l2WallLampWash)" />

        {/* Papan kayu tua melintang pada bagian atas dinding */}
        {[472, 514, 556, 598, 640].map((wy, i) => (
          <line
            key={i}
            x1="0"
            y1={wy}
            x2="1080"
            y2={wy}
            stroke="#0a1018"
            strokeWidth="2.5"
            opacity="0.58"
          />
        ))}

        {/* Blok bata tua sisi kiri & kanan */}
        {FACTORY_BRICKS.map(([x, y, w, h, shade], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            rx={2}
            fill={shade}
            stroke="#0d141c"
            strokeWidth="2"
          />
        ))}

        {/* Jendela kecil berembun beku kiri & kanan (cahaya bulan & fajar masuk) */}
        {[
          { x: 186, y: 504 },
          { x: 754, y: 504 },
        ].map((win, idx) => (
          <g key={idx}>
            <rect
              x={win.x}
              y={win.y}
              width="140"
              height="108"
              fill="url(#l2FrostGlass)"
              stroke="#314152"
              strokeWidth="5"
            />
            {/* Kisi kayu jendela */}
            <line x1={win.x + 70} y1={win.y} x2={win.x + 70} y2={win.y + 108} stroke="#1a242f" strokeWidth="5" />
            <line x1={win.x} y1={win.y + 54} x2={win.x + 140} y2={win.y + 54} stroke="#1a242f" strokeWidth="5" />
            {/* Goresan kristal es embun beku di sudut kaca */}
            <path
              d={`M ${win.x + 6} ${win.y + 102} L ${win.x + 34} ${win.y + 78} L ${win.x + 22} ${win.y + 102} Z`}
              fill="#dff4ff"
              opacity={(0.42 * frostShimmer).toFixed(3)}
            />
            <path
              d={`M ${win.x + 134} ${win.y + 8} L ${win.x + 102} ${win.y + 28} L ${win.x + 134} ${win.y + 38} Z`}
              fill="#dff4ff"
              opacity={(0.36 * frostShimmer).toFixed(3)}
            />
          </g>
        ))}

        {/* Atap seng tua bergelombang & kuda-kuda balok besi atas */}
        <path d="M -40 280 L 1120 280 L 1120 448 L -40 448 Z" fill="url(#l2ZincRoof)" />
        {ROOF_CORRUGATIONS.map((rx, i) => (
          <line
            key={i}
            x1={rx}
            y1="280"
            x2={rx}
            y2="448"
            stroke={i % 2 === 0 ? "#0c121a" : "#3a4c60"}
            strokeWidth={i % 2 === 0 ? 3.5 : 1.5}
            opacity="0.55"
          />
        ))}
        {/* Kuda-kuda penyangga atap pabrik */}
        <rect x="-20" y="424" width="1120" height="24" fill="#17212c" stroke="#2d3c4c" strokeWidth="2" />
        <line x1="140" y1="424" x2="310" y2="292" stroke="#1e2a38" strokeWidth="14" />
        <line x1="940" y1="424" x2="770" y2="292" stroke="#1e2a38" strokeWidth="14" />
        <line x1="540" y1="286" x2="540" y2="424" stroke="#1e2a38" strokeWidth="12" />

        {/* Bayangan bekas dinding mesin 1 & mesin 2 yang nonaktif di kejauhan */}
        <rect x="20" y="962" width="108" height="256" fill="#101820" stroke="#202c38" strokeWidth="2" opacity="0.82" />
        <rect x="962" y="968" width="104" height="248" fill="#101820" stroke="#202c38" strokeWidth="2" opacity="0.82" />
      </g>
    </svg>
  );
};

// ============================================================================
// LAPIS 3 (TAJAM): RUANG MESIN — Mesin Pendingin Ketiga, Bak Ketiga & Tutup, Kabel Tercabut,
// Es Balok nama "Sari", Rantai Katrol + Pengait, Meja Kayu & Buku Catatan, Jejak Basah, Pintu Besi
// ============================================================================
const Layer3EngineRoom: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const rv = state.riverViewProgress;
  const interiorOpacity = 1 - rv * 0.92;
  const dawn = state.dawnProgress;

  // Vibrasi halus bodi mesin ketiga saat menyala
  const mVibX = state.machinePower * Math.sin(t * 62) * 2.2;
  const mVibY = state.machinePower * Math.cos(t * 53) * 1.5;

  // Posisi vertikal pengait katrol besi (selaras dengan penurunan es balok ke lantai)
  const hookY = 510 + state.hoistDrop * 560;
  const chainLinkCount = Math.max(4, Math.floor((hookY - HOIST_POS.railY) / 16));

  // Tutup bak besi ketiga: terangkat membuka ke atas-belakang dengan proyeksi 2.5D
  const lidLiftH = state.lidOpen * 108;
  const lidEdgeY = VAT_POS.y - lidLiftH;

  // Posisi es balok utama (di dalam bak -> diturunkan pengait ke lantai -> didorong keluar pintu)
  const iceInRoomX =
    MACHINE_POS.cx - 102 - state.icePushOutProgress * 372;
  const iceInRoomY =
    VAT_POS.y + 18 + state.iceDropProgress * 322;
  const iceBlockRoomOpacity =
    (state.lidOpen > 0.08 || state.iceDropProgress > 0.01 ? 1 : 0) *
    (1 - state.icePushOutProgress * 0.85) *
    interiorOpacity;

  // Jarum pengukur tekanan mesin ketiga bergetar saat menyala
  const gaugeAngle = -115 + state.machinePower * 165 + Math.sin(t * 28) * state.machinePower * 11;

  // Pintu besi pabrik berputar perspektif 2.5D saat membuka
  const doorScaleX = 1 - state.doorOpen * 0.72;
  const doorSkewY = state.doorOpen * 10;

  // Indikator LED daya mesin ketiga berdenyut dingin meski kabel tercabut
  const ledPulse = state.machinePower * (0.58 + 0.42 * Math.sin(t * 7.4));

  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%">
      <defs>
        <linearGradient id="l3FloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d2630" />
          <stop offset="38%" stopColor="#27323e" />
          <stop offset="78%" stopColor="#1b232d" />
          <stop offset="100%" stopColor="#10161e" />
        </linearGradient>
        <linearGradient id="l3SteelBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3c4b5a" />
          <stop offset="42%" stopColor="#283440" />
          <stop offset="100%" stopColor="#161f28" />
        </linearGradient>
        <linearGradient id="l3SteelLid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4c5d6e" />
          <stop offset="50%" stopColor="#2f3d4b" />
          <stop offset="100%" stopColor="#1b2530" />
        </linearGradient>
        <linearGradient id="l3VatInterior" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#09131e" />
          <stop offset="60%" stopColor="#12283a" />
          <stop offset="100%" stopColor="#1d4460" />
        </linearGradient>
        <linearGradient id="l3IceCrystal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#eefaff" stopOpacity="0.96" />
          <stop offset="35%" stopColor="#a9e2fb" stopOpacity="0.86" />
          <stop offset="72%" stopColor="#6ab7dc" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#3e7ea6" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="l3IceTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5fcff" />
          <stop offset="60%" stopColor="#c2ecff" />
          <stop offset="100%" stopColor="#86cbe8" />
        </linearGradient>
        <linearGradient id="l3WoodDesk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4d3525" />
          <stop offset="50%" stopColor="#382519" />
          <stop offset="100%" stopColor="#23160f" />
        </linearGradient>
        <linearGradient id="l3PaperOld" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ead9b5" />
          <stop offset="65%" stopColor="#d7c094" />
          <stop offset="100%" stopColor="#b99e6f" />
        </linearGradient>
        <linearGradient id="l3IronDoor" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#26313d" />
          <stop offset="55%" stopColor="#1b242e" />
          <stop offset="100%" stopColor="#111820" />
        </linearGradient>
        <radialGradient id="l3ColdVatGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#b8ecff" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#5dbbe6" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#102536" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="l3FloorLampPool" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffcf70" stopOpacity={(0.3 * state.lampPower).toFixed(3)} />
          <stop offset="60%" stopColor="#d08f38" stopOpacity={(0.1 * state.lampPower).toFixed(3)} />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ==================== INTERIOR RUANG MESIN (TAJAM) ==================== */}
      <g opacity={interiorOpacity.toFixed(3)}>
        {/* Lantai beton basah ruang mesin */}
        <polygon points="-80,1212 1160,1212 1260,1920 -180,1920" fill="url(#l3FloorGrad)" />
        {/* Garis sambungan & saluran air beton */}
        <line x1="-60" y1="1214" x2="1140" y2="1214" stroke="#425160" strokeWidth="3" opacity="0.55" />
        <line x1="286" y1="1214" x2="148" y2="1640" stroke="#121922" strokeWidth="3" opacity="0.6" />
        <line x1="794" y1="1214" x2="932" y2="1640" stroke="#121922" strokeWidth="3" opacity="0.6" />
        <path d="M 358 1318 L 414 1344 L 462 1338" stroke="#111720" strokeWidth="2.4" fill="none" opacity="0.7" />
        <path d="M 652 1278 L 704 1310 L 748 1304" stroke="#111720" strokeWidth="2.2" fill="none" opacity="0.6" />
        {/* Kisi saluran pembuangan es mencair */}
        <rect x="468" y="1248" width="144" height="22" rx="3" fill="#0d131a" stroke="#364452" strokeWidth="2" />
        {[484, 502, 520, 538, 556, 574, 592].map((gx, i) => (
          <line key={i} x1={gx} y1="1250" x2={gx} y2="1268" stroke="#283440" strokeWidth="3" />
        ))}
        {/* Genangan air tipis di lantai beton memantulkan cahaya dingin & beriak saat lantai bergetar */}
        <ellipse cx="492" cy="1338" rx="194" ry="34" fill="#6898ba" opacity="0.14" />
        <ellipse cx="322" cy="1276" rx="92" ry="18" fill="#7bb2d6" opacity="0.12" />
        {state.floorShake > 0.08 && (
          <g opacity={(Math.min(1, state.floorShake) * 0.55).toFixed(3)}>
            {[0, 1, 2].map((ring) => {
              const phase = (t * 2.8 + ring * 0.33) % 1;
              return (
                <ellipse
                  key={ring}
                  cx="492"
                  cy="1338"
                  rx={(42 + phase * 136).toFixed(1)}
                  ry={(8 + phase * 22).toFixed(1)}
                  fill="none"
                  stroke="#a4d8f5"
                  strokeWidth="1.6"
                  opacity={((1 - phase) * 0.72).toFixed(3)}
                />
              );
            })}
            <ellipse
              cx="322"
              cy="1276"
              rx={(26 + ((t * 3.1) % 1) * 58).toFixed(1)}
              ry={(5 + ((t * 3.1) % 1) * 11).toFixed(1)}
              fill="none"
              stroke="#9cd2f0"
              strokeWidth="1.4"
              opacity={((1 - ((t * 3.1) % 1)) * 0.65).toFixed(3)}
            />
          </g>
        )}
        {/* Kolam cahaya lampu gantung kuning di lantai */}
        <ellipse cx="540" cy="1294" rx="340" ry="86" fill="url(#l3FloorLampPool)" />

        {/* ---------------- PINTU BESI BESAR PABRIK (KIRI) ---------------- */}
        <g>
          {/* Kusen besi berat */}
          <rect
            x={DOOR_POS.x - 10}
            y={DOOR_POS.y - 10}
            width={DOOR_POS.w + 20}
            height={DOOR_POS.h + 12}
            fill="none"
            stroke="#364454"
            strokeWidth="12"
          />
          {/* Cahaya malam / fajar masuk lewat bukaan pintu besi */}
          {state.doorOpen > 0.02 && (
            <polygon
              points={`${DOOR_POS.x},${DOOR_POS.y} ${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y} ${DOOR_POS.x + DOOR_POS.w + 110},1340 ${DOOR_POS.x - 18},1340`}
              fill={mixRgba([112, 168, 212], [255, 206, 152], dawn, 0.16 * state.doorOpen)}
            />
          )}
          {/* Daun pintu besi berengsel di sisi kiri */}
          <g
            transform={`translate(${DOOR_POS.x}, ${DOOR_POS.y}) skewY(${doorSkewY.toFixed(2)}) scale(${doorScaleX.toFixed(3)}, 1)`}
          >
            <rect
              x="0"
              y="0"
              width={DOOR_POS.w}
              height={DOOR_POS.h}
              fill="url(#l3IronDoor)"
              stroke="#485869"
              strokeWidth="3.5"
            />
            {/* Panel penguat & garis karat pintu besi */}
            <rect x="16" y="24" width={DOOR_POS.w - 32} height="196" fill="#151d26" stroke="#364556" strokeWidth="2.5" />
            <rect x="16" y="246" width={DOOR_POS.w - 32} height="248" fill="#141c24" stroke="#364556" strokeWidth="2.5" />
            <line x1="20" y1="246" x2={DOOR_POS.w - 20} y2="492" stroke="#283543" strokeWidth="3" opacity="0.6" />
            {/* Gagang palang besi berat */}
            <rect x={DOOR_POS.w - 34} y="252" width="14" height="58" rx="4" fill="#526274" stroke="#182028" strokeWidth="2" />
            {/* Engsel besi kiri */}
            <rect x="-4" y="64" width="14" height="36" rx="2" fill="#465566" />
            <rect x="-4" y="424" width="14" height="36" rx="2" fill="#465566" />
          </g>
          {/* Kilat getar benturan saat pintu membanting menutup */}
          {state.doorSlamImpact > 0.05 && (
            <line
              x1={DOOR_POS.x + DOOR_POS.w}
              y1={DOOR_POS.y}
              x2={DOOR_POS.x + DOOR_POS.w}
              y2={DOOR_POS.y + DOOR_POS.h}
              stroke="#d2ecff"
              strokeWidth={4 + state.doorSlamImpact * 6}
              opacity={(state.doorSlamImpact * 0.72).toFixed(3)}
            />
          )}
        </g>

        {/* ---------------- PIPA PENDINGIN BEREMBUN BEKU DI BELAKANG MESIN ---------------- */}
        {COOLING_PIPES.map(([px, topY, botY, sw], i) => (
          <g key={i}>
            <line x1={px} y1={topY} x2={px} y2={botY} stroke="#2e3f4e" strokeWidth={sw} strokeLinecap="round" />
            <line x1={px - 2} y1={topY} x2={px - 2} y2={botY} stroke="#9ed8f5" strokeWidth={sw * 0.28} opacity={0.34 + state.frostCreep * 0.35} />
            {/* Sambungan flensa pipa */}
            <rect x={px - sw * 0.75} y={topY + 132} width={sw * 1.5} height={10} rx={2} fill="#46596b" />
            <rect x={px - sw * 0.75} y={topY + 236} width={sw * 1.5} height={10} rx={2} fill="#46596b" />
          </g>
        ))}

        {/* ---------------- STOP KONTAK DINDING KOSONG + KABEL TERCABUT JELAS ---------------- */}
        <g>
          {/* Stop kontak industri di dinding kiri bawah (KOSONG tanpa colokan) */}
          <rect
            x={SOCKET_POS.x - 24}
            y={SOCKET_POS.y - 32}
            width="48"
            height="64"
            rx="6"
            fill="#283440"
            stroke="#5a6d80"
            strokeWidth="2.5"
          />
          <circle cx={SOCKET_POS.x} cy={SOCKET_POS.y} r="15" fill="#101720" stroke="#445668" strokeWidth="2" />
          <circle cx={SOCKET_POS.x - 6} cy={SOCKET_POS.y - 2} r="3.4" fill="#05080d" />
          <circle cx={SOCKET_POS.x + 6} cy={SOCKET_POS.y - 2} r="3.4" fill="#05080d" />
          <circle cx={SOCKET_POS.x} cy={SOCKET_POS.y + 7} r="3" fill="#05080d" />
          {/* Kilau sorot khusus pada kabel & colokan tercabut di Bagian 1 beat 3 */}
          {state.plugHighlight > 0.04 && (
            <ellipse
              cx={PLUG_POS.x - 16}
              cy={PLUG_POS.y - 18}
              rx={92}
              ry={68}
              fill="rgba(164, 224, 255, 0.22)"
              opacity={state.plugHighlight.toFixed(3)}
            />
          )}
          {/* Kabel listrik hitam tebal menjuntai dari kotak daya Mesin 3 ke lantai beton */}
          <path
            d={`M ${MACHINE_POS.cx - 216} 1126 C 282 1144, 274 1234, 344 1244 C 378 1248, 362 1222, ${PLUG_POS.x} ${PLUG_POS.y}`}
            fill="none"
            stroke="#0b0f15"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={`M ${MACHINE_POS.cx - 216} 1126 C 282 1144, 274 1234, 344 1244 C 378 1248, 362 1222, ${PLUG_POS.x} ${PLUG_POS.y}`}
            fill="none"
            stroke="#3f5062"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.72"
          />
          {/* Kepala colokan 3-pin tergeletak jelas di lantai beton (TERCABUT) */}
          <g transform={`translate(${PLUG_POS.x}, ${PLUG_POS.y}) rotate(-26)`}>
            {/* Bayangan colokan di beton */}
            <ellipse cx="4" cy="14" rx="28" ry="8" fill="#05080d" opacity="0.65" />
            {/* Badan colokan karet hitam */}
            <rect x="-24" y="-12" width="36" height="24" rx="5" fill="#18202a" stroke="#62788e" strokeWidth="2.2" />
            <rect x="-12" y="-8" width="14" height="16" rx="2" fill="#2c3a48" />
            {/* Tiga pin logam kuningan mencuat jelas menghadap bebas (tidak tertancap) */}
            <rect x="-42" y="-9" width="18" height="4.5" rx="1.5" fill="#e5c57e" stroke="#6e5320" strokeWidth="1" />
            <rect x="-42" y="4.5" width="18" height="4.5" rx="1.5" fill="#e5c57e" stroke="#6e5320" strokeWidth="1" />
            <rect x="-38" y="-2.2" width="14" height="4.4" rx="1.5" fill="#c7a55e" />
          </g>
        </g>

        {/* ==================== MESIN PENDINGIN KETIGA (OBJEK HERO TENGAH) ==================== */}
        <g transform={`translate(${mVibX.toFixed(2)}, ${mVibY.toFixed(2)})`}>
          {/* Bayangan berat mesin di lantai beton */}
          <ellipse cx={MACHINE_POS.cx} cy={1232} rx={276} ry={34} fill="#05090e" opacity="0.78" />

          {/* Alas kaki baja berat Mesin Ketiga */}
          <rect x="292" y="1198" width="68" height="32" rx="4" fill="#141c24" stroke="#394959" strokeWidth="2" />
          <rect x="720" y="1198" width="68" height="32" rx="4" fill="#141c24" stroke="#394959" strokeWidth="2" />

          {/* Badan utama Mesin Pendingin Ketiga */}
          <rect
            x="302"
            y="792"
            width="476"
            height="422"
            rx="10"
            fill="url(#l3SteelBody)"
            stroke="#516578"
            strokeWidth="3.5"
          />
          {/* Pelat lis atas dan bawah */}
          <rect x="296" y="788" width="488" height="28" rx="4" fill="#3a4a5a" stroke="#64798e" strokeWidth="2.5" />
          <rect x="302" y="1182" width="476" height="32" rx="4" fill="#1d2732" stroke="#425466" strokeWidth="2" />

          {/* Paku keling baja sepanjang badan mesin */}
          {MACHINE_RIVETS.map(([rx, ry], i) => (
            <circle key={i} cx={rx} cy={ry} r="4.2" fill="#5e7388" stroke="#151d26" strokeWidth="1.4" />
          ))}

          {/* Lapisan bunga es & embun beku menempel di sisi badan mesin */}
          <path
            d="M 304 824 Q 348 846 332 886 Q 364 912 318 946 L 304 946 Z"
            fill="#c6ecff"
            opacity={(0.22 + state.frostCreep * 0.28).toFixed(3)}
          />
          <path
            d="M 776 838 Q 736 864 752 908 Q 726 938 764 972 L 776 972 Z"
            fill="#c6ecff"
            opacity={(0.2 + state.frostCreep * 0.28).toFixed(3)}
          />

          {/* Panel kontrol & stensil "MESIN 3" di bagian depan bawah bak */}
          <rect x="348" y="952" width="384" height="214" rx="6" fill="#1c2631" stroke="#425466" strokeWidth="2.5" />

          {/* Stensil nomor identitas "MESIN 3" */}
          <rect x="444" y="968" width="192" height="44" rx="4" fill="#131b23" stroke="#53687d" strokeWidth="2" />
          <text
            x="540"
            y="998"
            textAnchor="middle"
            fill="#d4e2ee"
            fontFamily="Arial, sans-serif"
            fontSize="26"
            fontWeight="900"
            letterSpacing="4"
          >
            MESIN 3
          </text>

          {/* Kisi ventilasi motor pendingin + baling berputar di baliknya */}
          <rect x="368" y="1028" width="184" height="118" rx="5" fill="#0d141c" stroke="#394959" strokeWidth="2" />
          {[1044, 1062, 1080, 1098, 1116, 1134].map((vy, i) => (
            <line key={i} x1="378" y1={vy} x2="542" y2={vy} stroke="#2a3745" strokeWidth="5" strokeLinecap="round" />
          ))}
          {/* Cahaya dingin samar berdenyut dari dalam kisi motor saat menyala tanpa kabel */}
          {state.machinePower > 0.02 && (
            <rect
              x="374"
              y="1034"
              width="172"
              height="106"
              rx="4"
              fill="#62cfff"
              opacity={(0.12 * ledPulse).toFixed(3)}
            />
          )}

          {/* Pengukur tekanan (pressure gauge) dengan jarum bergetar */}
          <g transform="translate(612, 1066)">
            <circle cx="0" cy="0" r="36" fill="#101821" stroke="#6d8196" strokeWidth="4" />
            <circle cx="0" cy="0" r="29" fill="#d8e3ec" opacity="0.88" />
            {/* Skala gauge */}
            <path d="M -20 12 A 22 22 0 1 1 20 12" fill="none" stroke="#2c3a48" strokeWidth="2.5" />
            <path d="M 8 -19 A 22 22 0 0 1 20 12" fill="none" stroke="#c84336" strokeWidth="3.2" />
            {/* Jarum pengukur */}
            <g transform={`rotate(${gaugeAngle.toFixed(1)})`}>
              <line x1="0" y1="6" x2="0" y2="-22" stroke="#b82420" strokeWidth="3" strokeLinecap="round" />
            </g>
            <circle cx="0" cy="0" r="4.5" fill="#1c2631" />
          </g>

          {/* Lampu indikator daya & tuas sakelar dalam posisi OFF */}
          <g transform="translate(686, 1066)">
            {/* Indikator daya berdenyut biru-es saat mesin menyala sendiri */}
            <circle
              cx="0"
              cy="-14"
              r="14"
              fill="#6fe0ff"
              opacity={(0.36 * ledPulse).toFixed(3)}
            />
            <circle
              cx="0"
              cy="-14"
              r="7.5"
              fill={state.machinePower > 0.05 ? "#9ef0ff" : "#22303c"}
              stroke="#5c7185"
              strokeWidth="2"
            />
            {/* Label OFF & sakelar terputus */}
            <rect x="-14" y="10" width="28" height="34" rx="4" fill="#121a22" stroke="#4a5d70" strokeWidth="2" />
            <rect x="-8" y="26" width="16" height="12" rx="2" fill="#8296aa" />
          </g>

          {/* ---------------- BAK CETAKAN BESI KETIGA + TUTUP BAK + ES BALOK ---------------- */}
          {/* Mulut bak cetakan besi ketiga */}
          <rect
            x={VAT_POS.x}
            y={VAT_POS.y}
            width={VAT_POS.w}
            height={VAT_POS.h}
            rx="6"
            fill="url(#l3VatInterior)"
            stroke="#637b92"
            strokeWidth="4"
          />

          {/* Pendaran dingin dari dalam bak saat tutup terbuka atau mesin menderu */}
          <ellipse
            cx={MACHINE_POS.cx}
            cy={VAT_POS.y + 62}
            rx={174}
            ry={62}
            fill="url(#l3ColdVatGlow)"
            opacity={(0.22 + state.lidOpen * (0.48 + 0.28 * state.iceInVat) * (0.65 + 0.35 * state.machinePower)).toFixed(3)}
          />

          {/* Celah dingin memancar saat tutup masih tertutup namun mesin sudah menyala */}
          {state.lidOpen < 0.25 && state.machinePower > 0.1 && (
            <line
              x1={VAT_POS.x + 8}
              y1={VAT_POS.y + 6}
              x2={VAT_POS.x + VAT_POS.w - 8}
              y2={VAT_POS.y + 6}
              stroke="#ccf2ff"
              strokeWidth="4.5"
              opacity={(0.65 * state.machinePower).toFixed(3)}
            />
          )}

          {/* TUTUP BAK BESI KETIGA (terbuka sendiri di akhir Bagian 1, tetap terbuka di Bagian 2 & 3) */}
          <g>
            {/* Sisi bawah tutup yang terlihat ketika terangkat membuka */}
            {state.lidOpen > 0.03 && (
              <polygon
                points={`${VAT_POS.x - 4},${VAT_POS.y} ${VAT_POS.x + VAT_POS.w + 4},${VAT_POS.y} ${VAT_POS.x + VAT_POS.w - 18},${lidEdgeY} ${VAT_POS.x + 18},${lidEdgeY}`}
                fill="url(#l3SteelLid)"
                stroke="#6b8299"
                strokeWidth="3.5"
              />
            )}
            {/* Permukaan utama tutup besi saat menutup / baru mulai terangkat */}
            {state.lidOpen < 0.92 && (
              <rect
                x={VAT_POS.x - 6}
                y={VAT_POS.y - 4}
                width={VAT_POS.w + 12}
                height={Math.max(12, (VAT_POS.h + 6) * (1 - state.lidOpen))}
                rx="5"
                fill="url(#l3SteelLid)"
                stroke="#667d94"
                strokeWidth="3.5"
              />
            )}
            {/* Engsel berat di tepi belakang bak */}
            <rect x={VAT_POS.x + 36} y={VAT_POS.y - 10} width="26" height="16" rx="2" fill="#526578" />
            <rect x={VAT_POS.x + VAT_POS.w - 62} y={VAT_POS.y - 10} width="26" height="16" rx="2" fill="#526578" />
            {/* Pegangan besi tebal tutup bak */}
            <rect
              x={MACHINE_POS.cx - 46}
              y={state.lidOpen > 0.45 ? lidEdgeY + 12 : VAT_POS.y + (VAT_POS.h - 24) * (1 - state.lidOpen)}
              width="92"
              height="12"
              rx="4"
              fill="#788fa6"
              stroke="#1c2631"
              strokeWidth="2"
            />
          </g>
        </g>

        {/* ---------------- ES BALOK BARU MEMBEKU + GORESAN NAMA "Sari" ---------------- */}
        {iceBlockRoomOpacity > 0.01 && (
          <g
            transform={`translate(${iceInRoomX.toFixed(1)}, ${iceInRoomY.toFixed(1)})`}
            opacity={iceBlockRoomOpacity.toFixed(3)}
          >
            {/* Bayangan es di lantai saat sudah diturunkan pengait */}
            {state.iceDropProgress > 0.4 && (
              <ellipse
                cx="102"
                cy="118"
                rx="118"
                ry="22"
                fill="#050b12"
                opacity={(0.65 * state.iceDropProgress).toFixed(3)}
              />
            )}
            {/* Sisi atas kristal es */}
            <polygon
              points="16,0 188,0 204,26 0,26"
              fill="url(#l3IceTop)"
              stroke="#eefaff"
              strokeWidth="2"
            />
            {/* Sisi depan es balok bening berkilau */}
            <rect
              x="0"
              y="26"
              width="204"
              height="84"
              rx="4"
              fill="url(#l3IceCrystal)"
              stroke="#d7f3ff"
              strokeWidth="2.4"
            />
            {/* Retakan internal alami es balok */}
            <path
              d="M 24 38 L 54 64 L 42 96 M 156 34 L 138 72 L 172 94 M 78 30 L 96 54"
              stroke="#ffffff"
              strokeWidth="1.6"
              fill="none"
              opacity="0.52"
            />
            <polygon points="12,32 76,32 48,102 12,102" fill="#ffffff" opacity="0.16" />

            {/* GORESAN NAMA "Sari" SAMAR DI PERMUKAAN ES BALOK */}
            {state.sariVisibility > 0.02 && (
              <g opacity={state.sariVisibility.toFixed(3)}>
                {/* Pendaran tipis sorot senter pada guratan es */}
                <ellipse cx="102" cy="68" rx="74" ry="28" fill="#ffffff" opacity="0.22" />
                <text
                  x="102"
                  y="80"
                  textAnchor="middle"
                  fill="#0b3450"
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontSize="42"
                  fontStyle="italic"
                  fontWeight="700"
                  letterSpacing="3"
                  opacity="0.62"
                >
                  Sari
                </text>
                <text
                  x="100.5"
                  y="78.5"
                  textAnchor="middle"
                  fill="#f2fbff"
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontSize="42"
                  fontStyle="italic"
                  fontWeight="700"
                  letterSpacing="3"
                  opacity="0.96"
                >
                  Sari
                </text>
                {/* Guratan goresan tajam melintasi permukaan es */}
                <line x1="48" y1="86" x2="156" y2="83" stroke="#eaf9ff" strokeWidth="1.4" opacity="0.72" />
              </g>
            )}
          </g>
        )}

        {/* ---------------- RANTAI KATROL BESI + PENGAIT PENJEPIT ES ---------------- */}
        <g>
          {/* Rel baja I-beam katrol di atas ruang mesin */}
          <rect x="210" y={HOIST_POS.railY - 18} width="660" height="26" fill="#232f3c" stroke="#485a6c" strokeWidth="2.5" />
          <rect x="210" y={HOIST_POS.railY - 8} width="660" height="8" fill="#141c25" />

          {/* Roda troli & blok katrol besi */}
          <rect x={HOIST_POS.cx - 42} y={HOIST_POS.railY - 14} width="84" height="38" rx="5" fill="#324150" stroke="#61758a" strokeWidth="2.5" />
          <circle cx={HOIST_POS.cx - 24} cy={HOIST_POS.railY - 6} r="9" fill="#526578" stroke="#182028" strokeWidth="2" />
          <circle cx={HOIST_POS.cx + 24} cy={HOIST_POS.railY - 6} r="9" fill="#526578" stroke="#182028" strokeWidth="2" />

          {/* Rantai katrol berayun & bergerak turun/meluncur */}
          <g transform={`translate(${HOIST_POS.cx}, ${HOIST_POS.railY + 22}) rotate(${state.hoistSwing.toFixed(2)})`}>
            {/* Mata rantai besi berurutan */}
            {Array.from({ length: chainLinkCount }).map((_, idx) => {
              const ly = idx * 16;
              const isFront = idx % 2 === 0;
              return (
                <rect
                  key={idx}
                  x={isFront ? -6.5 : -3.5}
                  y={ly}
                  width={isFront ? 13 : 7}
                  height={20}
                  rx={isFront ? 5 : 3}
                  fill="none"
                  stroke={isFront ? "#6e8194" : "#445464"}
                  strokeWidth={isFront ? 4.2 : 3.2}
                />
              );
            })}

            {/* Blok pengait & penjepit es besi berat di ujung rantai */}
            <g transform={`translate(0, ${hookY - HOIST_POS.railY - 16})`}>
              {/* Roda puli bawah */}
              <rect x="-18" y="-12" width="36" height="32" rx="6" fill="#2b3845" stroke="#697d91" strokeWidth="2.6" />
              <circle cx="0" cy="4" r="9" fill="#566a7e" stroke="#151d26" strokeWidth="2" />
              {/* Pengait baja lengkung besar */}
              <path
                d="M 0 20 L 0 42 C 0 64, 24 68, 28 50 C 31 38, 18 32, 12 38"
                fill="none"
                stroke="#8599ad"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              {/* Penjepit es balok (ice tongs) menggantung dari pengait */}
              <path
                d={`M 0 54 L ${-56 - (1 - state.iceDropProgress) * 14} 102 L ${-44 - (1 - state.iceDropProgress) * 10} 122`}
                fill="none"
                stroke="#768b9f"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M 0 54 L ${56 + (1 - state.iceDropProgress) * 14} 102 L ${44 + (1 - state.iceDropProgress) * 10} 122`}
                fill="none"
                stroke="#768b9f"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>

        {/* ---------------- MEJA KAYU MANDOR + LACI + BUKU CATATAN LAMA (KANAN) ---------------- */}
        <g>
          {/* Bayangan meja di lantai beton */}
          <ellipse cx={DESK_POS.x} cy="1272" rx="146" ry="22" fill="#05090e" opacity="0.72" />
          {/* Kaki meja kayu tua */}
          <rect x={DESK_POS.x - 118} y={DESK_POS.y - 26} width="18" height="178" fill="#251810" stroke="#473122" strokeWidth="1.5" />
          <rect x={DESK_POS.x + 100} y={DESK_POS.y - 26} width="18" height="178" fill="#251810" stroke="#473122" strokeWidth="1.5" />
          {/* Badan atas meja kayu mandor */}
          <rect
            x={DESK_POS.x - 134}
            y={DESK_POS.y - 46}
            width="268"
            height="104"
            rx="4"
            fill="url(#l3WoodDesk)"
            stroke="#614431"
            strokeWidth="2.5"
          />
          {/* Papan permukaan meja */}
          <polygon
            points={`${DESK_POS.x - 144},${DESK_POS.y - 46} ${DESK_POS.x + 144},${DESK_POS.y - 46} ${DESK_POS.x + 126},${DESK_POS.y - 76} ${DESK_POS.x - 126},${DESK_POS.y - 76}`}
            fill="#563c2b"
            stroke="#72523d"
            strokeWidth="2"
          />

          {/* Laci meja kayu mandor (tertarik keluar di Bagian 2 beat 3) */}
          <g transform={`translate(${(-state.drawerOpen * 26).toFixed(1)}, ${(state.drawerOpen * 22).toFixed(1)})`}>
            {/* Rongga laci gelap saat ditarik */}
            {state.drawerOpen > 0.05 && (
              <polygon
                points={`${DESK_POS.x - 98},${DESK_POS.y - 28} ${DESK_POS.x + 98},${DESK_POS.y - 28} ${DESK_POS.x + 114},${DESK_POS.y - 44} ${DESK_POS.x - 82},${DESK_POS.y - 44}`}
                fill="#140d09"
                stroke="#4a3324"
                strokeWidth="2"
              />
            )}
            <rect
              x={DESK_POS.x - 102}
              y={DESK_POS.y - 26}
              width="204"
              height="64"
              rx="3"
              fill="#422c1f"
              stroke="#684a36"
              strokeWidth="2.2"
            />
            {/* Gagang kuningan laci */}
            <rect x={DESK_POS.x - 24} y={DESK_POS.y + 2} width="48" height="10" rx="4" fill="#b38c4c" stroke="#362413" strokeWidth="1.5" />
          </g>

          {/* BUKU CATATAN LAMA (10 Tahun Lalu — Catatan Seno) */}
          {state.bookOpen > 0.02 && (
            <g
              transform={`translate(${BOOK_POS.cx}, ${BOOK_POS.cy})`}
              opacity={state.bookOpen.toFixed(3)}
            >
              {/* Sorotan cahaya lembut di sekitar buku catatan */}
              {state.bookHighlight > 0.04 && (
                <ellipse
                  cx="0"
                  cy="0"
                  rx="132"
                  ry="88"
                  fill={mixRgba([170, 224, 255], [255, 210, 128], state.warmMemory, 0.24 * state.bookHighlight)}
                />
              )}
              {/* Sampul kulit tua terbuka */}
              <rect x="-102" y="-56" width="204" height="114" rx="5" fill="#2e1e15" stroke="#5d4230" strokeWidth="2.4" />
              {/* Halaman kiri kertas menguning */}
              <path
                d="M -94 -48 Q -46 -54 -2 -44 L -2 50 Q -48 42 -94 48 Z"
                fill="url(#l3PaperOld)"
                stroke="#8c724c"
                strokeWidth="1.6"
              />
              {/* Halaman kanan kertas menguning */}
              <path
                d="M 2 -44 Q 48 -54 94 -48 L 94 48 Q 48 42 2 50 Z"
                fill="url(#l3PaperOld)"
                stroke="#8c724c"
                strokeWidth="1.6"
              />
              {/* Lipatan tengah buku */}
              <line x1="0" y1="-44" x2="0" y2="50" stroke="#6c5334" strokeWidth="2.5" />

              {/* ISI HALAMAN DEPAN (Bagian 2: 10 Tahun Lalu — Pekerja Malam Seno) */}
              {state.bookPageBack < 0.5 && (
                <g opacity={(1 - state.bookPageBack * 2).toFixed(3)}>
                  <text x="-48" y="-26" textAnchor="middle" fill="#46311d" fontFamily="Georgia, serif" fontSize="11.5" fontWeight="700">
                    10 THN LALU
                  </text>
                  <line x1="-84" y1="-18" x2="-12" y2="-18" stroke="#7c6240" strokeWidth="1" />
                  <text x="-48" y="-2" textAnchor="middle" fill="#523b25" fontFamily="Georgia, serif" fontSize="10.5">
                    Shift Malam
                  </text>
                  <text x="-48" y="16" textAnchor="middle" fill="#3a2514" fontFamily="Georgia, serif" fontSize="14" fontWeight="700">
                    Seno
                  </text>
                  <line x1="-80" y1="26" x2="-16" y2="26" stroke="#7c6240" strokeWidth="1" opacity="0.7" />
                  <line x1="-80" y1="36" x2="-24" y2="36" stroke="#7c6240" strokeWidth="1" opacity="0.6" />

                  <text x="48" y="-24" textAnchor="middle" fill="#4e3722" fontFamily="Georgia, serif" fontSize="10.5" fontWeight="700">
                    Mesin Es #3
                  </text>
                  <line x1="12" y1="-16" x2="84" y2="-16" stroke="#7c6240" strokeWidth="1" />
                  <text x="48" y="0" textAnchor="middle" fill="#5a3f28" fontFamily="Georgia, serif" fontSize="9.8">
                    Lembur 00.00
                  </text>
                  <text x="48" y="16" textAnchor="middle" fill="#6e2e24" fontFamily="Georgia, serif" fontSize="10" fontWeight="700">
                    Kedinginan
                  </text>
                  <line x1="14" y1="28" x2="80" y2="28" stroke="#7c6240" strokeWidth="1" opacity="0.7" />
                  <line x1="14" y1="38" x2="68" y2="38" stroke="#7c6240" strokeWidth="1" opacity="0.6" />
                </g>
              )}

              {/* ISI HALAMAN BELAKANG (Bagian 3: Catatan Terakhir Seno untuk Sari) */}
              {state.bookPageBack >= 0.5 && (
                <g opacity={((state.bookPageBack - 0.5) * 2).toFixed(3)}>
                  <text x="-48" y="-26" textAnchor="middle" fill="#4a331d" fontFamily="Georgia, serif" fontSize="10.5" fontWeight="700">
                    Catatan Seno
                  </text>
                  <line x1="-84" y1="-18" x2="-12" y2="-18" stroke="#7c6240" strokeWidth="1" />
                  <text x="-48" y="-1" textAnchor="middle" fill="#3a2312" fontFamily="Georgia, serif" fontSize="13.5" fontStyle="italic" fontWeight="700">
                    Sari demam
                  </text>
                  <text x="-48" y="16" textAnchor="middle" fill="#563c24" fontFamily="Georgia, serif" fontSize="10.5">
                    tinggi malam
                  </text>
                  <text x="-48" y="32" textAnchor="middle" fill="#563c24" fontFamily="Georgia, serif" fontSize="10.5">
                    ini...
                  </text>

                  <text x="48" y="-24" textAnchor="middle" fill="#4e3722" fontFamily="Georgia, serif" fontSize="10.5" fontWeight="700">
                    Cetak 1 Es
                  </text>
                  <line x1="12" y1="-16" x2="84" y2="-16" stroke="#7c6240" strokeWidth="1" />
                  <text x="48" y="2" textAnchor="middle" fill="#4a311c" fontFamily="Georgia, serif" fontSize="10.5" fontStyle="italic">
                    untuk kompres
                  </text>
                  <text x="48" y="20" textAnchor="middle" fill="#3a2312" fontFamily="Georgia, serif" fontSize="12" fontWeight="700">
                    bawa pulang
                  </text>
                  <line x1="16" y1="34" x2="78" y2="34" stroke="#7c6240" strokeWidth="1.2" opacity="0.65" />
                </g>
              )}
            </g>
          )}
        </g>

        {/* ---------------- JEJAK SEPATU KARET BASAH DI LANTAI BETON ---------------- */}
        {state.footprintOpacity > 0.01 &&
          WET_BOOTPRINTS.map(([fx, fy, rot, isRight, revealTime, sc], idx) => {
            const appear = clamp01((state.footprintTime - revealTime) / 0.34);
            if (appear <= 0.01) return null;
            const op = appear * state.footprintOpacity;
            const flip = isRight ? 1 : -1;
            return (
              <g
                key={idx}
                transform={`translate(${fx}, ${fy}) rotate(${rot}) scale(${(sc * flip).toFixed(2)}, ${sc.toFixed(2)})`}
                opacity={op.toFixed(3)}
              >
                {/* Genangan basah tepi sol sepatu */}
                <ellipse cx="0" cy="0" rx="22" ry="38" fill="#08111a" opacity="0.62" />
                {/* Bagian depan sol sepatu karet bergerigi */}
                <ellipse cx="0" cy="-14" rx="14" ry="18" fill="#0d1a26" stroke="#5b88a8" strokeWidth="1.2" opacity="0.9" />
                {/* Tumit sepatu karet */}
                <rect x="-11" y="10" width="22" height="18" rx="6" fill="#0d1a26" stroke="#5b88a8" strokeWidth="1.2" opacity="0.9" />
                {/* Garis alur tapak sepatu karet + kilau basah */}
                <line x1="-9" y1="-20" x2="9" y2="-20" stroke="#8fc4e6" strokeWidth="1.6" opacity="0.55" />
                <line x1="-10" y1="-13" x2="10" y2="-13" stroke="#8fc4e6" strokeWidth="1.6" opacity="0.5" />
                <line x1="-9" y1="-6" x2="9" y2="-6" stroke="#8fc4e6" strokeWidth="1.6" opacity="0.45" />
                <line x1="-8" y1="18" x2="8" y2="18" stroke="#8fc4e6" strokeWidth="1.5" opacity="0.45" />
              </g>
            );
          })}
      </g>

      {/* ==================== ES BALOK DI TEPI SUNGAI (AKHIR BAGIAN 3) ==================== */}
      {rv > 0.05 && state.icePushOutProgress > 0.2 && (
        <g
          transform={`translate(${RIVER_ICE_POS.cx}, ${RIVER_ICE_POS.cy})`}
          opacity={(rv * state.icePushOutProgress).toFixed(3)}
        >
          {/* Bayangan & genangan lelehan es damai di beton tepi sungai */}
          <ellipse cx="0" cy="54" rx="146" ry="28" fill="#071320" opacity="0.58" />
          <ellipse
            cx="0"
            cy="52"
            rx="124"
            ry="20"
            fill={mixRgba([130, 196, 232], [255, 212, 176], dawn, 0.28)}
          />
          {/* Balok es bercahaya tenang di tepi sungai */}
          <g transform="translate(-108, -56)">
            <polygon points="18,0 198,0 216,28 0,28" fill="url(#l3IceTop)" stroke="#f5fcff" strokeWidth="2.2" />
            <rect x="0" y="28" width="216" height="82" rx="5" fill="url(#l3IceCrystal)" stroke="#dff6ff" strokeWidth="2.4" />
            <path d="M 28 38 L 62 70 M 164 36 L 146 78" stroke="#ffffff" strokeWidth="1.8" opacity="0.55" />
            <text
              x="108"
              y="80"
              textAnchor="middle"
              fill="#f4fcff"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontSize="40"
              fontStyle="italic"
              fontWeight="700"
              letterSpacing="3"
              opacity="0.88"
            >
              Sari
            </text>
          </g>
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 4: Lampu gantung kuning berkedip/padam, sorot senter dingin, uap dingin mengepul,
// partikel es melayang, embun napas dingin
// ============================================================================
const Layer4Atmosphere: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const rv = state.riverViewProgress;
  const lampOp = state.lampPower * (1 - rv * 0.85);
  const flashOp = state.flashlightPower * (1 - rv * 0.85);
  const flashOriginX = 540 + Math.sin(t * 1.1) * 14;
  const flashOriginY = 1780;

  // Geometri kerucut sorot senter dingin menuju titik target aktif
  const dx = state.flashlightTargetX - flashOriginX;
  const dy = state.flashlightTargetY - flashOriginY;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const perpX = -dy / dist;
  const perpY = dx / dist;
  const halfSpread = state.flashlightSpread;
  const beamLeftX = state.flashlightTargetX + perpX * halfSpread;
  const beamLeftY = state.flashlightTargetY + perpY * halfSpread;
  const beamRightX = state.flashlightTargetX - perpX * halfSpread;
  const beamRightY = state.flashlightTargetY - perpY * halfSpread;

  // Napas dingin berdenyut teratur (tarik & hembus)
  const breathCycle = 0.5 + 0.5 * Math.sin(t * 2.55);

  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%">
      <defs>
        <linearGradient id="l4LampCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe598" stopOpacity={(0.48 * lampOp).toFixed(3)} />
          <stop offset="48%" stopColor="#ffc857" stopOpacity={(0.18 * lampOp).toFixed(3)} />
          <stop offset="100%" stopColor="#ffaa33" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="l4LampBulbHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7d6" stopOpacity={(0.96 * lampOp).toFixed(3)} />
          <stop offset="35%" stopColor="#ffd26a" stopOpacity={(0.48 * lampOp).toFixed(3)} />
          <stop offset="100%" stopColor="#ff9e24" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="l4FlashBeam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#dff6ff" stopOpacity={(0.44 * flashOp).toFixed(3)} />
          <stop offset="60%" stopColor="#a8e2ff" stopOpacity={(0.22 * flashOp).toFixed(3)} />
          <stop offset="100%" stopColor="#7ccbff" stopOpacity={(0.08 * flashOp).toFixed(3)} />
        </linearGradient>
        <radialGradient id="l4FlashSpot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#eefaff" stopOpacity={(0.42 * flashOp).toFixed(3)} />
          <stop offset="52%" stopColor="#9cdbff" stopOpacity={(0.18 * flashOp).toFixed(3)} />
          <stop offset="100%" stopColor="#58a8dc" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="l4VaporGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e8f7ff" stopOpacity="0.58" />
          <stop offset="55%" stopColor="#b0dcf2" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#72add1" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="l4BreathGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f0faff" stopOpacity="0.52" />
          <stop offset="62%" stopColor="#bce2f7" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#82b8d9" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ---------------- LAMPU GANTUNG KUNING BERAYUN & BERKEDIP/PADAM ---------------- */}
      {rv < 0.85 && (
        <g
          transform={`translate(${LAMP_POS.cx}, ${LAMP_POS.topY}) rotate(${state.lampSway.toFixed(2)})`}
          opacity={(1 - rv * 0.92).toFixed(3)}
        >
          {/* Kerucut cahaya kuning hangat dari tudung lampu */}
          {lampOp > 0.01 && (
            <polygon
              points="-42,208 42,208 430,960 -430,960"
              fill="url(#l4LampCone)"
            />
          )}
          {/* Kabel gantung lampu */}
          <line x1="0" y1="0" x2="0" y2="178" stroke="#182028" strokeWidth="5" />
          {/* Tudung enamel hijau-besi tua */}
          <path
            d="M -18 176 L 18 176 L 56 212 L -56 212 Z"
            fill="#23313d"
            stroke="#506478"
            strokeWidth="2.5"
          />
          <ellipse cx="0" cy="212" rx="56" ry="10" fill={lampOp > 0.05 ? "#ffd87a" : "#1a242e"} opacity="0.72" />
          {/* Bohlam lampu gantung */}
          <circle
            cx="0"
            cy={LAMP_POS.bulbY - LAMP_POS.topY + 10}
            r="14"
            fill={lampOp > 0.04 ? "#fff2c2" : "#303d4a"}
          />
          {lampOp > 0.01 && (
            <circle
              cx="0"
              cy={LAMP_POS.bulbY - LAMP_POS.topY + 10}
              r={104}
              fill="url(#l4LampBulbHalo)"
            />
          )}
        </g>
      )}

      {/* ---------------- SOROT SENTER DINGIN DINAMIS ---------------- */}
      {flashOp > 0.01 && (
        <g>
          <polygon
            points={`${flashOriginX - 24},${flashOriginY} ${flashOriginX + 24},${flashOriginY} ${beamRightX.toFixed(1)},${beamRightY.toFixed(1)} ${beamLeftX.toFixed(1)},${beamLeftY.toFixed(1)}`}
            fill="url(#l4FlashBeam)"
          />
          <ellipse
            cx={state.flashlightTargetX}
            cy={state.flashlightTargetY}
            rx={halfSpread * 1.08}
            ry={halfSpread * 0.88}
            fill="url(#l4FlashSpot)"
          />
        </g>
      )}

      {/* ---------------- KEPULAN UAP DINGIN PUTIH BERLAPIS ---------------- */}
      {VAPOR_PLUMES.map(([cx, baseY, rx, ry, riseSpeed, driftX, phase, baseOp], i) => {
        const cycle = (t * 0.26 + phase) % 1;
        const py = baseY - cycle * riseSpeed * 3.8;
        const px = cx + Math.sin(t * 0.65 + phase * 3) * driftX + cycle * driftX * 0.7;
        const scale = 0.72 + cycle * 0.68;
        const fadeEnv = Math.sin(cycle * Math.PI);
        const op = baseOp * fadeEnv * state.vaporIntensity;
        if (op <= 0.008) return null;
        return (
          <ellipse
            key={i}
            cx={px.toFixed(1)}
            cy={py.toFixed(1)}
            rx={(rx * scale).toFixed(1)}
            ry={(ry * scale).toFixed(1)}
            fill="url(#l4VaporGrad)"
            opacity={op.toFixed(3)}
          />
        );
      })}

      {/* ---------------- PARTIKEL ES HALUS & DEBU DINGIN MELAYANG ---------------- */}
      {FROST_MOTES.map(([x, y, r, dxM, dyM, phase, baseOp], i) => {
        const mx = x + Math.sin(t * 0.62 + phase) * dxM;
        const my = y + Math.cos(t * 0.48 + phase * 1.3) * dyM;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + phase * 2.4);
        const lightBoost = 0.35 + 0.45 * state.vaporIntensity + 0.3 * Math.max(lampOp, flashOp);
        const moteColor = mixRgba([206, 240, 255], [255, 232, 178], state.warmMemory * 0.75 + lampOp * 0.25, baseOp * twinkle * lightBoost);
        return (
          <circle
            key={i}
            cx={mx.toFixed(1)}
            cy={my.toFixed(1)}
            r={r}
            fill={moteColor}
          />
        );
      })}

      {/* ---------------- EMBUN NAPAS DINGIN (SAAT HAWA MEMBEKU) ---------------- */}
      {state.breathIntensity > 0.02 && (
        <g opacity={(state.breathIntensity * (0.35 + 0.65 * breathCycle)).toFixed(3)}>
          {BREATH_PUFFS.map(([ox, oy, rx, ry, phase], i) => {
            const p = (t * 0.46 + phase) % 1;
            const bx = 540 + ox * (0.8 + p * 1.2) + Math.sin(t * 1.2 + phase) * 18;
            const by = 1448 + oy - p * 165;
            const env = Math.sin(p * Math.PI);
            return (
              <ellipse
                key={i}
                cx={bx.toFixed(1)}
                cy={by.toFixed(1)}
                rx={(rx * (0.7 + p * 0.8)).toFixed(1)}
                ry={(ry * (0.7 + p * 0.75)).toFixed(1)}
                fill="url(#l4BreathGrad)"
                opacity={(env * 0.72).toFixed(3)}
              />
            );
          })}
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 5 (FOREGROUND BURAM): Tepi es balok sangat dekat + kristal embun beku di lensa kamera
// ============================================================================
const Layer5Foreground: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const frostOp = clamp01(0.18 + state.frostCreep * 0.82);
  const dawn = state.dawnProgress;

  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%">
      <defs>
        <linearGradient id="l5IceEdgeLeft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bceaff" stopOpacity="0.46" />
          <stop offset="55%" stopColor="#4c83a6" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#091522" stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id="l5IceEdgeRight" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b0e4ff" stopOpacity="0.4" />
          <stop offset="58%" stopColor="#3c6e8f" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#08121e" stopOpacity="0.78" />
        </linearGradient>
        <radialGradient id="l5FrostCorner" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e4f7ff" stopOpacity="0.56" />
          <stop offset="55%" stopColor="#8ecae8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#366380" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Tepi sudut es balok sangat dekat di kiri & kanan bawah (foreground buram DoF) */}
      <polygon
        points="-60,1260 116,1338 172,1586 128,1960 -60,1960"
        fill="url(#l5IceEdgeLeft)"
        opacity={(0.78 - dawn * 0.35).toFixed(3)}
      />
      <line
        x1="114"
        y1="1340"
        x2="168"
        y2="1584"
        stroke="#ddf5ff"
        strokeWidth="5"
        opacity={(0.36 * frostOp).toFixed(3)}
      />
      <polygon
        points="1140,1318 968,1404 926,1648 978,1960 1140,1960"
        fill="url(#l5IceEdgeRight)"
        opacity={(0.74 - dawn * 0.35).toFixed(3)}
      />
      <line
        x1="968"
        y1="1404"
        x2="928"
        y2="1644"
        stroke="#d8f2ff"
        strokeWidth="4.5"
        opacity={(0.32 * frostOp).toFixed(3)}
      />

      {/* Lapisan embun beku menjalar dari tepi lensa kamera saat suhu membeku */}
      <g opacity={frostOp.toFixed(3)}>
        <ellipse cx="32" cy="140" rx="220" ry="260" fill="url(#l5FrostCorner)" opacity="0.44" />
        <ellipse cx="1048" cy="150" rx="220" ry="260" fill="url(#l5FrostCorner)" opacity="0.44" />
        <ellipse cx="24" cy="1760" rx="240" ry="280" fill="url(#l5FrostCorner)" opacity="0.48" />
        <ellipse cx="1056" cy="1760" rx="240" ry="280" fill="url(#l5FrostCorner)" opacity="0.48" />

        {/* Kristal embun beku berbentuk bintang es di pinggir lensa */}
        {LENS_FROST_CRYSTALS.map(([cx, cy, size, rot, op], i) => {
          const pulse = 0.84 + 0.16 * Math.sin(t * 1.1 + i * 0.7);
          return (
            <g
              key={i}
              transform={`translate(${cx}, ${cy}) rotate(${rot})`}
              opacity={(op * pulse).toFixed(3)}
            >
              <line x1={-size} y1="0" x2={size} y2="0" stroke="#e4f7ff" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="0" y1={-size} x2="0" y2={size} stroke="#e4f7ff" strokeWidth="2.4" strokeLinecap="round" />
              <line
                x1={-size * 0.7}
                y1={-size * 0.7}
                x2={size * 0.7}
                y2={size * 0.7}
                stroke="#bce6ff"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <line
                x1={size * 0.7}
                y1={-size * 0.7}
                x2={-size * 0.7}
                y2={size * 0.7}
                stroke="#bce6ff"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="0" cy="0" r={size * 0.18} fill="#eefaff" opacity="0.7" />
            </g>
          );
        })}
      </g>

      {/* Partikel bokeh kabut es sangat dekat lensa kamera */}
      {FORE_ICE_BOKEH.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const bx = x + Math.sin(t * 0.52 + phase) * dx;
        const by = y + Math.cos(t * 0.44 + phase * 1.2) * dy;
        const op = baseOp * (0.65 + 0.55 * state.vaporIntensity);
        return (
          <circle
            key={i}
            cx={bx.toFixed(1)}
            cy={by.toFixed(1)}
            r={r}
            fill={mixRgba([208, 242, 255], [255, 224, 184], dawn * 0.7, op)}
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
// KOMPONEN UTAMA: Cerita #20 MESIN ES BALOK MENYALA SENDIRI (Bagian 1, 2, 3)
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

  const freezePulse =
    state.frostCreep *
    (0.08 + 0.06 * Math.sin(t * 2.2)) *
    (1 - state.warmMemory * 0.65) *
    (1 - state.dawnProgress * 0.85);

  return (
    <AbsoluteFill style={{ backgroundColor: "#04080f", overflow: "hidden" }}>
      {/* LAPIS 1: Langit malam berawan bulan pucat, sungai gelap memantulkan bulan, siluet pohon & perahu jauh, kabut sungai */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.SKY)}>
        <Layer1SkyRiver t={t} state={state} />
      </div>

      {/* LAPIS 2: Bangunan pabrik es tua dinding bata/papan, atap seng, jendela berembun beku, tumpukan es teras, tepi sungai */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.FACTORY)}>
        <Layer2FactoryShell t={t} state={state} />
      </div>

      {/* LAPIS 3 (TAJAM): Ruang mesin — Mesin Pendingin Ketiga, Bak Ketiga & tutup terbuka, kabel tercabut, es nama Sari, katrol, meja & buku, jejak basah, pintu besi */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.MACHINE)}>
        <Layer3EngineRoom t={t} state={state} />
      </div>

      {/* LAPIS 4: Lampu gantung kuning berkedip/padam, sorot senter dingin, uap dingin mengepul, partikel melayang, embun napas */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.ATMOSPHERE)}>
        <Layer4Atmosphere t={t} state={state} />
      </div>

      {/* LAPIS 5 (foreground buram): Tepi es balok sangat dekat + kristal embun beku di lensa kamera */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.FOREGROUND)}>
        <Layer5Foreground t={t} state={state} />
      </div>

      {/* Nuansa hangat samar kenangan Seno-Sari & fajar tenang akhir Bagian 3 */}
      {(state.warmMemory > 0.01 || state.dawnProgress > 0.01) && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 84% 72% at 50% 48%, rgba(255,204,132,${(0.14 * state.warmMemory + 0.17 * state.dawnProgress).toFixed(3)}) 0%, rgba(255,168,94,0) 78%)`,
          }}
        />
      )}

      {/* Nuansa beku biru dingin berdenyut saat hawa ruang mesin membeku */}
      {freezePulse > 0.008 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 80% 68% at 50% 48%, rgba(164,226,255,0) 34%, rgba(124,198,242,${freezePulse.toFixed(3)}) 84%, rgba(188,236,255,${(freezePulse * 1.35).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Vignette sinematik mengarah ke mesin ketiga (50% 48%) + gradasi atas/bawah untuk caption */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse 74% 64% at 50% 48%, rgba(0,0,0,0) 36%, rgba(3,6,11,0.52) 78%, rgba(2,4,8,0.86) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(to bottom, rgba(2,5,9,0.44) 0%, rgba(2,5,9,0) 14%, rgba(2,5,9,0) 76%, rgba(2,5,9,0.8) 100%)",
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
          MESIN ES BALOK
          <br />
          MENYALA SENDIRI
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
