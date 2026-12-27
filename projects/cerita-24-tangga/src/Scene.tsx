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
  CORRIDOR: { parallax: 0.36, scaleStart: 1.03, scaleEnd: 1.25, blur: 0.8 },
  HERO: { parallax: 0.64, scaleStart: 1.04, scaleEnd: 1.5, blur: 0 },
  ATMOSPHERE: { parallax: 1.0, scaleStart: 1.05, scaleEnd: 1.64, blur: 0.35 },
  FOREGROUND: { parallax: 1.48, scaleStart: 1.06, scaleEnd: 1.8, blur: 3.5 },
} as const;

// Titik fokus kamera mengarah ke koridor lantai tujuh (50% 47%)
const CAMERA_ORIGIN = "50% 47%";

// Koordinat kunci adegan konsisten antar-bagian (kanvas vertikal 1080x1920)
const WINDOW_POS = { x: 476, y: 556, w: 128, h: 356, cx: 540 } as const;
const MOON_POS = { cx: 548, cy: 642, r: 38 } as const;
const LIFT_POS = { x: 112, y: 596, w: 224, h: 708, cx: 224, indY: 540 } as const;
const CALL_BTN_POS = { x: 354, y: 958 } as const;
const PHOTO_POS = { x: 374, y: 694, w: 96, h: 132, cx: 422, cy: 760 } as const;
const DOOR_POS = { x: 646, y: 580, w: 256, h: 726, cx: 774 } as const;
const DOOR_HANDLE_POS = { x: 688, y: 974 } as const;
const KEY_REST_POS = { x: 224, y: 1252 } as const;
const PADLOCK_POS = { x: 696, y: 1004 } as const;

// Bintang malam di balik jendela ujung koridor: [x, y, r, baseOp, phase]
const NIGHT_STARS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [444, 540, 1.4, 0.42, 0.4],
  [486, 588, 1.5, 0.48, 1.2],
  [512, 562, 1.3, 0.4, 2.5],
  [578, 574, 1.6, 0.46, 0.9],
  [608, 608, 1.4, 0.42, 3.1],
  [492, 694, 1.3, 0.36, 1.8],
  [596, 682, 1.5, 0.38, 2.9],
  [468, 742, 1.2, 0.32, 0.7],
  [572, 738, 1.3, 0.34, 4.0],
  [626, 548, 1.4, 0.38, 2.1],
  [456, 636, 1.3, 0.36, 3.6],
  [618, 748, 1.2, 0.3, 1.5],
];

// Awan malam tipis melintas di balik jendela: [cx, cy, rx, ry, speed, phase, opacity]
const NIGHT_CLOUDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [460, 628, 118, 24, 3.8, 0.2, 0.42],
  [582, 668, 134, 26, 3.1, 1.6, 0.38],
  [514, 734, 146, 28, 4.2, 2.9, 0.34],
  [432, 792, 128, 24, 3.4, 0.9, 0.3],
  [604, 588, 120, 22, 2.8, 2.2, 0.32],
];

// Deretan 6 lampu dinding kuning koridor (indeks 0 terjauh -> indeks 5 terdekat):
// [x, y, scale, side (-1 kiri, 1 kanan)]
const WALL_SCONCES: ReadonlyArray<readonly [number, number, number, number]> = [
  [446, 648, 0.56, -1],
  [634, 648, 0.56, 1],
  [386, 616, 0.76, -1],
  [694, 616, 0.76, 1],
  [92, 544, 1.0, -1],
  [988, 544, 1.0, 1],
];

// Motif wajik pudar di tengah karpet merah (perspektif dari ujung koridor ke depan)
const CARPET_DIAMONDS: ReadonlyArray<readonly [number, number, number]> = [
  [1078, 52, 16],
  [1132, 70, 22],
  [1198, 92, 28],
  [1280, 118, 36],
  [1382, 150, 46],
  [1506, 188, 58],
  [1656, 232, 72],
];

// Jejak kaki berdebu di karpet merah menuju lift (8 langkah dari pintu darurat ke depan lift):
// [x, y, rotDeg, scale, isRight]
const CORRIDOR_FOOTPRINTS: ReadonlyArray<
  readonly [number, number, number, number, boolean]
> = [
  [742, 1340, -104, 0.92, true],
  [668, 1372, -96, 0.96, false],
  [596, 1344, -90, 0.94, true],
  [522, 1378, -86, 0.98, false],
  [452, 1346, -82, 0.95, true],
  [378, 1378, -86, 0.99, false],
  [308, 1342, -74, 0.95, true],
  [244, 1358, -42, 0.96, false],
];

// Jejak kaki berdebu menuruni tangga darurat gelap di balik pintu (Bagian 3 sent 7):
// [x, y, rotDeg, scale]
const STAIR_FOOTPRINTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [746, 1266, 14, 0.72],
  [778, 1218, 12, 0.66],
  [752, 1172, 10, 0.6],
  [782, 1126, 8, 0.54],
  [758, 1084, 6, 0.48],
  [784, 1044, 4, 0.42],
];

// Kepulan debu keluar dari celah bawah pintu besi (Bagian 1 sent 7-8):
// [dx, dy, rx, ry, driftX, riseY, phase]
const DOOR_GAP_DUST: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [-86, 4, 34, 12, -26, -18, 0.2],
  [-48, 8, 42, 14, -18, -24, 1.1],
  [-12, 6, 48, 15, -8, -28, 2.0],
  [26, 8, 40, 13, 14, -22, 0.7],
  [64, 4, 36, 12, 24, -16, 2.6],
  [-30, 12, 32, 11, -22, -32, 1.7],
  [12, 10, 34, 11, 10, -34, 3.2],
  [48, 12, 28, 10, 20, -26, 0.5],
];

// Kabut debu tipis melayang di koridor (Lapis 4):
// [cx, baseY, rx, ry, driftX, riseY, phase, baseOp]
const CORRIDOR_DUST_HAZE: ReadonlyArray<
  readonly [number, number, number, number, number, number, number, number]
> = [
  [210, 960, 250, 58, 28, -10, 0.4, 0.24],
  [540, 910, 290, 62, -22, -12, 1.5, 0.28],
  [850, 980, 260, 58, 24, -10, 2.6, 0.24],
  [340, 1190, 310, 66, -26, -12, 0.9, 0.26],
  [680, 1220, 320, 68, 24, -10, 2.1, 0.28],
  [530, 1380, 360, 74, -20, -8, 3.2, 0.24],
  [540, 740, 210, 48, 18, -10, 1.1, 0.22],
];

// Partikel debu halus melayang di sorot lampu/senter (Lapis 4):
// [x, y, r, dx, dy, phase, baseOp]
const FLOATING_DUST_MOTES: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [156, 610, 2.2, 18, -14, 0.3, 0.58],
  [234, 720, 2.5, -14, -18, 1.2, 0.66],
  [318, 650, 2.1, 16, -16, 2.1, 0.62],
  [412, 742, 2.6, -16, -18, 0.8, 0.72],
  [486, 672, 2.4, 18, -14, 2.9, 0.7],
  [546, 784, 2.7, -14, -20, 1.6, 0.76],
  [618, 696, 2.3, 16, -18, 3.5, 0.72],
  [712, 772, 2.8, -18, -16, 0.6, 0.76],
  [794, 684, 2.5, 20, -18, 2.4, 0.72],
  [878, 816, 2.4, -16, -20, 4.1, 0.66],
  [214, 948, 2.4, 16, -18, 3.1, 0.66],
  [348, 1020, 2.2, -18, -14, 4.4, 0.62],
  [468, 976, 2.7, 14, -20, 1.9, 0.74],
  [564, 926, 2.6, -12, -22, 2.6, 0.78],
  [656, 1012, 2.5, 16, -18, 1.0, 0.74],
  [752, 1068, 2.8, -16, -16, 3.8, 0.76],
  [842, 992, 2.4, 14, -20, 1.7, 0.7],
  [924, 1084, 2.2, -18, -14, 4.2, 0.6],
  [184, 1182, 2.5, 18, -18, 0.5, 0.62],
  [298, 1244, 2.6, -14, -16, 2.2, 0.7],
  [428, 1288, 2.3, 16, -18, 3.3, 0.64],
  [548, 1216, 2.7, -12, -18, 1.4, 0.72],
  [694, 1268, 2.8, 18, -16, 4.6, 0.76],
  [788, 1296, 2.9, -16, -20, 2.7, 0.8],
  [864, 1248, 2.5, 14, -18, 0.9, 0.72],
  [512, 594, 2.1, -14, -12, 1.3, 0.62],
  [582, 622, 2.3, 16, -14, 3.6, 0.62],
  [486, 1368, 2.4, -14, -16, 3.9, 0.58],
  [622, 1384, 2.5, 12, -14, 1.8, 0.58],
  [734, 1326, 2.7, -14, -22, 0.4, 0.76],
];

// Partikel debu lensa & bokeh foreground (Lapis 5): [x, y, r, dx, dy, phase, opacity]
const FORE_LENS_DUST: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [104, 392, 12.0, 20, -18, 0.4, 0.16],
  [248, 694, 9.5, -16, -16, 1.7, 0.14],
  [884, 448, 13.0, 22, -20, 2.8, 0.17],
  [952, 924, 10.5, -18, -18, 4.1, 0.15],
  [162, 1284, 12.5, 22, -22, 1.1, 0.16],
  [814, 1348, 9.0, -14, -18, 3.3, 0.14],
  [516, 296, 8.5, 16, -14, 5.0, 0.13],
  [654, 1212, 10.2, -20, -18, 0.9, 0.14],
  [86, 864, 11.0, 18, -16, 2.3, 0.15],
  [986, 1418, 9.8, -20, -18, 4.5, 0.14],
  [364, 1442, 8.2, 14, -16, 1.9, 0.12],
  [742, 344, 10.0, -16, -14, 3.7, 0.13],
];

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const easeInOut = (x: number): number => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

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

const BOUNDS1 = getSentBounds(WORDS1);
const BOUNDS2 = getSentBounds(WORDS2);
const BOUNDS3 = getSentBounds(WORDS3);

// Susun keyframe waktu kamera per kalimat dengan jeda transisi minimal 0.55s agar pan/zoom selalu halus
const buildCamTimes = (starts: readonly number[], ends: readonly number[]): number[] => {
  const out: number[] = [-3.0];
  for (let i = 0; i < starts.length; i++) {
    const prev = out[out.length - 1];
    const startKey = i === 0 ? starts[i] : Math.max(starts[i], Math.min(ends[i] - 0.35, prev + 0.55));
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
  sconcePowers: readonly [number, number, number, number, number, number];
  liftFloor: number; // 1..8 (floating point untuk jarum dial halus, dibulatkan untuk angka)
  liftOpen: number; // 0..1 bukaan pintu lift kuningan
  liftChimeGlow: number; // 0..1 pendar lembut saat lift berdenting
  callButtonGlow: number; // 0..1 lampu tombol lift saat ditekan
  photoGlow: number; // 0..1 sorotan lembut ke foto lama berbingkai
  photoFireGlow: number; // 0..1 siluet samar kebakaran hotel lama di dalam foto
  doorOpen: number; // 0..1 bukaan pintu besi tangga darurat (0.85 saat terbuka penuh/disandarkan)
  doorPropped: number; // 0..1 ganjal pintu disandarkan terbuka (Bagian 3 sent 5+)
  handleVibrate: number; // 0..1 getaran gagang pintu darurat (Bagian 1 sent 9)
  doorStepRipple: number; // 0..1 riak getar samar langkah/ketukan dari balik pintu
  padlockLocked: number; // 1 terkunci, 0 terbuka
  padlockFall: number; // 0 terpasang di rantai, 1 jatuh ke lantai
  chainLoose: number; // 0 terikat kencang, 1 terlepas longgar
  keyVisible: number; // 0..1 visibilitas kunci besi berkarat besar
  keyX: number;
  keyY: number;
  keyRot: number;
  keyScale: number;
  keyGlow: number;
  doorDustOut: number; // 0..1 debu beterbangan dari celah bawah pintu besi
  flashlightPower: number; // 0..1 sorot senter menyapu pintu/karpet (Bagian 1 sent 7-10)
  flashlightX: number;
  flashlightY: number;
  corridorFootprints: number; // 0..8 jumlah jejak kaki berdebu di karpet menuju lift
  corridorFootprintsOp: number; // 0..1 opasitas jejak karpet (memudar di Bagian 3 sent 7)
  stairFootprints: number; // 0..6 jumlah jejak kaki berdebu menuruni tangga
  stairFootprintsOp: number; // 0..1 opasitas jejak tangga (muncul lalu memudar Bagian 3 sent 7)
  dustDensity: number; // 0..1 kepadatan kabut debu koridor
  warmPeace: number; // 0..1 suasana hangat tenang akhir Bagian 3
  dreadDim: number; // 0..0.62 penggelapan dramatis
  coldPulse: number; // 0..1 pendar dingin mencekam
}

const computeSceneState = (part: number, t: number, narTime: number): SceneState => {
  const nt = Math.max(-3, narTime);
  const breatheX = Math.sin(t * 0.52) * 3.0;
  const breatheY = Math.cos(t * 0.41) * 2.2;

  // --- BAGIAN 1: KORIDOR HOTEL TUA LANTAI 7, LIFT BERHENTI 7, DEBU, GAGANG BERGETAR, JEJAK ---
  if (part === 1) {
    const s = BOUNDS1.starts;
    const e = BOUNDS1.ends;
    const camTimes = buildCamTimes(s, e);
    const camX =
      smoothTimeline(nt, camTimes, [
        18, 12, -10, -148, -220, -242, -264, -228, -210, 224, 276, -158, -226, 68, 92, -210, -248,
        -256, -246, -212, -196, -78, 128, 152,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        14, 12, 0, -10, -28, -42, -52, 86, 134, 88, 108, 12, -8, 42, 64, -238, -298, -314, -304,
        -62, -46, -258, -242, -232,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.06, 0.08, 0.16, 0.34, 0.48, 0.58, 0.68, 0.64, 0.56, 0.48, 0.62, 0.48, 0.58, 0.38, 0.32,
      0.56, 0.72, 0.78, 0.74, 0.72, 0.78, 0.44, 0.34, 0.3,
    ]);

    // Lampu dinding menyala kuning redup stabil (tanpa flicker kasar, hanya redup pelan)
    const baseLamp = smoothTimeline(
      nt,
      [-3.0, s[4], s[7], s[9], e[10]],
      [0.78, 0.74, 0.56, 0.48, 0.44]
    );
    const sconcePowers: [number, number, number, number, number, number] = [
      baseLamp * 0.85,
      baseLamp * 0.88,
      baseLamp * 0.92,
      baseLamp * 0.94,
      baseLamp,
      baseLamp * 0.96,
    ];

    // Indikator lift turun halus dan berhenti di angka 7 pada sent 4
    const liftFloor = smoothTimeline(nt, [-3.0, s[4] - 0.4, s[4] + 0.2, s[4] + 1.45, e[10]], [
      8, 8, 7.85, 7, 7,
    ]);
    const liftChimeGlow = smoothTimeline(
      nt,
      [s[4] + 1.15, s[4] + 1.55, e[4], e[4] + 0.7],
      [0, 0.86, 0.62, 0.12]
    );

    // Sorot senter menyapu pintu besi -> celah bawah -> gagang -> jejak karpet (sent 7-10)
    const flashlightPower = smoothTimeline(
      nt,
      [s[7] - 0.35, s[7] + 0.35, e[8], e[9], e[10], e[10] + 1.5],
      [0, 0.92, 0.96, 0.94, 0.9, 0.78]
    );
    const flashlightX =
      smoothTimeline(
        nt,
        [s[7], s[7] + 1.2, s[8], e[8], s[9] + 0.5, e[9], s[10], e[10]],
        [784, 774, 756, 738, 694, 688, 640, 310]
      ) +
      Math.sin(t * 1.8) * 6;
    const flashlightY =
      smoothTimeline(
        nt,
        [s[7], s[7] + 1.2, s[8], e[8], s[9] + 0.5, e[9], s[10], e[10]],
        [1080, 1296, 1308, 1316, 984, 976, 1344, 1354]
      ) +
      Math.cos(t * 1.5) * 4;

    // Debu beterbangan dari celah bawah pintu besi (sent 7-8)
    const doorDustOut = smoothTimeline(
      nt,
      [s[7] + 0.6, s[8] - 0.1, s[8] + 0.8, e[8] + 0.2, s[9] + 0.8],
      [0, 0.38, 0.98, 0.86, 0.22]
    );

    // Gagang pintu darurat bergetar halus tanpa disentuh (sent 9)
    const handleVibrate = smoothTimeline(
      nt,
      [s[9] - 0.15, s[9] + 0.4, e[9] - 0.2, e[9] + 0.45],
      [0, 1, 0.92, 0]
    );

    // Suara langkah samar dari balik pintu darurat (sent 5)
    const stepWave = Math.pow(0.5 + 0.5 * Math.sin((nt - s[5]) * 4.4), 2);
    const doorStepRipple =
      smoothTimeline(nt, [s[5] - 0.1, s[5] + 0.4, e[5], e[5] + 0.4], [0, 0.85, 0.7, 0]) * stepWave;

    // Jejak kaki berdebu muncul satu per satu di karpet menuju lift (sent 10)
    const corridorFootprints = smoothTimeline(
      nt,
      [s[10] - 0.1, s[10] + 0.1, e[10] - 0.1, e[10] + 0.6],
      [0, 0.6, 8, 8]
    );

    return {
      camX,
      camY,
      dolly,
      sconcePowers,
      liftFloor,
      liftOpen: 0,
      liftChimeGlow,
      callButtonGlow: 0.12,
      photoGlow: smoothTimeline(nt, [s[6] - 0.2, s[6] + 0.5, e[6], e[6] + 0.5], [0.1, 0.52, 0.45, 0.12]),
      photoFireGlow: smoothTimeline(nt, [s[6], s[6] + 0.9, e[6] + 0.3], [0, 0.32, 0]),
      doorOpen: 0,
      doorPropped: 0,
      handleVibrate,
      doorStepRipple,
      padlockLocked: 1,
      padlockFall: 0,
      chainLoose: 0,
      keyVisible: 0,
      keyX: KEY_REST_POS.x,
      keyY: KEY_REST_POS.y,
      keyRot: -24,
      keyScale: 1,
      keyGlow: 0,
      doorDustOut,
      flashlightPower,
      flashlightX,
      flashlightY,
      corridorFootprints,
      corridorFootprintsOp: corridorFootprints > 0.05 ? 1 : 0,
      stairFootprints: 0,
      stairFootprintsOp: 0,
      dustDensity: smoothTimeline(nt, [-3, s[5], s[8], e[10]], [0.46, 0.6, 0.92, 0.84]),
      warmPeace: 0,
      dreadDim: smoothTimeline(nt, [-3, s[4], s[7], s[9], e[10], e[10] + 1.5], [0.05, 0.1, 0.2, 0.24, 0.28, 0.34]),
      coldPulse: smoothTimeline(nt, [s[4], s[5], s[8], s[9], e[10]], [0.08, 0.36, 0.64, 0.84, 0.88]),
    };
  }

  // --- BAGIAN 2: TOMBOL LIFT, FOTO HOTEL TERBAKAR, LIFT TERBUKA + KUNCI, LAMPU PADAM ---
  if (part === 2) {
    const s = BOUNDS2.starts;
    const e = BOUNDS2.ends;
    const camTimes = buildCamTimes(s, e);
    const camX =
      smoothTimeline(nt, camTimes, [
        212, 232, 260, 152, 168, 178, 184, 154, -148, -214, -228, -248, -256, -42, 32, 224, 266,
        282, 294, 214, 182, 24, 0, 0,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        -38, -44, -56, 134, 158, 174, 182, 144, 18, -22, -32, -62, -74, 12, -16, -24, -44, -212,
        -256, -278, -284, -12, 8, 12,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.34, 0.38, 0.5, 0.56, 0.68, 0.78, 0.84, 0.74, 0.52, 0.58, 0.64, 0.74, 0.8, 0.28, 0.22, 0.46,
      0.58, 0.72, 0.8, 0.62, 0.54, 0.16, 0.08, 0.06,
    ]);

    // Tombol lift ditekan berulang kali (sent 0)
    const pressWave = 0.45 + 0.55 * Math.sin(t * 5.2);
    const callButtonGlow =
      smoothTimeline(nt, [-3, s[0], e[0], e[0] + 0.6], [0.25, 0.95, 0.9, 0.2]) * pressWave + 0.15;

    // Foto lama menyorot & berpendar dengan siluet hotel terbakar samar (sent 1-4)
    const photoGlow = smoothTimeline(
      nt,
      [s[1] - 0.4, s[1] + 0.5, s[2] + 0.4, s[3] + 0.5, e[3] + 0.5, e[4]],
      [0.12, 0.88, 1.0, 0.95, 0.62, 0.18]
    );
    const photoFireGlow = smoothTimeline(
      nt,
      [s[1] + 0.6, s[2] + 0.4, s[3] + 0.6, s[4] + 0.4, e[4] + 0.2],
      [0, 0.92, 1.0, 0.68, 0.06]
    );

    // Riak ketukan pelan dari balik pintu darurat pada sent 4
    const k1 = Math.exp(-Math.pow((nt - (s[4] + 0.6)) / 0.24, 2));
    const k2 = Math.exp(-Math.pow((nt - (s[4] + 1.3)) / 0.24, 2));
    const k3 = Math.exp(-Math.pow((nt - (s[4] + 2.0)) / 0.28, 2));
    const doorStepRipple = clamp01(k1 + k2 + k3);

    // Lift berdenting & pintunya terbuka perlahan (sent 7)
    const liftChimeGlow = smoothTimeline(
      nt,
      [s[7] - 0.1, s[7] + 0.45, s[7] + 1.2, e[7] + 0.5],
      [0.12, 1.0, 0.72, 0.28]
    );
    const liftOpen = smoothTimeline(nt, [s[7] + 0.45, e[7] + 0.2], [0, 1]);

    // Kunci besi berkarat besar tergeletak di lantai lift (terlihat saat pintu lift terbuka, sent 7-10)
    const keyVisible = smoothTimeline(nt, [s[7] + 0.55, s[8] + 0.15], [0, 1]);
    const keyGlow = smoothTimeline(nt, [s[8] - 0.2, s[8] + 0.5, e[8] + 0.4, s[10]], [0.2, 0.92, 0.78, 0.25]);

    // Lampu koridor padam satu per satu secara bertahap dari ujung (indeks 0 -> 5) di sent 10
    const offSpan = Math.max(1.8, e[10] - s[10]);
    const lampOff = (idx: number): number => {
      const startOff = s[10] + (idx / 6) * (offSpan * 0.78);
      const endOff = startOff + 0.56;
      const base = smoothTimeline(nt, [-3, s[7], s[10] - 0.1], [0.74, 0.66, 0.64]);
      return base * (1 - easeInOut((nt - startOff) / (endOff - startOff)));
    };
    const sconcePowers: [number, number, number, number, number, number] = [
      lampOff(0),
      lampOff(1),
      lampOff(2),
      lampOff(3),
      lampOff(4),
      lampOff(5),
    ];

    return {
      camX,
      camY,
      dolly,
      sconcePowers,
      liftFloor: 7,
      liftOpen,
      liftChimeGlow,
      callButtonGlow: clamp01(callButtonGlow),
      photoGlow,
      photoFireGlow,
      doorOpen: 0,
      doorPropped: 0,
      handleVibrate: 0,
      doorStepRipple,
      padlockLocked: 1,
      padlockFall: 0,
      chainLoose: 0,
      keyVisible,
      keyX: KEY_REST_POS.x,
      keyY: KEY_REST_POS.y,
      keyRot: -22,
      keyScale: 1,
      keyGlow,
      doorDustOut: 0,
      flashlightPower: 0,
      flashlightX: DOOR_POS.cx,
      flashlightY: DOOR_POS.y + DOOR_POS.h,
      corridorFootprints: 8,
      corridorFootprintsOp: smoothTimeline(nt, [-3, s[9], e[9], e[10]], [0.82, 1.0, 1.0, 0.72]),
      stairFootprints: 0,
      stairFootprintsOp: 0,
      dustDensity: smoothTimeline(nt, [-3, s[4], s[7], e[10]], [0.58, 0.74, 0.78, 0.88]),
      warmPeace: 0,
      dreadDim: smoothTimeline(
        nt,
        [-3, s[1], s[4], s[7], s[10], e[10], e[10] + 1.5],
        [0.1, 0.08, 0.16, 0.12, 0.18, 0.54, 0.6]
      ),
      coldPulse: smoothTimeline(nt, [-3, s[4], s[7], s[9], e[10]], [0.22, 0.45, 0.62, 0.78, 0.92]),
    };
  }

  // --- BAGIAN 3: KUNCI MELAYANG BUKA GEMBOK, PINTU TERBUKA & DISANDARKAN, JEJAK MEMUDAR, LAMPU NYALA, LIFT 7->1 ---
  const s = BOUNDS3.starts;
  const e = BOUNDS3.ends;
  const camTimes = buildCamTimes(s, e);
  const camX =
    smoothTimeline(nt, camTimes, [
      224, 212, 68, -168, -236, -244, -252, -238, -220, -184, -198, -224, -242, -214, -196, -228,
      -218, -42, 18, 224, 256, 36, 0, 0,
    ]) + breatheX;
  const camY =
    smoothTimeline(nt, camTimes, [
      -172, -164, -76, -68, -74, -54, -44, -34, -26, -12, -22, -46, -54, -36, -28, -128, -112, -6,
      12, 92, 108, 18, 8, 6,
    ]) + breatheY;
  const dolly = smoothTimeline(nt, camTimes, [
    0.58, 0.56, 0.42, 0.64, 0.76, 0.72, 0.78, 0.66, 0.58, 0.48, 0.54, 0.6, 0.66, 0.58, 0.52, 0.68,
    0.64, 0.24, 0.16, 0.52, 0.62, 0.18, 0.08, 0.06,
  ]);

  // Kunci terangkat melayang halus dari lantai lift menuju gembok pintu darurat (sent 0-1)
  const keyLiftProg = smoothTimeline(nt, [s[0], e[0] + 0.15, s[1] + 0.65], [0, 0.56, 1]);
  const keyArcY = -Math.sin(keyLiftProg * Math.PI) * 145;
  const keyX = KEY_REST_POS.x + (PADLOCK_POS.x - 18 - KEY_REST_POS.x) * keyLiftProg;
  const keyY = KEY_REST_POS.y + (PADLOCK_POS.y + 8 - KEY_REST_POS.y) * keyLiftProg + keyArcY;
  const keyTurn = smoothTimeline(nt, [s[1] + 0.55, s[1] + 1.15], [0, 72]);
  const keyRot = -22 * (1 - keyLiftProg) + keyTurn;
  const keyVisible = smoothTimeline(nt, [-3, s[1] + 1.25, e[1] + 0.1], [1, 1, 0]);
  const keyGlow = smoothTimeline(nt, [s[0], s[1] + 0.5, e[1]], [0.68, 0.96, 0]);

  // Gembok terbuka & jatuh halus, rantai mengendur lepas (sent 1)
  const padlockLocked = smoothTimeline(nt, [s[1] + 0.85, s[1] + 1.25], [1, 0]);
  const padlockFall = smoothTimeline(nt, [s[1] + 1.15, e[1] + 0.25], [0, 1]);
  const chainLoose = smoothTimeline(nt, [s[1] + 1.1, e[1] + 0.4], [0, 1]);

  // Pintu besi terbuka perlahan (sent 2) & disandarkan terbuka penuh (sent 5)
  const doorOpen = smoothTimeline(
    nt,
    [s[2] - 0.15, e[2] + 0.2, s[5] - 0.1, e[5] + 0.1],
    [0, 0.72, 0.72, 0.94]
  );
  const doorPropped = smoothTimeline(nt, [s[5] + 0.3, e[5]], [0, 1]);

  // Jejak kaki berdebu menuruni tangga lalu memudar (sent 7)
  const stairFootprints = smoothTimeline(nt, [s[7] - 0.05, s[7] + 1.75], [0, 6]);
  const stairFootprintsOp = smoothTimeline(
    nt,
    [s[7] - 0.1, s[7] + 0.25, e[7] - 0.85, e[7] + 0.25],
    [0, 0.96, 0.88, 0]
  );
  const corridorFootprintsOp = smoothTimeline(
    nt,
    [-3, s[7] - 0.2, s[7] + 1.4, e[7] + 0.1],
    [0.72, 0.7, 0.24, 0]
  );

  // Lampu koridor menyala kembali satu per satu secara bertahap (sent 8)
  const onSpan = Math.max(1.8, e[8] - s[8]);
  const lampOn = (idx: number): number => {
    const startOn = s[8] + (idx / 6) * (onSpan * 0.72);
    const endOn = startOn + 0.62;
    return 0.04 + 0.92 * easeInOut((nt - startOn) / (endOn - startOn));
  };
  const sconcePowers: [number, number, number, number, number, number] = [
    lampOn(0),
    lampOn(1),
    lampOn(2),
    lampOn(3),
    lampOn(4),
    lampOn(5),
  ];

  // Lift menutup & indikator turun 7 -> 1 (sent 9)
  const liftOpen = smoothTimeline(nt, [-3, s[8] + 0.6, s[9] + 0.45], [1, 1, 0]);
  const liftFloor = smoothTimeline(nt, [-3, s[9] + 0.15, e[9] + 0.1], [7, 7, 1]);
  const liftChimeGlow = smoothTimeline(nt, [s[9], s[9] + 0.5, e[9], e[9] + 0.8], [0, 0.75, 0.65, 0.2]);

  const warmPeace = smoothTimeline(nt, [s[6], s[8], s[9], s[10], e[10] + 0.6], [0, 0.22, 0.56, 0.88, 1]);

  return {
    camX,
    camY,
    dolly,
    sconcePowers,
    liftFloor,
    liftOpen,
    liftChimeGlow,
    callButtonGlow: 0.1,
    photoGlow: 0.16 + warmPeace * 0.26,
    photoFireGlow: 0,
    doorOpen,
    doorPropped,
    handleVibrate: 0,
    doorStepRipple: 0,
    padlockLocked,
    padlockFall,
    chainLoose,
    keyVisible,
    keyX,
    keyY,
    keyRot,
    keyScale: 1 + Math.sin(keyLiftProg * Math.PI) * 0.16,
    keyGlow,
    doorDustOut: smoothTimeline(nt, [s[2], s[2] + 0.8, e[2] + 0.6], [0, 0.55, 0.1]),
    flashlightPower: 0,
    flashlightX: DOOR_POS.cx,
    flashlightY: DOOR_POS.y + DOOR_POS.h,
    corridorFootprints: 8,
    corridorFootprintsOp,
    stairFootprints,
    stairFootprintsOp,
    dustDensity: smoothTimeline(nt, [-3, s[2], s[7], s[10]], [0.8, 0.76, 0.46, 0.26]),
    warmPeace,
    dreadDim: smoothTimeline(nt, [-3, s[2], s[7], s[8], e[8], s[10]], [0.46, 0.38, 0.28, 0.2, 0.04, 0]),
    coldPulse: smoothTimeline(nt, [-3, s[2], s[6], s[8]], [0.44, 0.3, 0.1, 0]),
  };
};

// ============================================================================
// LAPIS 1: LANGIT MALAM DI BALIK JENDELA UJUNG KORIDOR, BULAN PUCAT, AWAN TIPIS
// ============================================================================
const Layer1WindowNight: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const skyTop = mixRgba([5, 10, 22], [18, 28, 48], peace, 1);
  const skyMid = mixRgba([11, 22, 42], [38, 46, 68], peace, 1);
  const skyBot = mixRgba([18, 34, 54], [78, 68, 72], peace, 1);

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
        <radialGradient id="l1_moonHalo" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba([224, 238, 255], [255, 236, 206], peace * 0.6, 0.56)}
          />
          <stop
            offset="42%"
            stopColor={mixRgba([138, 178, 220], [218, 186, 152], peace * 0.6, 0.22)}
          />
          <stop offset="100%" stopColor="rgba(16, 30, 50, 0)" />
        </radialGradient>
      </defs>

      {/* Latar malam di belakang dinding ujung koridor */}
      <rect x="-420" y="-360" width="1920" height="2640" fill="#070a10" />
      <rect x="310" y="420" width="460" height="620" fill="url(#l1_skyGrad)" />

      {/* Bintang malam samar */}
      <g>
        {NIGHT_STARS.map(([x, y, r, baseOp, phase], i) => {
          const op = baseOp * (0.68 + 0.32 * Math.sin(t * 1.1 + phase));
          return <circle key={i} cx={x} cy={y} r={r} fill="#dceeff" opacity={op.toFixed(3)} />;
        })}
      </g>

      {/* Bulan pucat + halo atmosfer + kawah lembut */}
      <g>
        <circle cx={MOON_POS.cx} cy={MOON_POS.cy} r={148} fill="url(#l1_moonHalo)" />
        <circle
          cx={MOON_POS.cx}
          cy={MOON_POS.cy}
          r={MOON_POS.r}
          fill={mixRgba([226, 238, 248], [252, 242, 224], peace * 0.5, 0.94)}
        />
        <circle cx={MOON_POS.cx - 10} cy={MOON_POS.cy - 8} r={9.5} fill="#b7c8da" opacity="0.28" />
        <circle cx={MOON_POS.cx + 12} cy={MOON_POS.cy + 9} r={7.5} fill="#acbccc" opacity="0.24" />
        <circle cx={MOON_POS.cx + 3} cy={MOON_POS.cy - 14} r={5.5} fill="#c0d0e0" opacity="0.2" />
      </g>

      {/* Awan malam melintas halus di luar jendela lantai tujuh */}
      {NIGHT_CLOUDS.map(([cx, cy, rx, ry, speed, phase, baseOp], i) => {
        const dx = Math.sin(t * 0.14 * speed + phase) * 26;
        const col = mixRgba([26, 44, 70], [72, 68, 84], peace * 0.65, baseOp);
        return (
          <ellipse
            key={i}
            cx={(cx + dx).toFixed(1)}
            cy={cy}
            rx={rx}
            ry={ry}
            fill={col}
          />
        );
      })}

      {/* Siluet atap gedung kota jauh di bawah horison lantai 7 */}
      <g fill={mixRgba([8, 14, 24], [20, 24, 34], peace * 0.7, 0.96)}>
        <rect x="408" y="838" width="46" height="118" />
        <rect x="458" y="814" width="54" height="142" />
        <rect x="516" y="846" width="42" height="110" />
        <rect x="562" y="806" width="58" height="150" />
        <rect x="624" y="834" width="48" height="122" />
      </g>
    </svg>
  );
};

// ============================================================================
// LAPIS 2: ARSITEKTUR KORIDOR HOTEL TUA — WALLPAPER KUSAM, KARPET MERAH, LAMPU DINDING
// ============================================================================
const Layer2CorridorShell: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const avgLamp =
    (state.sconcePowers[0] +
      state.sconcePowers[1] +
      state.sconcePowers[2] +
      state.sconcePowers[3] +
      state.sconcePowers[4] +
      state.sconcePowers[5]) /
    6;
  const lit = clamp01(avgLamp * 0.85 + state.warmPeace * 0.35);

  const wallDark = mixRgba([14, 13, 14], [46, 36, 26], lit, 1);
  const wallMid = mixRgba([20, 19, 20], [66, 51, 36], lit, 1);
  const wallDeep = mixRgba([10, 11, 14], [30, 24, 19], lit, 1);
  const woodPanel = mixRgba([13, 10, 10], [42, 26, 18], lit, 1);
  const woodTrim = mixRgba([20, 16, 14], [64, 42, 26], lit, 1);
  const carpetMain = mixRgba([24, 10, 14], [84, 26, 30], lit, 1);
  const carpetDeep = mixRgba([13, 7, 10], [48, 15, 18], lit, 1);
  const carpetGold = mixRgba([42, 34, 24], [156, 120, 62], lit, 0.52);

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <defs>
        <linearGradient id="l2_ceilGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([8, 9, 12], [28, 22, 18], lit, 1)} />
          <stop offset="100%" stopColor={mixRgba([16, 18, 22], [52, 41, 30], lit, 1)} />
        </linearGradient>
        <linearGradient id="l2_leftWallGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={wallDark} />
          <stop offset="56%" stopColor={wallMid} />
          <stop offset="100%" stopColor={wallDeep} />
        </linearGradient>
        <linearGradient id="l2_rightWallGrad" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor={wallDark} />
          <stop offset="56%" stopColor={wallMid} />
          <stop offset="100%" stopColor={wallDeep} />
        </linearGradient>
        <linearGradient id="l2_floorWoodGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([10, 10, 14], [28, 20, 16], lit, 1)} />
          <stop offset="100%" stopColor={mixRgba([8, 8, 10], [22, 15, 12], lit, 1)} />
        </linearGradient>
        <linearGradient id="l2_carpetGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={carpetDeep} />
          <stop offset="45%" stopColor={carpetMain} />
          <stop offset="100%" stopColor={carpetDeep} />
        </linearGradient>
        <radialGradient id="l2_moonFloorSpill" cx="50%" cy="22%" r="65%">
          <stop
            offset="0%"
            stopColor={mixRgba([148, 188, 226], [202, 214, 232], state.warmPeace * 0.5, 0.28)}
          />
          <stop
            offset="55%"
            stopColor={mixRgba([92, 134, 178], [156, 174, 200], state.warmPeace * 0.5, 0.11)}
          />
          <stop offset="100%" stopColor="rgba(24, 38, 56, 0)" />
        </radialGradient>
      </defs>

      {/* Langit-langit koridor perspektif */}
      <polygon points="-460,-340 1540,-340 668,512 412,512" fill="url(#l2_ceilGrad)" />
      {/* Balok & list plafon perspektif */}
      {[-120, 64, 216, 336, 424, 482].map((yPos, i) => {
        const ratio = (yPos + 340) / (512 + 340);
        const lx = -460 + (412 - -460) * ratio;
        const rx = 1540 - (1540 - 668) * ratio;
        return (
          <line
            key={i}
            x1={lx.toFixed(1)}
            y1={yPos}
            x2={rx.toFixed(1)}
            y2={yPos}
            stroke={mixRgba([6, 7, 10], [22, 16, 13], lit, 0.72)}
            strokeWidth={Math.max(2, 10 - i * 1.4)}
          />
        );
      })}
      <line x1="-460" y1="-340" x2="412" y2="512" stroke={woodTrim} strokeWidth="6" opacity="0.6" />
      <line x1="1540" y1="-340" x2="668" y2="512" stroke={woodTrim} strokeWidth="6" opacity="0.6" />

      {/* DINDING KIRI KORIDOR (wallpaper kusam bergaris + panel kayu bawah) */}
      <polygon points="-460,-340 412,512 412,1054 -460,2180" fill="url(#l2_leftWallGrad)" />
      {/* Garis-garis wallpaper kusam vertikal kiri */}
      {[-340, -240, -148, -62, 18, 92, 160, 222, 278, 326, 368, 396].map((wx, i) => {
        const p = (wx + 460) / (412 + 460);
        const topY = -340 + (512 - -340) * p;
        const botY = 2180 + (1054 - 2180) * p;
        return (
          <line
            key={i}
            x1={wx}
            y1={topY.toFixed(1)}
            x2={wx}
            y2={botY.toFixed(1)}
            stroke={i % 2 === 0 ? "rgba(18, 13, 10, 0.34)" : "rgba(164, 136, 94, 0.08)"}
            strokeWidth={Math.max(2, 14 * (1 - p * 0.65))}
          />
        );
      })}
      {/* Bercak lembap & wallpaper mengelupas samar kiri */}
      <ellipse cx="76" cy="542" rx="64" ry="86" fill="rgba(14, 11, 9, 0.28)" />
      <ellipse cx="328" cy="642" rx="34" ry="52" fill="rgba(16, 13, 10, 0.26)" />
      {/* Panel kayu bawah (wainscoting) kiri */}
      <polygon points="-460,1280 412,892 412,1054 -460,2180" fill={woodPanel} />
      <line x1="-460" y1="1280" x2="412" y2="892" stroke={woodTrim} strokeWidth="9" />
      <line x1="-460" y1="2140" x2="412" y2="1044" stroke={woodTrim} strokeWidth="7" />

      {/* DINDING KANAN KORIDOR (wallpaper kusam bergaris + panel kayu bawah) */}
      <polygon points="1540,-340 668,512 668,1054 1540,2180" fill="url(#l2_rightWallGrad)" />
      {[684, 712, 754, 802, 858, 920, 988, 1062, 1142, 1228, 1320, 1420].map((wx, i) => {
        const p = (1540 - wx) / (1540 - 668);
        const topY = -340 + (512 - -340) * p;
        const botY = 2180 + (1054 - 2180) * p;
        return (
          <line
            key={i}
            x1={wx}
            y1={topY.toFixed(1)}
            x2={wx}
            y2={botY.toFixed(1)}
            stroke={i % 2 === 0 ? "rgba(18, 13, 10, 0.34)" : "rgba(164, 136, 94, 0.08)"}
            strokeWidth={Math.max(2, 14 * (1 - p * 0.65))}
          />
        );
      })}
      <ellipse cx="974" cy="596" rx="58" ry="82" fill="rgba(14, 11, 9, 0.28)" />
      <ellipse cx="754" cy="534" rx="44" ry="52" fill="rgba(16, 12, 10, 0.24)" />
      {/* Panel kayu bawah (wainscoting) kanan */}
      <polygon points="1540,1280 668,892 668,1054 1540,2180" fill={woodPanel} />
      <line x1="1540" y1="1280" x2="668" y2="892" stroke={woodTrim} strokeWidth="9" />
      <line x1="1540" y1="2140" x2="668" y2="1044" stroke={woodTrim} strokeWidth="7" />

      {/* DINDING UJUNG KORIDOR + BINGKAI JENDELA LENGKUNG (terbuka di tengah agar Lapis 1 terlihat) */}
      <path
        fillRule="evenodd"
        fill={mixRgba([14, 15, 20], [38, 30, 24], lit, 1)}
        d={`M412,512 L668,512 L668,1054 L412,1054 Z M${WINDOW_POS.x},${WINDOW_POS.y + 62} A64,62 0 0,1 ${WINDOW_POS.x + WINDOW_POS.w},${WINDOW_POS.y + 62} L${WINDOW_POS.x + WINDOW_POS.w},${WINDOW_POS.y + WINDOW_POS.h} L${WINDOW_POS.x},${WINDOW_POS.y + WINDOW_POS.h} Z`}
      />
      {/* Kusen & kisi jendela kayu ujung koridor */}
      <path
        d={`M${WINDOW_POS.x},${WINDOW_POS.y + 62} A64,62 0 0,1 ${WINDOW_POS.x + WINDOW_POS.w},${WINDOW_POS.y + 62} L${WINDOW_POS.x + WINDOW_POS.w},${WINDOW_POS.y + WINDOW_POS.h} L${WINDOW_POS.x},${WINDOW_POS.y + WINDOW_POS.h} Z`}
        fill="none"
        stroke="#1b1512"
        strokeWidth="12"
      />
      <line
        x1={WINDOW_POS.cx}
        y1={WINDOW_POS.y}
        x2={WINDOW_POS.cx}
        y2={WINDOW_POS.y + WINDOW_POS.h}
        stroke="#1b1512"
        strokeWidth="5"
      />
      <line
        x1={WINDOW_POS.x}
        y1={WINDOW_POS.y + 132}
        x2={WINDOW_POS.x + WINDOW_POS.w}
        y2={WINDOW_POS.y + 132}
        stroke="#1b1512"
        strokeWidth="5"
      />
      <line
        x1={WINDOW_POS.x}
        y1={WINDOW_POS.y + 236}
        x2={WINDOW_POS.x + WINDOW_POS.w}
        y2={WINDOW_POS.y + 236}
        stroke="#1b1512"
        strokeWidth="5"
      />
      {/* Ambang jendela kayu & panel bawah ujung koridor */}
      <rect
        x={WINDOW_POS.x - 14}
        y={WINDOW_POS.y + WINDOW_POS.h - 2}
        width={WINDOW_POS.w + 28}
        height="16"
        rx="2"
        fill="#271e19"
        stroke="#120d0a"
        strokeWidth="2"
      />
      <rect
        x="432"
        y="948"
        width="216"
        height="88"
        fill={woodPanel}
        stroke="#140e0b"
        strokeWidth="2.5"
      />

      {/* LANTAI KAYU & KARPET MERAH PUDAR BERPOLA (PERSPEKTIF) */}
      <polygon points="-460,2180 412,1054 668,1054 1540,2180" fill="url(#l2_floorWoodGrad)" />
      {/* Karpet merah pudar utama */}
      <polygon points="-86,2180 442,1054 638,1054 1166,2180" fill="url(#l2_carpetGrad)" />
      {/* Garis tepi emas pudar karpet */}
      <line x1="-26" y1="2180" x2="456" y2="1054" stroke={carpetGold} strokeWidth="6" />
      <line x1="12" y1="2180" x2="466" y2="1054" stroke={carpetGold} strokeWidth="2.5" />
      <line x1="1106" y1="2180" x2="624" y2="1054" stroke={carpetGold} strokeWidth="6" />
      <line x1="1068" y1="2180" x2="614" y2="1054" stroke={carpetGold} strokeWidth="2.5" />

      {/* Pola wajik antik pudar di sepanjang karpet merah */}
      {CARPET_DIAMONDS.map(([cy, rx, ry], i) => (
        <g key={i} opacity={(0.48 - i * 0.02).toFixed(2)}>
          <polygon
            points={`540,${cy - ry} ${540 + rx},${cy} 540,${cy + ry} ${540 - rx},${cy}`}
            fill="none"
            stroke={carpetGold}
            strokeWidth={2 + i * 0.4}
          />
          <polygon
            points={`540,${cy - ry * 0.52} ${540 + rx * 0.52},${cy} 540,${cy + ry * 0.52} ${540 - rx * 0.52},${cy}`}
            fill={mixRgba([44, 16, 18], [122, 42, 40], lit, 0.45)}
            stroke={carpetGold}
            strokeWidth={1.4 + i * 0.25}
          />
        </g>
      ))}

      {/* Bias cahaya bulan pucat jatuh di lantai ujung koridor */}
      <polygon
        points="446,1054 634,1054 748,1442 332,1442"
        fill="url(#l2_moonFloorSpill)"
      />

      {/* DERETAN 6 LAMPU DINDING KUNING KORIDOR (indeks 0 terjauh -> 5 terdekat) */}
      {WALL_SCONCES.map(([sx, sy, sc, side], idx) => {
        const pwr = clamp01(state.sconcePowers[idx]);
        const glowPulse = 0.96 + 0.04 * Math.sin(t * 1.4 + idx * 1.1);
        const eff = pwr * glowPulse;
        return (
          <g key={idx} transform={`translate(${sx}, ${sy}) scale(${sc})`}>
            {/* Pendar cahaya kuning hangat pada dinding wallpaper */}
            {eff > 0.02 && (
              <ellipse
                cx={side * -8}
                cy="18"
                rx="132"
                ry="168"
                fill={`rgba(255, 198, 108, ${(0.28 * eff).toFixed(3)})`}
              />
            )}
            {/* Dudukan kuningan menempel di dinding */}
            <ellipse cx="0" cy="0" rx="14" ry="24" fill="#5e4726" stroke="#22190c" strokeWidth="2.5" />
            <ellipse cx="0" cy="0" rx="8" ry="15" fill="#8b6c39" opacity="0.65" />
            {/* Lengan lengkung kuningan */}
            <path
              d={`M0,6 Q${side * -14},18 ${side * -22},-4`}
              fill="none"
              stroke="#785b2e"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Kap kaca tulip kuning antik */}
            <path
              d={`M${side * -34},-26 L${side * -10},-26 L${side * -14},-4 L${side * -30},-4 Z`}
              fill={mixRgba([46, 38, 28], [255, 224, 148], eff, 0.94)}
              stroke="#3a2b16"
              strokeWidth="2"
            />
            {/* Bohlam & inti pendar lembut */}
            <circle
              cx={side * -22}
              cy="-14"
              r="7.5"
              fill={mixRgba([62, 50, 34], [255, 244, 206], eff, 0.98)}
            />
            {eff > 0.05 && (
              <circle
                cx={side * -22}
                cy="-14"
                r="26"
                fill={`rgba(255, 214, 128, ${(0.44 * eff).toFixed(3)})`}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 3 (TAJAM): LIFT KUNINGAN, FOTO LAMA, PINTU BESI TANGGA DARURAT + GEMBOK, KUNCI, JEJAK
// ============================================================================
const Layer3CorridorHero: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const avgLamp =
    (state.sconcePowers[0] +
      state.sconcePowers[1] +
      state.sconcePowers[2] +
      state.sconcePowers[3] +
      state.sconcePowers[4] +
      state.sconcePowers[5]) /
    6;
  const lit = clamp01(avgLamp * 0.8 + state.warmPeace * 0.4);

  // Indikator lift: angka bulat 1..8 dan sudut jarum dial kuningan (-75° untuk 1 hingga +75° untuk 8)
  const displayFloor = Math.max(1, Math.min(8, Math.round(state.liftFloor)));
  const dialAngleDeg = -72 + ((clamp01((state.liftFloor - 1) / 7)) * 144);
  const doorSlidePx = state.liftOpen * (LIFT_POS.w * 0.44);

  // Pintu besi tangga darurat: bukaan perspektif dari engsel kanan
  const doorScaleX = 1 - state.doorOpen * 0.78;
  const doorSkewY = state.doorOpen * -8.5;

  // Getaran gagang pintu darurat (Bagian 1 sent 9)
  const handleJitterDeg =
    state.handleVibrate > 0.02
      ? (Math.sin(t * 28) * 14 + Math.cos(t * 19) * 6) * state.handleVibrate
      : 0;
  const chainRattleX =
    state.handleVibrate > 0.02 ? Math.sin(t * 24) * 2.6 * state.handleVibrate : 0;

  // Posisi gembok saat terbuka & jatuh ke lantai (Bagian 3 sent 1)
  const padlockY = PADLOCK_POS.y + state.padlockFall * state.padlockFall * 308;
  const padlockX = PADLOCK_POS.x + state.padlockFall * 24;
  const padlockRot = state.padlockFall * 68;
  const shackleLift = (1 - state.padlockLocked) * 12;

  // Helper menggambar satu jejak kaki berdebu (tanpa orang/sosok)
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
        {/* Halo debu tipis di sekitar tapak */}
        <ellipse cx="0" cy="-10" rx="18" ry="26" fill="rgba(196, 190, 178, 0.24)" />
        {/* Bagian depan telapak sepatu berdebu */}
        <ellipse
          cx="0"
          cy="-16"
          rx="12.5"
          ry="17.5"
          fill="rgba(214, 208, 194, 0.78)"
          stroke="rgba(164, 156, 144, 0.45)"
          strokeWidth="1.5"
        />
        {/* Bagian tumit sepatu berdebu */}
        <ellipse
          cx="0"
          cy="14"
          rx="9.5"
          ry="11"
          fill="rgba(206, 200, 186, 0.74)"
          stroke="rgba(160, 152, 140, 0.42)"
          strokeWidth="1.4"
        />
        {/* Butiran debu samar di pinggir jejak */}
        <circle cx="-13" cy="-6" r="2.1" fill="rgba(224, 218, 206, 0.56)" />
        <circle cx="12" cy="4" r="1.8" fill="rgba(224, 218, 206, 0.5)" />
        <circle cx="-9" cy="18" r="1.6" fill="rgba(224, 218, 206, 0.46)" />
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
        <clipPath id="l3_liftDoorClip">
          <rect x={LIFT_POS.x} y={LIFT_POS.y} width={LIFT_POS.w} height={LIFT_POS.h} />
        </clipPath>
        <clipPath id="l3_photoClip">
          <rect x={PHOTO_POS.x + 12} y={PHOTO_POS.y + 12} width={PHOTO_POS.w - 24} height={PHOTO_POS.h - 24} />
        </clipPath>
        <clipPath id="l3_stairwellClip">
          <rect x={DOOR_POS.x} y={DOOR_POS.y} width={DOOR_POS.w} height={DOOR_POS.h} />
        </clipPath>
        <linearGradient id="l3_brassFrame" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={mixRgba([46, 36, 20], [122, 92, 44], lit, 1)} />
          <stop offset="48%" stopColor={mixRgba([76, 58, 30], [186, 146, 74], lit, 1)} />
          <stop offset="100%" stopColor={mixRgba([38, 30, 16], [104, 78, 36], lit, 1)} />
        </linearGradient>
        <linearGradient id="l3_brassDoor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={mixRgba([48, 38, 22], [134, 102, 48], lit, 1)} />
          <stop offset="52%" stopColor={mixRgba([36, 28, 16], [96, 72, 34], lit, 1)} />
          <stop offset="100%" stopColor={mixRgba([24, 19, 12], [68, 50, 24], lit, 1)} />
        </linearGradient>
        <linearGradient id="l3_liftCabinGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3c2b1a" />
          <stop offset="52%" stopColor="#261b12" />
          <stop offset="100%" stopColor="#1a130d" />
        </linearGradient>
        <radialGradient id="l3_liftCabinGlow" cx="50%" cy="18%" r="72%">
          <stop offset="0%" stopColor="rgba(255, 214, 138, 0.58)" />
          <stop offset="58%" stopColor="rgba(214, 152, 76, 0.18)" />
          <stop offset="100%" stopColor="rgba(40, 26, 14, 0)" />
        </radialGradient>
        <linearGradient id="l3_steelDoorGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={mixRgba([32, 37, 42], [66, 70, 74], lit, 1)} />
          <stop offset="55%" stopColor={mixRgba([22, 26, 30], [48, 52, 56], lit, 1)} />
          <stop offset="100%" stopColor={mixRgba([14, 17, 20], [34, 37, 40], lit, 1)} />
        </linearGradient>
        <linearGradient id="l3_stairDarkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#070a0f" />
          <stop offset="58%" stopColor="#0d1218" />
          <stop offset="100%" stopColor="#161b22" />
        </linearGradient>
        <radialGradient id="l3_photoSpotGrad" cx="50%" cy="50%" r="55%">
          <stop
            offset="0%"
            stopColor={`rgba(255, 204, 124, ${(0.52 * state.photoGlow).toFixed(3)})`}
          />
          <stop
            offset="65%"
            stopColor={`rgba(220, 144, 68, ${(0.18 * state.photoGlow).toFixed(3)})`}
          />
          <stop offset="100%" stopColor="rgba(220, 144, 68, 0)" />
        </radialGradient>
        <linearGradient id="l3_rustIron" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8d5836" />
          <stop offset="50%" stopColor="#5d3822" />
          <stop offset="100%" stopColor="#352116" />
        </linearGradient>
      </defs>

      {/* =====================================================================
          1. LIFT KUNINGAN DI KIRI + INDIKATOR LANTAI + TOMBOL PANGGIL
         ===================================================================== */}
      <g>
        {/* Kusen luar kuningan antik lift */}
        <rect
          x={LIFT_POS.x - 18}
          y={LIFT_POS.y - 18}
          width={LIFT_POS.w + 36}
          height={LIFT_POS.h + 24}
          rx="4"
          fill="url(#l3_brassFrame)"
          stroke="#19130a"
          strokeWidth="3.5"
        />
        <rect
          x={LIFT_POS.x - 8}
          y={LIFT_POS.y - 8}
          width={LIFT_POS.w + 16}
          height={LIFT_POS.h + 12}
          fill="#1b140c"
        />

        {/* Papan indikator lantai kuningan melengkung di atas lift */}
        <g transform={`translate(${LIFT_POS.cx}, ${LIFT_POS.indY})`}>
          {state.liftChimeGlow > 0.04 && (
            <ellipse
              cx="0"
              cy="-4"
              rx="104"
              ry="58"
              fill={`rgba(255, 212, 118, ${(0.42 * state.liftChimeGlow).toFixed(3)})`}
            />
          )}
          {/* Setengah lingkaran kuningan */}
          <path
            d="M-84,26 A84,78 0 0,1 84,26 Z"
            fill="#241a0f"
            stroke="url(#l3_brassFrame)"
            strokeWidth="7"
          />
          <path
            d="M-72,22 A72,66 0 0,1 72,22"
            fill="none"
            stroke="#9a7840"
            strokeWidth="2"
            opacity="0.7"
          />
          {/* Titik angka 1..8 sepanjang busur */}
          {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
            const angRad = ((-162 + ((num - 1) / 7) * 144) * Math.PI) / 180;
            const nx = Math.cos(angRad) * 56;
            const ny = 20 + Math.sin(angRad) * 52;
            const isActive = num === displayFloor;
            return (
              <text
                key={num}
                x={nx.toFixed(1)}
                y={ny.toFixed(1)}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="Arial, Helvetica, sans-serif"
                fontSize={isActive ? "16" : "12"}
                fontWeight="800"
                fill={isActive ? "#ffe39a" : "#8b7248"}
              >
                {num}
              </text>
            );
          })}
          {/* Jarum penunjuk kuningan berputar halus mengikuti liftFloor */}
          <g transform={`translate(0, 20) rotate(${dialAngleDeg.toFixed(2)})`}>
            <polygon points="-3.5,4 0,-42 3.5,4" fill="#e6be6c" stroke="#2d1f0d" strokeWidth="1" />
            <circle cx="0" cy="0" r="6.5" fill="#c79b4b" stroke="#24190a" strokeWidth="1.8" />
          </g>
          {/* Kotak angka digital/lampu hangat jelas di bawah busur agar terbaca tegas */}
          <rect
            x="-26"
            y="26"
            width="52"
            height="34"
            rx="4"
            fill="#151009"
            stroke="#9c7a40"
            strokeWidth="2.5"
          />
          <text
            x="0"
            y="45"
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="Arial, Helvetica, sans-serif"
            fontSize="24"
            fontWeight="900"
            fill={mixRgba([224, 178, 92], [255, 238, 178], state.liftChimeGlow, 0.98)}
          >
            {displayFloor}
          </text>
        </g>

        {/* Interior kabin lift (terlihat saat pintu lift terbuka di B2 sent 7-10 & B3 sent 0-8) */}
        <g clipPath="url(#l3_liftDoorClip)">
          <rect
            x={LIFT_POS.x}
            y={LIFT_POS.y}
            width={LIFT_POS.w}
            height={LIFT_POS.h}
            fill="url(#l3_liftCabinGrad)"
          />
          {/* Panel dinding dalam kabin lift */}
          <rect
            x={LIFT_POS.x + 22}
            y={LIFT_POS.y + 44}
            width={LIFT_POS.w - 44}
            height={LIFT_POS.h - 156}
            fill="#2c1e14"
            stroke="#160f0a"
            strokeWidth="3"
          />
          <line
            x1={LIFT_POS.x + 22}
            y1={LIFT_POS.y + 44}
            x2={LIFT_POS.x}
            y2={LIFT_POS.y}
            stroke="#140e09"
            strokeWidth="2.5"
          />
          <line
            x1={LIFT_POS.x + LIFT_POS.w - 22}
            y1={LIFT_POS.y + 44}
            x2={LIFT_POS.x + LIFT_POS.w}
            y2={LIFT_POS.y}
            stroke="#140e09"
            strokeWidth="2.5"
          />
          {/* Pegangan tangan kuningan di dalam kabin */}
          <rect
            x={LIFT_POS.x + 30}
            y={LIFT_POS.y + 340}
            width={LIFT_POS.w - 60}
            height="8"
            rx="4"
            fill="#8f6c34"
          />
          {/* Lantai dalam kabin lift */}
          <polygon
            points={`${LIFT_POS.x},${LIFT_POS.y + LIFT_POS.h} ${LIFT_POS.x + 22},${LIFT_POS.y + LIFT_POS.h - 112} ${LIFT_POS.x + LIFT_POS.w - 22},${LIFT_POS.y + LIFT_POS.h - 112} ${LIFT_POS.x + LIFT_POS.w},${LIFT_POS.y + LIFT_POS.h}`}
            fill="#282018"
            stroke="#16110c"
            strokeWidth="2"
          />
          {/* Pendar lampu kubah plafon kabin lift */}
          <ellipse cx={LIFT_POS.cx} cy={LIFT_POS.y + 22} rx="38" ry="10" fill="#ffe1a0" opacity="0.72" />
          <rect
            x={LIFT_POS.x}
            y={LIFT_POS.y}
            width={LIFT_POS.w}
            height={LIFT_POS.h}
            fill="url(#l3_liftCabinGlow)"
          />

          {/* Dua daun pintu lift kuningan geser */}
          <g transform={`translate(${(-doorSlidePx).toFixed(1)}, 0)`}>
            <rect
              x={LIFT_POS.x}
              y={LIFT_POS.y}
              width={LIFT_POS.w / 2}
              height={LIFT_POS.h}
              fill="url(#l3_brassDoor)"
              stroke="#1b140b"
              strokeWidth="3"
            />
            <rect
              x={LIFT_POS.x + 14}
              y={LIFT_POS.y + 28}
              width={LIFT_POS.w / 2 - 28}
              height={264}
              fill="none"
              stroke="#a88446"
              strokeWidth="2.4"
              opacity="0.56"
            />
            <rect
              x={LIFT_POS.x + 14}
              y={LIFT_POS.y + 320}
              width={LIFT_POS.w / 2 - 28}
              height={346}
              fill="none"
              stroke="#a88446"
              strokeWidth="2.4"
              opacity="0.52"
            />
          </g>
          <g transform={`translate(${doorSlidePx.toFixed(1)}, 0)`}>
            <rect
              x={LIFT_POS.x + LIFT_POS.w / 2}
              y={LIFT_POS.y}
              width={LIFT_POS.w / 2}
              height={LIFT_POS.h}
              fill="url(#l3_brassDoor)"
              stroke="#1b140b"
              strokeWidth="3"
            />
            <rect
              x={LIFT_POS.x + LIFT_POS.w / 2 + 14}
              y={LIFT_POS.y + 28}
              width={LIFT_POS.w / 2 - 28}
              height={264}
              fill="none"
              stroke="#a88446"
              strokeWidth="2.4"
              opacity="0.56"
            />
            <rect
              x={LIFT_POS.x + LIFT_POS.w / 2 + 14}
              y={LIFT_POS.y + 320}
              width={LIFT_POS.w / 2 - 28}
              height={346}
              fill="none"
              stroke="#a88446"
              strokeWidth="2.4"
              opacity="0.52"
            />
          </g>
        </g>

        {/* Ambang lantai besi lift */}
        <rect
          x={LIFT_POS.x - 14}
          y={LIFT_POS.y + LIFT_POS.h - 2}
          width={LIFT_POS.w + 28}
          height="12"
          rx="2"
          fill="#4a3a22"
          stroke="#19130b"
          strokeWidth="2"
        />

        {/* Panel tombol panggil lift kuningan di sebelah kanan lift */}
        <g transform={`translate(${CALL_BTN_POS.x}, ${CALL_BTN_POS.y})`}>
          <rect
            x="-14"
            y="-34"
            width="28"
            height="68"
            rx="6"
            fill="url(#l3_brassFrame)"
            stroke="#1b140b"
            strokeWidth="2"
          />
          <circle
            cx="0"
            cy="-12"
            r="6.5"
            fill={mixRgba([46, 38, 28], [255, 214, 114], state.callButtonGlow, 0.96)}
            stroke="#241b0e"
            strokeWidth="1.6"
          />
          <circle
            cx="0"
            cy="12"
            r="6.5"
            fill={mixRgba([46, 38, 28], [255, 198, 96], state.callButtonGlow * 0.7, 0.92)}
            stroke="#241b0e"
            strokeWidth="1.6"
          />
          {state.callButtonGlow > 0.25 && (
            <circle
              cx="0"
              cy="-12"
              r="18"
              fill={`rgba(255, 206, 108, ${(0.42 * state.callButtonGlow).toFixed(3)})`}
            />
          )}
        </g>
      </g>

      {/* =====================================================================
          2. FOTO LAMA BERBINGKAI DI DINDING (Siluet hotel terbakar samar di B2)
         ===================================================================== */}
      <g>
        {state.photoGlow > 0.05 && (
          <ellipse
            cx={PHOTO_POS.cx}
            cy={PHOTO_POS.cy}
            rx="98"
            ry="118"
            fill="url(#l3_photoSpotGrad)"
          />
        )}
        {/* Kawat gantung bingkai */}
        <polyline
          points={`${PHOTO_POS.cx - 28},${PHOTO_POS.y} ${PHOTO_POS.cx},${PHOTO_POS.y - 24} ${PHOTO_POS.cx + 28},${PHOTO_POS.y}`}
          fill="none"
          stroke="#4c3d2c"
          strokeWidth="1.8"
        />
        <circle cx={PHOTO_POS.cx} cy={PHOTO_POS.y - 24} r="3" fill="#8b6f42" />

        {/* Bingkai kayu tua berukir */}
        <rect
          x={PHOTO_POS.x}
          y={PHOTO_POS.y}
          width={PHOTO_POS.w}
          height={PHOTO_POS.h}
          rx="3"
          fill="#352518"
          stroke="#140d08"
          strokeWidth="3"
        />
        <rect
          x={PHOTO_POS.x + 7}
          y={PHOTO_POS.y + 7}
          width={PHOTO_POS.w - 14}
          height={PHOTO_POS.h - 14}
          fill="#8c7b62"
          stroke="#59432a"
          strokeWidth="2"
        />

        {/* Isi foto sepia hotel tua delapan lantai + siluet kebakaran samar (B2 sent 1-4) */}
        <g clipPath="url(#l3_photoClip)">
          <rect
            x={PHOTO_POS.x + 12}
            y={PHOTO_POS.y + 12}
            width={PHOTO_POS.w - 24}
            height={PHOTO_POS.h - 24}
            fill={mixRgba([92, 80, 64], [156, 118, 76], state.photoGlow * 0.7, 1)}
          />
          {/* Langit foto sepia / berpendar bara samar saat kebakaran */}
          {state.photoFireGlow > 0.02 && (
            <g opacity={clamp01(state.photoFireGlow).toFixed(3)}>
              <ellipse
                cx={PHOTO_POS.cx + 4}
                cy={PHOTO_POS.y + 44}
                rx="34"
                ry="30"
                fill="rgba(232, 108, 42, 0.54)"
              />
              {/* Asap samar membubung dari lantai atas hotel dalam foto */}
              <path
                d={`M${PHOTO_POS.cx - 10},${PHOTO_POS.y + 46} Q${PHOTO_POS.cx - 18 + Math.sin(t * 1.3) * 4},${PHOTO_POS.y + 28} ${PHOTO_POS.cx - 2},${PHOTO_POS.y + 14} Q${PHOTO_POS.cx + 14},${PHOTO_POS.y + 24} ${PHOTO_POS.cx + 18},${PHOTO_POS.y + 44} Z`}
                fill="rgba(34, 24, 18, 0.62)"
              />
              {/* Lidah api samar di jendela lantai 8 pada foto */}
              <path
                d={`M${PHOTO_POS.cx - 14},${PHOTO_POS.y + 52} Q${PHOTO_POS.cx - 8},${PHOTO_POS.y + 36 + Math.sin(t * 3.1) * 2} ${PHOTO_POS.cx - 2},${PHOTO_POS.y + 52} Q${PHOTO_POS.cx + 6},${PHOTO_POS.y + 34 + Math.cos(t * 2.7) * 2} ${PHOTO_POS.cx + 14},${PHOTO_POS.y + 52} Z`}
                fill="rgba(255, 174, 72, 0.76)"
              />
            </g>
          )}
          {/* Siluet bangunan hotel tua 8 lantai di dalam foto */}
          <rect
            x={PHOTO_POS.cx - 22}
            y={PHOTO_POS.y + 46}
            width="44"
            height="68"
            fill="#2b221a"
          />
          <rect
            x={PHOTO_POS.cx - 26}
            y={PHOTO_POS.y + 42}
            width="52"
            height="5"
            fill="#1e1712"
          />
          {/* Deretan jendela kecil gedung hotel dalam foto */}
          {[0, 1, 2, 3, 4, 5].map((row) =>
            [-14, -4, 6, 14].map((dx, col) => (
              <rect
                key={`${row}-${col}`}
                x={PHOTO_POS.cx + dx - 2}
                y={PHOTO_POS.y + 52 + row * 9}
                width="4"
                height="5"
                fill={
                  row === 0 && state.photoFireGlow > 0.1
                    ? `rgba(255, 178, 76, ${(0.88 * state.photoFireGlow).toFixed(2)})`
                    : "rgba(182, 162, 128, 0.42)"
                }
              />
            ))
          )}
          {/* Garis keterangan samar di bagian bawah mat foto (tanpa teks) */}
          <rect
            x={PHOTO_POS.cx - 20}
            y={PHOTO_POS.y + 114}
            width="40"
            height="3"
            fill="#3b2f24"
            opacity="0.65"
          />
        </g>
        {/* Kilau kaca bingkai diagonal halus */}
        <polygon
          points={`${PHOTO_POS.x + 12},${PHOTO_POS.y + 12} ${PHOTO_POS.x + 42},${PHOTO_POS.y + 12} ${PHOTO_POS.x + 18},${PHOTO_POS.y + 114} ${PHOTO_POS.x + 12},${PHOTO_POS.y + 114}`}
          fill="#fff6e0"
          opacity="0.08"
        />
      </g>

      {/* =====================================================================
          3. PINTU BESI TANGGA DARURAT + TANGGA GELAP DI BALIKNYA + GEMBOK RANTAI
         ===================================================================== */}
      <g>
        {/* Kusen besi berat pintu darurat */}
        <rect
          x={DOOR_POS.x - 16}
          y={DOOR_POS.y - 16}
          width={DOOR_POS.w + 32}
          height={DOOR_POS.h + 22}
          rx="3"
          fill="#1b2025"
          stroke="#0a0d10"
          strokeWidth="3.5"
        />

        {/* TANGGA GELAP BERDEBU TURUN DI BALIK PINTU (terlihat saat pintu terbuka di B3) */}
        <g clipPath="url(#l3_stairwellClip)">
          <rect
            x={DOOR_POS.x}
            y={DOOR_POS.y}
            width={DOOR_POS.w}
            height={DOOR_POS.h}
            fill="url(#l3_stairDarkGrad)"
          />
          {/* Dinding samping beton tangga darurat */}
          <polygon
            points={`${DOOR_POS.x},${DOOR_POS.y} ${DOOR_POS.x + 68},${DOOR_POS.y + 148} ${DOOR_POS.x + 68},${DOOR_POS.y + 520} ${DOOR_POS.x},${DOOR_POS.y + DOOR_POS.h}`}
            fill="#141920"
          />
          <polygon
            points={`${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y} ${DOOR_POS.x + DOOR_POS.w - 46},${DOOR_POS.y + 148} ${DOOR_POS.x + DOOR_POS.w - 46},${DOOR_POS.y + 520} ${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y + DOOR_POS.h}`}
            fill="#10151b"
          />
          {/* Cahaya lembut hangat masuk ke ruang tangga pada akhir B3 */}
          {state.warmPeace > 0.04 && (
            <rect
              x={DOOR_POS.x}
              y={DOOR_POS.y}
              width={DOOR_POS.w}
              height={DOOR_POS.h}
              fill={`rgba(255, 206, 134, ${(0.18 * state.warmPeace).toFixed(3)})`}
            />
          )}
          {/* Anak-anak tangga beton gelap berdebu menuruni ruang tangga */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
            const stepY = DOOR_POS.y + DOOR_POS.h - 24 - idx * 42;
            const insetL = 12 + idx * 6.5;
            const insetR = 14 + idx * 4.5;
            const treadCol = mixRgba([38, 43, 48], [62, 58, 54], lit * 0.6, 1 - idx * 0.07);
            const riserCol = mixRgba([18, 22, 26], [32, 32, 34], lit * 0.5, 1 - idx * 0.06);
            return (
              <g key={idx}>
                {/* Permukaan pijakan tangga berdebu */}
                <polygon
                  points={`${DOOR_POS.x + insetL},${stepY} ${DOOR_POS.x + DOOR_POS.w - insetR},${stepY} ${DOOR_POS.x + DOOR_POS.w - insetR - 5},${stepY - 20} ${DOOR_POS.x + insetL + 5},${stepY - 20}`}
                  fill={treadCol}
                  stroke="#0b0e12"
                  strokeWidth="1.6"
                />
                {/* Bidang vertikal anak tangga */}
                <rect
                  x={DOOR_POS.x + insetL}
                  y={stepY}
                  width={DOOR_POS.w - insetL - insetR}
                  height="22"
                  fill={riserCol}
                />
                {/* Lapisan tipis debu abu-abu di tepi tangga */}
                <line
                  x1={DOOR_POS.x + insetL + 6}
                  y1={stepY - 2}
                  x2={DOOR_POS.x + DOOR_POS.w - insetR - 6}
                  y2={stepY - 2}
                  stroke="rgba(182, 178, 168, 0.28)"
                  strokeWidth="2.4"
                />
              </g>
            );
          })}

          {/* Pegangan besi (handrail) tangga darurat menuruni sisi kiri & kanan */}
          <line
            x1={DOOR_POS.x + 28}
            y1={DOOR_POS.y + DOOR_POS.h - 122}
            x2={DOOR_POS.x + 74}
            y2={DOOR_POS.y + 296}
            stroke="#3a4046"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1={DOOR_POS.x + DOOR_POS.w - 22}
            y1={DOOR_POS.y + DOOR_POS.h - 122}
            x2={DOOR_POS.x + DOOR_POS.w - 54}
            y2={DOOR_POS.y + 296}
            stroke="#32383e"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Jejak kaki berdebu menuruni tangga lalu memudar (Bagian 3 sent 7) */}
          {state.stairFootprintsOp > 0.01 &&
            STAIR_FOOTPRINTS.map(([fx, fy, frot, fsc], idx) => {
              const stepAppear = clamp01(state.stairFootprints - idx);
              const op = stepAppear * state.stairFootprintsOp;
              return renderFootprint(fx, fy, frot, fsc, op, `stair-fp-${idx}`);
            })}
        </g>

        {/* Ganjal pintu kayu/besi saat pintu disandarkan tetap terbuka (Bagian 3 sent 5+) */}
        {state.doorPropped > 0.02 && (
          <g
            transform={`translate(${DOOR_POS.x + DOOR_POS.w - 64}, ${DOOR_POS.y + DOOR_POS.h + 4})`}
            opacity={clamp01(state.doorPropped).toFixed(3)}
          >
            <polygon points="0,8 34,8 28,-8 4,2" fill="#6b4a2c" stroke="#1e140b" strokeWidth="2" />
          </g>
        )}

        {/* DAUN PINTU BESI TANGGA DARURAT (berputar membuka dari engsel kanan) */}
        <g
          transform={`translate(${DOOR_POS.x + DOOR_POS.w}, ${DOOR_POS.y}) skewY(${doorSkewY.toFixed(2)}) scale(${doorScaleX.toFixed(3)}, 1)`}
        >
          {/* Daun pintu besi utama */}
          <rect
            x={-DOOR_POS.w}
            y="0"
            width={DOOR_POS.w}
            height={DOOR_POS.h - 10}
            fill="url(#l3_steelDoorGrad)"
            stroke="#0e1114"
            strokeWidth="3.5"
          />
          {/* Panel lekuk pintu besi industri */}
          <rect
            x={-DOOR_POS.w + 22}
            y="26"
            width={DOOR_POS.w - 44}
            height="286"
            rx="3"
            fill="none"
            stroke="#161b20"
            strokeWidth="3.5"
          />
          <rect
            x={-DOOR_POS.w + 22}
            y="346"
            width={DOOR_POS.w - 44}
            height="332"
            rx="3"
            fill="none"
            stroke="#161b20"
            strokeWidth="3.5"
          />
          {/* Paku keling besi pinggir pintu */}
          {[42, 160, 290, 420, 550, 672].map((ry, i) => (
            <React.Fragment key={i}>
              <circle cx={-DOOR_POS.w + 11} cy={ry} r="3" fill="#4f565e" />
              <circle cx={-11} cy={ry} r="3" fill="#4f565e" />
            </React.Fragment>
          ))}
          {/* Noda karat tua di bagian bawah pintu besi */}
          <ellipse cx={-DOOR_POS.w + 78} cy="642" rx="46" ry="26" fill="#4f2c1b" opacity="0.34" />
          <ellipse cx={-66} cy="612" rx="34" ry="22" fill="#482718" opacity="0.3" />

          {/* PLAKAT ANGKA 8 + TANDA "TANGGA DARURAT" DI PINTU BESI */}
          <g transform={`translate(${-DOOR_POS.w / 2}, 106)`}>
            {/* Plakat kotak angka 8 */}
            <rect
              x="-36"
              y="-54"
              width="72"
              height="68"
              rx="6"
              fill={mixRgba([42, 18, 18], [134, 34, 30], lit * 0.8 + 0.2, 0.96)}
              stroke="#c9bda8"
              strokeWidth="3"
            />
            <text
              x="0"
              y="-18"
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="Arial, Helvetica, sans-serif"
              fontSize="44"
              fontWeight="900"
              fill="#f3ead8"
            >
              8
            </text>
            {/* Papan tanda "TANGGA DARURAT" */}
            <rect
              x="-96"
              y="32"
              width="192"
              height="48"
              rx="4"
              fill={mixRgba([42, 18, 18], [134, 34, 30], lit * 0.8 + 0.2, 0.96)}
              stroke="#c9bda8"
              strokeWidth="2.8"
            />
            <text
              x="0"
              y="57"
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="Arial, Helvetica, sans-serif"
              fontSize="19"
              fontWeight="800"
              letterSpacing="1.2"
              fill="#f4ecdc"
            >
              TANGGA DARURAT
            </text>
          </g>

          {/* Gagang pintu besi (bergetar halus tanpa disentuh pada B1 sent 9) */}
          <g transform={`translate(${DOOR_HANDLE_POS.x - (DOOR_POS.x + DOOR_POS.w)}, ${DOOR_HANDLE_POS.y - DOOR_POS.y})`}>
            <rect
              x="-14"
              y="-34"
              width="28"
              height="74"
              rx="5"
              fill="#2e343a"
              stroke="#0f1215"
              strokeWidth="2.4"
            />
            <g transform={`rotate(${handleJitterDeg.toFixed(2)})`}>
              <rect
                x="-6"
                y="-6"
                width="54"
                height="13"
                rx="5"
                fill={state.handleVibrate > 0.1 ? "#9b876a" : "#6c645a"}
                stroke="#181614"
                strokeWidth="2.2"
              />
              <circle cx="0" cy="0" r="9" fill="#7c7366" stroke="#181614" strokeWidth="2" />
            </g>
            {/* Riak halus getaran gagang pintu (B1 sent 9) */}
            {state.handleVibrate > 0.1 && (
              <circle
                cx="18"
                cy="2"
                r={22 + Math.abs(Math.sin(t * 14)) * 18}
                fill="none"
                stroke="rgba(220, 232, 246, 0.52)"
                strokeWidth="2.4"
                opacity={(state.handleVibrate * 0.72).toFixed(3)}
              />
            )}
          </g>

          {/* RANTAI BESI TERLILIT DI GAGANG PINTU (melonggar saat gembok dibuka di B3) */}
          <g
            transform={`translate(${(-DOOR_POS.w + 40 + chainRattleX).toFixed(1)}, 392)`}
            opacity={(1 - state.doorOpen * 0.4).toFixed(3)}
          >
            {[0, 1, 2, 3, 4, 5].map((ci) => {
              const droop = state.chainLoose * (26 + ci * 14);
              const cx = -34 + ci * 14;
              const cy = -8 + Math.sin(ci * 0.9) * 8 + droop;
              return (
                <ellipse
                  key={ci}
                  cx={cx}
                  cy={cy.toFixed(1)}
                  rx="10"
                  ry="6.5"
                  fill="none"
                  stroke={ci % 2 === 0 ? "#685546" : "#4e4138"}
                  strokeWidth="4.2"
                  transform={`rotate(${ci % 2 === 0 ? 22 : -18} ${cx} ${cy.toFixed(1)})`}
                />
              );
            })}
          </g>
        </g>

        {/* GEMBOK BESI BERKARAT (terpasang -> terbuka -> jatuh ke lantai di B3 sent 1) */}
        <g
          transform={`translate(${padlockX.toFixed(1)}, ${padlockY.toFixed(1)}) rotate(${padlockRot.toFixed(1)})`}
        >
          {/* Belenggu U gembok (terangkat saat padlockLocked -> 0) */}
          <path
            d={`M-12,${(-12 - shackleLift).toFixed(1)} L-12,${(-28 - shackleLift).toFixed(1)} A12,12 0 0,1 12,${(-28 - shackleLift).toFixed(1)} L12,${(-12 - shackleLift * 0.3).toFixed(1)}`}
            fill="none"
            stroke="#7d7268"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          {/* Badan gembok besi tua */}
          <rect
            x="-19"
            y="-12"
            width="38"
            height="42"
            rx="5"
            fill="url(#l3_rustIron)"
            stroke="#1b120c"
            strokeWidth="2.5"
          />
          <circle cx="0" cy="6" r="4.5" fill="#18100a" />
          <polygon points="-2.5,8 2.5,8 4,19 -4,19" fill="#18100a" />
        </g>

        {/* Celah gelap bawah pintu besi + kepulan debu beterbangan (B1 sent 7-8) */}
        <rect
          x={DOOR_POS.x + 2}
          y={DOOR_POS.y + DOOR_POS.h - 10}
          width={DOOR_POS.w - 4}
          height="12"
          fill="#05070a"
        />
        {state.doorDustOut > 0.02 && (
          <g
            transform={`translate(${DOOR_POS.cx}, ${DOOR_POS.y + DOOR_POS.h - 2})`}
            opacity={clamp01(state.doorDustOut).toFixed(3)}
          >
            {DOOR_GAP_DUST.map(([dx, dy, rx, ry, driftX, riseY, phase], i) => {
              const p = (t * 0.72 + phase) % 1;
              const px = dx + driftX * p;
              const py = dy + riseY * p;
              const env = Math.sin(p * Math.PI);
              return (
                <ellipse
                  key={i}
                  cx={px.toFixed(1)}
                  cy={py.toFixed(1)}
                  rx={(rx * (0.75 + p * 0.55)).toFixed(1)}
                  ry={(ry * (0.7 + p * 0.5)).toFixed(1)}
                  fill="rgba(206, 204, 196, 0.34)"
                  opacity={(env * 0.85).toFixed(3)}
                />
              );
            })}
          </g>
        )}

        {/* Riak getar akustik samar dari balik pintu darurat (langkah B1 sent 5 / ketukan B2 sent 4) */}
        {state.doorStepRipple > 0.04 && (
          <g>
            <circle
              cx={DOOR_POS.cx}
              cy={DOOR_POS.y + 340}
              r={28 + (1 - state.doorStepRipple) * 58}
              fill="none"
              stroke="rgba(218, 228, 240, 0.52)"
              strokeWidth="3"
              opacity={(state.doorStepRipple * 0.72).toFixed(3)}
            />
            <circle
              cx={DOOR_POS.cx}
              cy={DOOR_POS.y + 340}
              r={54 + (1 - state.doorStepRipple) * 86}
              fill="none"
              stroke="rgba(186, 206, 228, 0.36)"
              strokeWidth="2"
              opacity={(state.doorStepRipple * 0.52).toFixed(3)}
            />
          </g>
        )}
      </g>

      {/* =====================================================================
          4. JEJAK KAKI BERDEBU DI KARPET MERAH MENUJU LIFT
         ===================================================================== */}
      {state.corridorFootprintsOp > 0.01 &&
        CORRIDOR_FOOTPRINTS.map(([fx, fy, frot, fsc], idx) => {
          const appear = clamp01(state.corridorFootprints - idx);
          const op = appear * state.corridorFootprintsOp;
          return renderFootprint(fx, fy, frot, fsc, op, `corr-fp-${idx}`);
        })}

      {/* =====================================================================
          5. KUNCI BESI BERKARAT BESAR (di lantai lift B2 -> melayang ke gembok B3)
         ===================================================================== */}
      {state.keyVisible > 0.02 && (
        <g
          transform={`translate(${state.keyX.toFixed(1)}, ${state.keyY.toFixed(1)}) rotate(${state.keyRot.toFixed(1)}) scale(${state.keyScale.toFixed(3)})`}
          opacity={clamp01(state.keyVisible).toFixed(3)}
        >
          {state.keyGlow > 0.05 && (
            <ellipse
              cx="0"
              cy="0"
              rx="66"
              ry="34"
              fill={`rgba(255, 206, 128, ${(0.34 * state.keyGlow).toFixed(3)})`}
            />
          )}
          {/* Bayangan tipis di bawah kunci */}
          <ellipse cx="4" cy="12" rx="44" ry="8" fill="rgba(0, 0, 0, 0.42)" />
          {/* Kepala cincin kunci antik */}
          <circle
            cx="-28"
            cy="0"
            r="16"
            fill="none"
            stroke="url(#l3_rustIron)"
            strokeWidth="7"
          />
          <circle cx="-28" cy="0" r="8" fill="none" stroke="#a66f46" strokeWidth="1.6" opacity="0.6" />
          {/* Batang kunci besi berkarat */}
          <rect
            x="-13"
            y="-4.5"
            width="58"
            height="9"
            rx="4"
            fill="url(#l3_rustIron)"
            stroke="#22150e"
            strokeWidth="1.8"
          />
          {/* Gigi kunci klasik */}
          <rect x="24" y="4" width="7" height="15" rx="1.5" fill="#6f4328" stroke="#22150e" strokeWidth="1.5" />
          <rect x="35" y="4" width="8" height="19" rx="1.5" fill="#7d4c2d" stroke="#22150e" strokeWidth="1.5" />
          {/* Sorot kilap tipis pada besi berkarat */}
          <line x1="-10" y1="-2" x2="40" y2="-2" stroke="#d49b6a" strokeWidth="1.4" opacity="0.55" />
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 4: SOROT LAMPU DINDING, SOROT SENTER, KABUT DEBU TIPIS & PARTIKEL MELAYANG
// ============================================================================
const Layer4Atmosphere: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const flash = state.flashlightPower;
  const peace = state.warmPeace;

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
    >
      <defs>
        <linearGradient id="l4_flashCone" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={`rgba(220, 238, 255, ${(0.34 * flash).toFixed(3)})`} />
          <stop offset="68%" stopColor={`rgba(192, 224, 250, ${(0.15 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(164, 206, 240, 0)" />
        </linearGradient>
        <radialGradient id="l4_flashSpot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(238, 248, 255, ${(0.4 * flash).toFixed(3)})`} />
          <stop offset="55%" stopColor={`rgba(182, 218, 246, ${(0.16 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(160, 204, 240, 0)" />
        </radialGradient>
        <radialGradient id="l4_dustHazeGrad" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba([172, 186, 202], [248, 216, 168], peace * 0.85, 0.28)}
          />
          <stop
            offset="65%"
            stopColor={mixRgba([118, 134, 152], [218, 178, 128], peace * 0.85, 0.1)}
          />
          <stop offset="100%" stopColor="rgba(22, 26, 34, 0)" />
        </radialGradient>
        <linearGradient id="l4_moonShaft" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={mixRgba([176, 210, 242], [224, 224, 232], peace * 0.5, 0.22)}
          />
          <stop offset="100%" stopColor="rgba(92, 130, 170, 0)" />
        </linearGradient>
      </defs>

      {/* Berkas lembut cahaya bulan pucat dari jendela ujung koridor */}
      <polygon points="484,648 596,648 708,1368 372,1368" fill="url(#l4_moonShaft)" />

      {/* Kerucut pendar lembut dari 6 lampu dinding koridor (bertahap tanpa flicker kasar) */}
      {WALL_SCONCES.map(([sx, sy, sc, side], idx) => {
        const pwr = clamp01(state.sconcePowers[idx]);
        if (pwr <= 0.02) return null;
        return (
          <g key={idx}>
            <circle
              cx={(sx + side * -22 * sc).toFixed(1)}
              cy={(sy - 14 * sc).toFixed(1)}
              r={(112 * sc).toFixed(1)}
              fill={`rgba(255, 208, 118, ${(0.22 * pwr).toFixed(3)})`}
            />
            <ellipse
              cx={(sx + side * -32 * sc).toFixed(1)}
              cy={(sy + 148 * sc).toFixed(1)}
              rx={(138 * sc).toFixed(1)}
              ry={(210 * sc).toFixed(1)}
              fill={`rgba(242, 176, 84, ${(0.12 * pwr).toFixed(3)})`}
            />
          </g>
        );
      })}

      {/* Sorot senter menyapu pintu besi, celah debu, gagang & karpet (Bagian 1 sent 7-10) */}
      {flash > 0.02 && (
        <g>
          <polygon
            points={`504,1800 584,1800 ${(state.flashlightX + 152).toFixed(1)},${(state.flashlightY - 110).toFixed(1)} ${(state.flashlightX - 152).toFixed(1)},${(state.flashlightY - 110).toFixed(1)}`}
            fill="url(#l4_flashCone)"
          />
          <ellipse
            cx={state.flashlightX.toFixed(1)}
            cy={state.flashlightY.toFixed(1)}
            rx="168"
            ry="136"
            fill="url(#l4_flashSpot)"
          />
        </g>
      )}

      {/* Kabut debu tipis melayang lambat sepanjang koridor */}
      {CORRIDOR_DUST_HAZE.map(([cx, baseY, rx, ry, driftX, riseY, phase, baseOp], i) => {
        const mx = cx + Math.sin(t * 0.3 + phase) * driftX;
        const my = baseY + Math.cos(t * 0.25 + phase * 1.2) * riseY;
        const op = baseOp * (0.4 + 0.8 * state.dustDensity);
        return (
          <ellipse
            key={i}
            cx={mx.toFixed(1)}
            cy={my.toFixed(1)}
            rx={rx}
            ry={ry}
            fill="url(#l4_dustHazeGrad)"
            opacity={clamp01(op).toFixed(3)}
          />
        );
      })}

      {/* Partikel debu halus melayang di udara koridor */}
      {FLOATING_DUST_MOTES.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const mx = x + Math.sin(t * 0.44 + phase) * dx;
        const my = y + Math.cos(t * 0.36 + phase * 1.1) * dy;
        const pulse = 0.62 + 0.38 * Math.sin(t * 1.6 + phase * 2.0);
        const op = baseOp * pulse * (0.5 + 0.55 * state.dustDensity + 0.25 * peace);
        return (
          <circle
            key={i}
            cx={mx.toFixed(1)}
            cy={my.toFixed(1)}
            r={r}
            fill={mixRgba([206, 224, 240], [255, 224, 166], clamp01(peace * 0.85 + 0.25), op)}
          />
        );
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 5 (FOREGROUND BURAM): TIRAI KORIDOR DEKAT & DEBU LENSA / BOKEH
// ============================================================================
const Layer5Foreground: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const swayL = Math.sin(t * 0.72) * 7;
  const swayR = Math.cos(t * 0.68) * 7.5;
  const drapeCol = mixRgba([14, 9, 12], [36, 18, 20], peace * 0.7, 0.92);
  const drapeFold = mixRgba([24, 14, 18], [58, 28, 30], peace * 0.7, 0.58);

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
    >
      {/* Tirai hotel buram di tepi kiri atas & bawah */}
      <g transform={`translate(${swayL.toFixed(1)}, 0)`}>
        <path
          d="M-180,-120 L118,-120 Q82,360 44,820 Q16,1260 -24,1980 L-180,1980 Z"
          fill={drapeCol}
        />
        <path
          d="M-64,-120 Q36,360 6,840 Q-18,1280 -54,1980 L-12,1980 Q24,1280 48,840 Q78,360 -18,-120 Z"
          fill={drapeFold}
        />
      </g>

      {/* Tirai hotel buram di tepi kanan atas & bawah */}
      <g transform={`translate(${swayR.toFixed(1)}, 0)`}>
        <path
          d="M1260,-120 L962,-120 Q998,360 1036,820 Q1064,1260 1104,1980 L1260,1980 Z"
          fill={drapeCol}
        />
        <path
          d="M1144,-120 Q1044,360 1074,840 Q1098,1280 1134,1980 L1092,1980 Q1056,1280 1032,840 Q1002,360 1098,-120 Z"
          fill={drapeFold}
        />
      </g>

      {/* Partikel debu lensa & bokeh melayang dekat kamera */}
      {FORE_LENS_DUST.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const bx = x + Math.sin(t * 0.45 + phase) * dx;
        const by = y + Math.cos(t * 0.38 + phase * 1.2) * dy;
        const op = baseOp * (0.65 + 0.45 * state.dustDensity);
        return (
          <circle
            key={i}
            cx={bx.toFixed(1)}
            cy={by.toFixed(1)}
            r={r}
            fill={mixRgba([206, 224, 240], [255, 220, 168], clamp01(peace * 0.8 + 0.2), op)}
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
// KOMPONEN UTAMA: Cerita #24 TANGGA DARURAT LANTAI DELAPAN (Bagian 1, 2, 3)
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
    (0.08 + 0.04 * Math.sin(t * 2.1)) *
    (1 - state.warmPeace * 0.92);

  return (
    <AbsoluteFill style={{ backgroundColor: "#05070c", overflow: "hidden" }}>
      {/* LAPIS 1: Langit malam & bulan pucat di balik jendela ujung koridor */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.SKY)}>
        <Layer1WindowNight t={t} state={state} />
      </div>

      {/* LAPIS 2: Koridor hotel tua lantai 7 — dinding wallpaper kusam, karpet merah berpola, lampu dinding berderet */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.CORRIDOR)}>
        <Layer2CorridorShell t={t} state={state} />
      </div>

      {/* LAPIS 3 (TAJAM): Lift kuningan + indikator, foto lama berbingkai, pintu besi tangga darurat + gembok rantai, kunci, jejak */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.HERO)}>
        <Layer3CorridorHero t={t} state={state} />
      </div>

      {/* LAPIS 4: Pendar lampu dinding, sorot senter, berkas bulan, kabut debu tipis & partikel melayang */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.ATMOSPHERE)}>
        <Layer4Atmosphere t={t} state={state} />
      </div>

      {/* LAPIS 5 (foreground buram): Tirai tepi koridor & debu lensa/bokeh dekat kamera */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.FOREGROUND)}>
        <Layer5Foreground t={t} state={state} />
      </div>

      {/* Nuansa hangat tenang di akhir Bagian 3 */}
      {state.warmPeace > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 84% 72% at 50% 47%, rgba(255, 206, 132, ${(0.22 * state.warmPeace).toFixed(3)}) 0%, rgba(255, 174, 96, 0) 78%)`,
          }}
        />
      )}

      {/* Nuansa dingin mencekam halus saat ketegangan meningkat */}
      {chillGlow > 0.008 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 80% 68% at 50% 47%, rgba(146, 202, 238, 0) 34%, rgba(86, 146, 192, ${chillGlow.toFixed(3)}) 84%, rgba(140, 196, 232, ${(chillGlow * 1.28).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Vignette sinematik + gradasi atas/bawah untuk keterbacaan caption */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse 74% 64% at 50% 47%, rgba(0,0,0,0) 36%, rgba(4,6,10,0.52) 78%, rgba(2,4,8,0.86) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(to bottom, rgba(2,5,9,0.44) 0%, rgba(2,5,9,0) 14%, rgba(2,5,9,0) 76%, rgba(2,5,9,0.82) 100%)",
        }}
      />

      {/* Dim selama layar judul & penggelapan atmosfer */}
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
          TANGGA DARURAT
          <br />
          LANTAI DELAPAN
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 38,
            fontWeight: 600,
            color: "#d7e1ea",
            textShadow: "2px 2px 0 #000",
          }}
        >
          {`Cerita Fiksi Malam #24 · Bagian ${part} dari 3`}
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
