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
  SKY: { parallax: 0.14, scaleStart: 1.02, scaleEnd: 1.14, blur: 1.4 },
  DOME: { parallax: 0.36, scaleStart: 1.03, scaleEnd: 1.24, blur: 0.7 },
  HERO: { parallax: 0.64, scaleStart: 1.04, scaleEnd: 1.5, blur: 0 },
  ATMOSPHERE: { parallax: 1.0, scaleStart: 1.05, scaleEnd: 1.64, blur: 0.35 },
  FOREGROUND: { parallax: 1.48, scaleStart: 1.06, scaleEnd: 1.8, blur: 3.6 },
} as const;

// Titik fokus kamera interior ruang kubah observatorium tua
const CAMERA_ORIGIN = "50% 47%";

// Koordinat kunci adegan konsisten antar-bagian (kanvas vertikal 1080x1920)
const TARGET_STAR = { x: 642, y: 238 } as const; // Satu bintang terang dominan di celah kubah
const SCOPE_PIVOT = { cx: 432, cy: 988 } as const; // Poros dudukan teleskop raksasa di tengah
const DOOR_POS = { x: 108, y: 1082, w: 146, h: 274 } as const; // Pintu besi ruang kubah di kiri
const DESK_POS = { x: 636, y: 1218, w: 332, h: 158 } as const; // Meja kayu di bawah-kanan
const BOOK_POS = { x: 762, y: 1214 } as const; // Buku catatan bintang kulit tua di meja
const PEN_REST_POS = { x: 866, y: 1218 } as const; // Pena tua di sebelah buku
const KEY_DOOR_POS = { x: 258, y: 1246 } as const; // Kunci besi besar di dekat pintu kiri
const KEY_LOCK_POS = { x: 228, y: 1226 } as const; // Lubang kunci pintu besi ruang kubah

// Sudut teleskop (derajat, 0 = kanan mendatar, negatif = miring ke kanan-atas):
// Dari SCOPE_PIVOT (432,988) ke TARGET_STAR (642,238) => atan2(-750, 210) ≈ -74.36°
const SCOPE_ANGLE_DEAD = -36; // Mati / merunduk berdebu
const SCOPE_ANGLE_STAR = -74.3; // Mengarah tepat ke satu bintang terang dominan
const SCOPE_ANGLE_REST = -44; // Diam tenang di akhir B3

// Bintang latar langit malam puncak bukit (Lapis 1): [x, y, r, baseOp, phase, warmTint]
const SKY_STARS: ReadonlyArray<
  readonly [number, number, number, number, number, number]
> = [
  [364, 168, 1.5, 0.72, 0.3, 0.1],
  [418, 212, 1.8, 0.82, 1.4, 0.0],
  [468, 146, 1.4, 0.68, 2.2, 0.2],
  [512, 264, 1.9, 0.84, 0.9, 0.0],
  [562, 174, 1.6, 0.76, 3.1, 0.15],
  [596, 312, 1.5, 0.7, 1.8, 0.0],
  [688, 164, 1.7, 0.8, 2.7, 0.1],
  [712, 304, 1.4, 0.68, 3.8, 0.2],
  [432, 344, 1.8, 0.78, 1.1, 0.0],
  [496, 392, 1.5, 0.72, 2.5, 0.1],
  [554, 438, 1.6, 0.74, 4.1, 0.0],
  [624, 386, 1.4, 0.66, 0.7, 0.15],
  [678, 442, 1.7, 0.76, 1.9, 0.0],
  [456, 488, 1.3, 0.62, 2.8, 0.1],
  [532, 518, 1.6, 0.7, 3.4, 0.0],
  [608, 496, 1.5, 0.68, 0.5, 0.2],
  [402, 276, 1.3, 0.64, 4.4, 0.0],
  [582, 118, 1.5, 0.74, 2.1, 0.1],
  [488, 198, 1.2, 0.58, 3.6, 0.0],
  [668, 352, 1.3, 0.62, 1.3, 0.15],
  // Bintang terlihat lewat jendela celah dinding batu kiri & kanan
  [142, 694, 1.6, 0.76, 0.8, 0.0],
  [168, 728, 1.3, 0.64, 2.3, 0.1],
  [136, 756, 1.4, 0.68, 3.7, 0.0],
  [916, 686, 1.6, 0.78, 1.5, 0.0],
  [942, 722, 1.4, 0.66, 2.9, 0.15],
  [924, 758, 1.5, 0.7, 4.2, 0.0],
];

// Awan malam tipis melintas di balik celah kubah (Lapis 1): [cx, cy, rx, ry, speed, phase, opacity]
const SKY_CLOUDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [448, 352, 152, 24, 2.4, 0.4, 0.26],
  [622, 424, 168, 28, 2.0, 1.8, 0.24],
  [526, 514, 184, 30, 2.8, 2.9, 0.22],
  [588, 286, 134, 20, 1.8, 0.9, 0.18],
];

// Jejak debu di lantai batu menuju meja kayu (B1 sent 9 -> pudar B3 sent 8):
// [x, y, rotDeg, scale]
const DESK_FOOTPRINTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [256, 1368, 84, 0.74],
  [316, 1384, 88, 0.78],
  [378, 1372, 86, 0.8],
  [442, 1392, 92, 0.82],
  [506, 1378, 86, 0.84],
  [568, 1394, 82, 0.86],
  [624, 1376, 72, 0.88],
];

// Jejak debu yang berhenti tepat di bawah lensa mata (eyepiece) teleskop (B2 sent 8 -> pudar B3 sent 8):
// Eyepiece saat teleskop mengarah bintang berada sekitar x=366, y=1216 -> lantai tepat di bawahnya x=362, y=1348
const LENS_FOOTPRINTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [234, 1352, 76, 0.7],
  [280, 1344, 82, 0.74],
  [324, 1356, 74, 0.78],
  [358, 1342, 54, 0.8],
  [380, 1354, 26, 0.82],
];

// Kabut tipis malam di ruang kubah observatorium (Lapis 4):
// [cx, baseY, rx, ry, driftX, riseY, phase, baseOp]
const DOME_MIST_PUFFS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number, number]
> = [
  [248, 760, 260, 56, 26, -10, 0.4, 0.2],
  [546, 668, 300, 62, -22, -12, 1.5, 0.22],
  [838, 840, 268, 56, 20, -10, 2.4, 0.2],
  [312, 1110, 296, 62, -24, -12, 0.9, 0.22],
  [736, 1148, 310, 64, 22, -10, 2.0, 0.22],
  [534, 1392, 376, 72, -18, -8, 3.1, 0.24],
  [540, 446, 226, 46, 16, -10, 1.2, 0.16],
];

// Partikel debu halus beterbangan di sorot bintang & senter (Lapis 4):
// [x, y, r, dx, dy, phase, baseOp]
const FLOATING_DUST_MOTES: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [184, 438, 2.1, 18, -14, 0.3, 0.56],
  [292, 554, 2.4, -14, -18, 1.2, 0.62],
  [384, 486, 2.2, 16, -16, 2.1, 0.64],
  [456, 612, 2.6, -16, -18, 0.8, 0.72],
  [524, 504, 2.4, 18, -14, 2.9, 0.74],
  [588, 636, 2.7, -14, -20, 1.6, 0.74],
  [654, 538, 2.3, 16, -18, 3.5, 0.72],
  [734, 684, 2.7, -18, -16, 0.6, 0.72],
  [814, 608, 2.4, 20, -18, 2.4, 0.66],
  [892, 760, 2.3, -16, -20, 4.1, 0.62],
  [224, 882, 2.4, 16, -18, 3.1, 0.64],
  [348, 962, 2.3, -18, -14, 4.4, 0.66],
  [468, 898, 2.6, 14, -20, 1.9, 0.74],
  [574, 854, 2.5, -12, -22, 2.6, 0.74],
  [672, 926, 2.5, 16, -18, 1.0, 0.74],
  [764, 992, 2.7, -16, -16, 3.8, 0.76],
  [850, 920, 2.4, 14, -20, 1.7, 0.68],
  [922, 1054, 2.2, -18, -14, 4.2, 0.6],
  [196, 1172, 2.5, 18, -18, 0.5, 0.64],
  [310, 1222, 2.6, -14, -16, 2.2, 0.7],
  [434, 1260, 2.3, 16, -18, 3.3, 0.66],
  [558, 1196, 2.7, -12, -18, 1.4, 0.72],
  [694, 1218, 2.8, 18, -16, 4.6, 0.76],
  [788, 1244, 2.9, -16, -20, 2.7, 0.78],
  [868, 1198, 2.5, 14, -18, 0.9, 0.72],
  [512, 348, 2.2, -14, -12, 1.3, 0.64],
  [606, 378, 2.3, 16, -14, 3.6, 0.66],
  [478, 1372, 2.4, -14, -16, 3.9, 0.6],
  [632, 1388, 2.5, 12, -14, 1.8, 0.6],
  [746, 1318, 2.6, -14, -22, 0.4, 0.74],
  [412, 748, 2.3, 14, -18, 2.3, 0.68],
  [616, 1054, 2.6, -15, -16, 0.7, 0.72],
];

// Partikel debu lensa & bokeh foreground (Lapis 5): [x, y, r, dx, dy, phase, opacity]
const FORE_LENS_DUST: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  [104, 384, 12.0, 20, -18, 0.4, 0.15],
  [252, 692, 9.5, -16, -16, 1.7, 0.13],
  [888, 438, 12.5, 22, -20, 2.8, 0.15],
  [954, 920, 10.2, -18, -18, 4.1, 0.14],
  [158, 1286, 11.5, 22, -22, 1.1, 0.15],
  [818, 1348, 9.0, -14, -18, 3.3, 0.13],
  [512, 286, 8.2, 16, -14, 5.0, 0.12],
  [652, 1214, 10.0, -20, -18, 0.9, 0.13],
  [88, 862, 10.8, 18, -16, 2.3, 0.14],
  [986, 1418, 9.4, -20, -18, 4.5, 0.13],
  [364, 1442, 8.2, 14, -16, 1.9, 0.12],
  [744, 344, 9.8, -16, -14, 3.7, 0.12],
];

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const easeInOut = (x: number): number => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Integral halus dari smoothstep untuk percepatan putaran kubah & roda gigi tanpa lonjakan
const smoothRampIntegral = (x: number, tStart: number, rampDur: number): number => {
  if (x <= tStart) return 0;
  const u = x - tStart;
  if (u <= rampDur) {
    const p = u / rampDur;
    return rampDur * p * p * p * (1 - 0.5 * p);
  }
  return 0.5 * rampDur + (u - rampDur);
};

// Generator deterministik path SVG roda gigi besi/kuningan dudukan teleskop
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

const GEAR_PATH_MOUNT_BIG = buildGearPath(18, 64, 53);
const GEAR_PATH_MOUNT_MID = buildGearPath(12, 42, 33);
const GEAR_PATH_MOUNT_SMALL = buildGearPath(10, 28, 21);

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

// Ambil waktu mulai dan selesai tiap kalimat dari larik words (sent 0..10) dengan fallback aman
const getSentBounds = (words: readonly W[]): { starts: number[]; ends: number[] } => {
  const starts: number[] = [];
  const ends: number[] = [];
  for (const item of words) {
    if (starts[item.sent] === undefined) {
      starts[item.sent] = item.start;
    }
    ends[item.sent] = item.end;
  }
  const totalEnd = words.length > 0 ? words[words.length - 1].end : 33;
  for (let i = 0; i < 11; i++) {
    if (starts[i] === undefined) {
      starts[i] = i === 0 ? 0 : Math.min(totalEnd, (ends[i - 1] ?? (i * 3)) + 0.25);
    }
    if (ends[i] === undefined) {
      ends[i] = Math.min(totalEnd, starts[i] + 2.5);
    }
  }
  return { starts, ends };
};

const BOUNDS1 = getSentBounds(CLEAN_WORDS1);
const BOUNDS2 = getSentBounds(CLEAN_WORDS2);
const BOUNDS3 = getSentBounds(CLEAN_WORDS3);

// Susun keyframe waktu kamera per kalimat dengan jeda transisi minimal 0.55s agar pan/zoom selalu halus
const buildCamTimes = (starts: readonly number[], ends: readonly number[]): number[] => {
  const out: number[] = [-3.0];
  for (let i = 0; i < 11; i++) {
    const prev = out[out.length - 1];
    const startKey =
      i === 0 ? starts[i] : Math.max(starts[i], Math.min(ends[i] - 0.35, prev + 0.55));
    const endKey = Math.max(ends[i], startKey + 0.3);
    out.push(startKey, endKey);
  }
  out.push(ends[10] + 1.8);
  return out;
};

// Interpolasi mulus antar-keyframe waktu (narTime -> nilai) untuk kamera & properti tiap beat
const smoothTimeline = (
  x: number,
  times: readonly number[],
  values: readonly number[]
): number => {
  const count = Math.min(times.length, values.length);
  if (count === 0) return 0;
  if (x <= times[0]) return values[0];
  const last = count - 1;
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
  domeSlitOpen: number; // 0 tertutup rapat gelap, 1 terbuka lebar menampilkan langit bintang
  domeRotShift: number; // pergeseran horisontal rusuk & rel gigi kubah saat berputar (px)
  starRadiance: number; // 0..1 intensitas pendar satu bintang terang dominan
  morningLight: number; // 0..1 cahaya pagi pucat tipis dari celah kubah (B2 sent 0-1)
  scopeAngleDeg: number; // sudut tabung teleskop (-36 mati -> -74.3 mengarah tepat ke bintang)
  mountGearDeg: number; // akumulasi sudut putaran roda gigi dudukan teleskop
  lensGlow: number; // 0..1 pendar cahaya bintang pada lensa teleskop (B3 sent 4)
  doorOpen: number; // 0 tertutup, 1 terbuka ke lorong tangga
  keyVisible: number; // 0..1 opasitas kunci besi besar
  keyX: number;
  keyY: number;
  keyRot: number;
  keyScale: number;
  keyGlow: number;
  keyTremble: number; // 0..1 getaran halus kunci besi saat larangan terasa (B1 sent 2)
  bookOpen: number; // 0 buku catatan tertutup, 1 terbuka di meja
  bookBlankMode: number; // 0 halaman lama penuh garis berhenti, 1 halaman terakhir kosong bersih
  bookGlow: number; // 0..1 pendar lembut pada buku catatan bintang
  penShift: number; // 0 diam di samping buku, 1 bergeser sendiri mendekati halaman kosong (B2 sent 10)
  penWriteProgress: number; // 0..1 kemajuan pena menulis garis catatan di halaman terakhir (B3 sent 5)
  flashlightPower: number; // 0..1 sorot senter kuning hangat menyapu
  flashlightX: number;
  flashlightY: number;
  deskFootprints: number; // 0..7 jumlah jejak debu muncul menuju meja (B1 sent 9)
  deskFootprintsOp: number; // 0..1 opasitas jejak menuju meja
  lensFootprints: number; // 0..5 jumlah jejak debu berhenti di bawah lensa teleskop (B2 sent 8)
  lensFootprintsOp: number; // 0..1 opasitas jejak di bawah lensa
  windSweep: number; // 0..1 hembusan angin menyapu jejak debu hilang (B3 sent 8)
  dustDensity: number; // 0..1 kepadatan kabut & debu beterbangan
  warmPeace: number; // 0..1 pergeseran suhu udara & cahaya menjadi hangat tenang (B3 akhir)
  dreadDim: number; // 0..0.42 penggelapan atmosfer bertahap
  coldPulse: number; // 0..1 nuansa biru dingin malam mencekam
}

const computeSceneState = (part: number, t: number, narTime: number): SceneState => {
  const nt = Math.max(-3, narTime);
  const breatheX = Math.sin(t * 0.46) * 2.8;
  const breatheY = Math.cos(t * 0.37) * 2.1;

  // --- BAGIAN 1: KUBAH TERTUTUP, KUNCI & LARANGAN, TELESKOP MATI, KUBAH BERPUTAR, SENTER, PINTU, BUKU ---
  if (part === 1) {
    const s = BOUNDS1.starts;
    const e = BOUNDS1.ends;
    const camTimes = buildCamTimes(s, e);

    // 24 nilai: [-3, s0,e0, s1,e1, s2,e2, s3,e3, s4,e4, s5,e5, s6,e6, s7,e7, s8,e8, s9,e9, s10,e10, end+1.8]
    const camX =
      smoothTimeline(nt, camTimes, [
        8, 4, -6, 178, 196, 186, 172, 46, 32, -18, -32, 188, 206, 218, 224, 18, -28, 36, -64, -38,
        -156, -212, -222, -214,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        34, 28, 16, -184, -198, -168, -148, 18, 4, 286, 308, -164, -182, -196, -206, 118, 162, -38,
        -68, -216, -234, -208, -214, -206,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.06, 0.08, 0.16, 0.56, 0.64, 0.64, 0.58, 0.48, 0.56, 0.42, 0.52, 0.54, 0.6, 0.64, 0.7,
      0.38, 0.48, 0.32, 0.38, 0.56, 0.66, 0.7, 0.76, 0.72,
    ]);

    // Kubah besi berputar pelan & celah membuka tepat tengah malam (sent 4)
    const domeSlitOpen = smoothTimeline(nt, [s[4] + 0.1, e[4] + 0.25], [0, 1]);
    const domeSpinActive =
      smoothRampIntegral(nt, s[4] - 0.05, 0.85) - smoothRampIntegral(nt, e[4] + 0.35, 0.9);
    const domeRotShift = domeSpinActive * 56;

    // Kunci besi besar muncul diserahkan dekat pintu (sent 1), bergetar halus saat larangan (sent 2),
    // tetap terlihat dekat pintu saat senter naik (sent 5) & pintu terbuka sendiri (sent 6)
    const keyAppear = smoothTimeline(nt, [s[1] - 0.15, s[1] + 0.7], [0, 1]);
    const keyFadeLate = smoothTimeline(nt, [e[6] + 0.2, s[7] + 0.6], [1, 0.42]);
    const keyVisible = keyAppear * keyFadeLate;
    const keyTremble = smoothTimeline(
      nt,
      [s[2] - 0.1, s[2] + 0.35, e[2] - 0.1, e[2] + 0.45],
      [0, 1, 0.92, 0]
    );
    const keyGlow =
      smoothTimeline(nt, [s[1], s[1] + 0.7, e[1], s[3]], [0, 0.92, 0.68, 0.18]) +
      smoothTimeline(nt, [s[5] - 0.1, s[5] + 0.5, e[6], s[7] + 0.4], [0, 0.78, 0.88, 0.12]);

    // Sorot senter kuning hangat menyapu tangga/pintu (sent 5-6) lalu ruangan gelap kosong (sent 8)
    const flashPartA = smoothTimeline(
      nt,
      [s[5] - 0.2, s[5] + 0.35, e[6] - 0.1, e[6] + 0.5],
      [0, 0.94, 0.92, 0]
    );
    const flashPartB = smoothTimeline(
      nt,
      [s[8] - 0.2, s[8] + 0.35, e[9] - 0.1, e[9] + 0.55],
      [0, 0.9, 0.84, 0]
    );
    const flashlightPower = clamp01(Math.max(flashPartA, flashPartB));
    const flashlightX =
      smoothTimeline(
        nt,
        [s[5], e[5], s[6], e[6], s[8], (s[8] + e[8]) / 2, e[8], s[9], e[9]],
        [182, 232, 198, 226, 268, 560, 824, 412, 654]
      ) +
      Math.sin(t * 1.5) * 9;
    const flashlightY =
      smoothTimeline(
        nt,
        [s[5], e[5], s[6], e[6], s[8], (s[8] + e[8]) / 2, e[8], s[9], e[9]],
        [1288, 1178, 1214, 1236, 940, 868, 1020, 1368, 1344]
      ) +
      Math.cos(t * 1.3) * 7;

    // Pintu kubah terbuka sendiri padahal kunci masih terlihat dekat pintu (sent 6)
    const doorOpen = smoothTimeline(nt, [s[6] - 0.05, e[6] + 0.15], [0, 0.86]);

    // Teleskop raksasa diam mati (sent 0-6), lalu bergerak perlahan mengarah tepat ke satu bintang (sent 7)
    const scopeSlew = smoothTimeline(nt, [s[7] - 0.05, e[7] + 0.2], [0, 1]);
    const scopeAngleDeg = SCOPE_ANGLE_DEAD + (SCOPE_ANGLE_STAR - SCOPE_ANGLE_DEAD) * scopeSlew;
    const mountGearDeg = scopeSlew * 145;

    // Jejak debu muncul satu per satu menuju meja (sent 9)
    const deskFootprints = smoothTimeline(
      nt,
      [s[9] - 0.05, s[9] + 0.2, e[9] - 0.1, e[9] + 0.3],
      [0, 0.8, 7, 7]
    );

    // Buku catatan bintang di meja terbuka sendiri berpendar halus (sent 10)
    const bookOpen = smoothTimeline(nt, [s[10] - 0.05, e[10] - 0.15], [0, 1]);
    const bookGlow = smoothTimeline(nt, [s[10], s[10] + 0.65, e[10] + 0.8], [0, 0.84, 0.92]);

    return {
      camX,
      camY,
      dolly,
      domeSlitOpen,
      domeRotShift,
      starRadiance: smoothTimeline(nt, [s[4], e[4], s[7], e[7], e[10]], [0.22, 0.68, 0.78, 0.96, 0.82]),
      morningLight: 0,
      scopeAngleDeg,
      mountGearDeg,
      lensGlow: smoothTimeline(nt, [s[7], e[7], s[8] + 0.6], [0, 0.56, 0.22]),
      doorOpen,
      keyVisible,
      keyX: KEY_DOOR_POS.x + Math.sin(t * 18) * 1.8 * keyTremble,
      keyY: KEY_DOOR_POS.y + Math.cos(t * 15) * 1.2 * keyTremble,
      keyRot: -22 + Math.sin(t * 21) * 2.8 * keyTremble,
      keyScale: 1.06,
      keyGlow: clamp01(keyGlow),
      keyTremble,
      bookOpen,
      bookBlankMode: 0,
      bookGlow,
      penShift: 0,
      penWriteProgress: 0,
      flashlightPower,
      flashlightX,
      flashlightY,
      deskFootprints,
      deskFootprintsOp: deskFootprints > 0.05 ? 1 : 0,
      lensFootprints: 0,
      lensFootprintsOp: 0,
      windSweep: 0,
      dustDensity: smoothTimeline(nt, [-3, s[3], s[4], s[8], e[10]], [0.56, 0.78, 0.74, 0.86, 0.88]),
      warmPeace: 0,
      dreadDim: smoothTimeline(
        nt,
        [-3, s[2], e[2], s[4], s[6], s[8], e[10], e[10] + 1.5],
        [0.06, 0.22, 0.24, 0.14, 0.2, 0.26, 0.22, 0.3]
      ),
      coldPulse: smoothTimeline(nt, [-3, s[2], s[4], s[6], s[8], e[10]], [0.18, 0.48, 0.54, 0.72, 0.82, 0.86]),
    };
  }

  // --- BAGIAN 2: CAHAYA PAGI, BUKU & BINTANG SAMA, TUTUP BERDEBU, MALAM KEDUA, JEJAK LENSA, PENA BERGESER ---
  if (part === 2) {
    const s = BOUNDS2.starts;
    const e = BOUNDS2.ends;
    const camTimes = buildCamTimes(s, e);

    const camX =
      smoothTimeline(nt, camTimes, [
        -182, -196, -206, -214, -208, -94, -108, -218, -224, 16, 4, -24, -36, 178, 92, 14, -26,
        122, 134, -208, -222, -238, -248, -242,
      ]) + breatheX;
    const camY =
      smoothTimeline(nt, camTimes, [
        -192, -204, -214, -218, -210, 304, 322, -212, -220, 42, 24, 286, 308, -152, -32, 114, 152,
        -214, -228, -206, -216, -216, -222, -214,
      ]) + breatheY;
    const dolly = smoothTimeline(nt, camTimes, [
      0.54, 0.6, 0.66, 0.7, 0.68, 0.54, 0.64, 0.72, 0.78, 0.24, 0.16, 0.44, 0.56, 0.54, 0.46, 0.42,
      0.52, 0.64, 0.72, 0.7, 0.76, 0.78, 0.84, 0.8,
    ]);

    // Cahaya pagi pucat tipis dari celah (sent 0-1), lalu kembali malam (sent 2+)
    const morningLight = smoothTimeline(nt, [-3, s[0], e[1], s[2] + 0.45], [0.85, 0.92, 0.86, 0]);

    // Celah kubah: sedikit terbuka pagi (sent 0-1), membuka ke bintang (sent 2-3), tertutup gelap (sent 4), berputar membuka malam kedua (sent 5+)
    const domeSlitOpen = smoothTimeline(
      nt,
      [-3, e[1], s[2] + 0.5, e[3], s[4] + 0.5, e[4], s[5] + 0.15, e[5] + 0.25],
      [0.3, 0.32, 0.88, 0.82, 0, 0, 0.04, 1]
    );
    const domeSpin2 =
      smoothRampIntegral(nt, s[5], 0.8) - smoothRampIntegral(nt, e[5] + 0.35, 0.85);
    const domeRotShift = 42 + domeSpin2 * 56;

    // Teleskop: mengarah bintang saat cerita astronom (sent 0-3), mati merunduk saat ditutup (sent 4), kembali mengarah bintang sama persis (sent 7)
    const scopeMix = smoothTimeline(
      nt,
      [-3, e[3], s[4] + 0.55, s[5] + 0.4, s[7] - 0.1, e[7] + 0.15],
      [0.86, 0.86, 0, 0, 0.32, 1]
    );
    const scopeAngleDeg = SCOPE_ANGLE_DEAD + (SCOPE_ANGLE_STAR - SCOPE_ANGLE_DEAD) * scopeMix;
    const mountGearDeg = scopeMix * 145;

    // Sorot senter kuning hangat naik ke ruang kubah (sent 6) dan menyinari jejak di bawah lensa (sent 8)
    const flashlightPower = smoothTimeline(
      nt,
      [s[6] - 0.2, s[6] + 0.35, e[6], s[7], e[7], s[8] + 0.25, e[8] - 0.1, s[9] + 0.35],
      [0, 0.92, 0.9, 0.56, 0.48, 0.9, 0.86, 0]
    );
    const flashlightX =
      smoothTimeline(
        nt,
        [s[6], e[6], s[7], e[7], s[8], e[8]],
        [188, 396, 472, 548, 342, 376]
      ) +
      Math.sin(t * 1.6) * 8;
    const flashlightY =
      smoothTimeline(
        nt,
        [s[6], e[6], s[7], e[7], s[8], e[8]],
        [1234, 960, 816, 720, 1344, 1348]
      ) +
      Math.cos(t * 1.4) * 6;

    // Buku terbuka halaman lama (sent 0-3) -> beralih ke halaman terakhir kosong bersih (sent 9-10)
    const bookBlankMode = smoothTimeline(nt, [s[8] + 0.5, s[9] + 0.35], [0, 1]);
    const bookGlow = smoothTimeline(
      nt,
      [-3, s[0], e[1], s[3], e[3], s[4] + 0.4, s[9] - 0.1, s[9] + 0.5, e[10]],
      [0.52, 0.68, 0.62, 0.74, 0.68, 0.14, 0.24, 0.86, 0.94]
    );

    // Pena tua di sebelah buku bergeser sendiri perlahan (sent 10)
    const penShift = smoothTimeline(nt, [s[10] + 0.05, e[10] + 0.15], [0, 1]);

    // Jejak debu berhenti tepat di bawah lensa teleskop (sent 8+)
    const lensFootprints = smoothTimeline(
      nt,
      [s[7] + 0.5, s[8] - 0.1, s[8] + 0.45, e[8]],
      [0, 2.2, 5, 5]
    );

    return {
      camX,
      camY,
      dolly,
      domeSlitOpen,
      domeRotShift,
      starRadiance: smoothTimeline(
        nt,
        [-3, s[2], e[2], s[4], s[5] + 0.5, s[7], e[7], e[10]],
        [0.42, 0.94, 0.98, 0.15, 0.72, 0.92, 0.98, 0.82]
      ),
      morningLight,
      scopeAngleDeg,
      mountGearDeg,
      lensGlow: smoothTimeline(nt, [s[7], e[7], s[8] + 0.5, e[8]], [0.1, 0.62, 0.58, 0.34]),
      doorOpen: smoothTimeline(nt, [-3, s[4], s[4] + 0.5, s[6] - 0.2, s[6] + 0.4], [0.4, 0.35, 0, 0.18, 0.86]),
      keyVisible: smoothTimeline(nt, [-3, s[4], s[6], s[7]], [0.3, 0.25, 0.55, 0.25]),
      keyX: KEY_DOOR_POS.x,
      keyY: KEY_DOOR_POS.y,
      keyRot: -22,
      keyScale: 0.96,
      keyGlow: 0.18,
      keyTremble: 0,
      bookOpen: smoothTimeline(nt, [-3, s[4], s[4] + 0.5, s[8], s[9] - 0.15], [1, 1, 0.3, 0.6, 1]),
      bookBlankMode,
      bookGlow,
      penShift,
      penWriteProgress: 0,
      flashlightPower,
      flashlightX,
      flashlightY,
      deskFootprints: 7,
      deskFootprintsOp: smoothTimeline(nt, [-3, s[4], s[4] + 0.6, s[8], s[9]], [0.5, 0.4, 0.2, 0.45, 0.62]),
      lensFootprints,
      lensFootprintsOp: smoothTimeline(nt, [s[7] + 0.4, s[8] + 0.1, e[10]], [0, 1, 0.94]),
      windSweep: 0,
      dustDensity: smoothTimeline(nt, [-3, s[3], s[4] + 0.4, s[6], e[10]], [0.56, 0.64, 0.94, 0.82, 0.84]),
      warmPeace: 0,
      dreadDim: smoothTimeline(
        nt,
        [-3, e[1], s[3], s[4] + 0.4, s[6], s[8], e[10], e[10] + 1.5],
        [0.02, 0.04, 0.14, 0.3, 0.18, 0.22, 0.24, 0.3]
      ),
      coldPulse: smoothTimeline(nt, [-3, e[1], s[3], s[5], s[8], e[10]], [0.06, 0.08, 0.38, 0.62, 0.78, 0.86]),
    };
  }

  // --- BAGIAN 3: SUASANA MELUNAK, LENSA BERPENDAR, PENA MENULIS, HANGAT, KUBAH MENUTUP, ANGIN, KUNCI, SUNYI ---
  const s = BOUNDS3.starts;
  const e = BOUNDS3.ends;
  const camTimes = buildCamTimes(s, e);

  const camX =
    smoothTimeline(nt, camTimes, [
      -52, -68, -94, -84, -108, -194, -214, -224, -216, 48, -42, -224, -234, -182, -74, -12, -16,
      74, -68, 206, 218, 86, 0, 0,
    ]) + breatheX;
  const camY =
    smoothTimeline(nt, camTimes, [
      168, 218, 286, 294, 248, -186, -208, -214, -206, 38, 194, -212, -220, -182, -72, 236, 114,
      -208, -218, -192, -202, -32, 34, 40,
    ]) + breatheY;
  const dolly = smoothTimeline(nt, camTimes, [
    0.34, 0.4, 0.48, 0.5, 0.46, 0.58, 0.68, 0.72, 0.68, 0.54, 0.64, 0.74, 0.82, 0.66, 0.42, 0.38,
    0.3, 0.52, 0.46, 0.62, 0.68, 0.3, 0.1, 0.08,
  ]);

  // Lensa teleskop berpendar & bintang bersinar terang (sent 4)
  const lensGlow = smoothTimeline(
    nt,
    [-3, s[3], s[4] - 0.1, s[4] + 0.55, e[4], s[5] + 0.4, s[7]],
    [0.24, 0.32, 0.48, 1.0, 0.96, 0.46, 0.14]
  );

  // Pena bergerak menulis garis catatan di halaman terakhir (sent 5)
  const penWriteProgress = smoothTimeline(nt, [s[5] + 0.08, e[5] - 0.12], [0, 1]);

  // Buku tertutup & udara dingin berubah hangat (sent 6)
  const bookOpen = smoothTimeline(nt, [-3, s[6] - 0.05, s[6] + 0.75], [1, 1, 0]);
  const warmPeace = smoothTimeline(
    nt,
    [-3, s[2], s[4], s[5], s[6] + 0.15, e[6], s[8], s[10], e[10] + 0.8],
    [0.08, 0.18, 0.28, 0.42, 0.66, 0.84, 0.92, 0.98, 1.0]
  );

  // Kubah besi menutup pelan celah menyempit + teleskop diam (sent 7)
  const domeSlitOpen = smoothTimeline(nt, [-3, s[7] - 0.1, e[7] + 0.25], [1, 1, 0.1]);
  const domeCloseSpin =
    smoothRampIntegral(nt, s[7] - 0.05, 0.85) - smoothRampIntegral(nt, e[7] + 0.25, 0.85);
  const domeRotShift = 84 - domeCloseSpin * 46;

  const scopeSettle = smoothTimeline(nt, [s[7] + 0.05, e[7] + 0.15], [0, 1]);
  const scopeAngleDeg = SCOPE_ANGLE_STAR + (SCOPE_ANGLE_REST - SCOPE_ANGLE_STAR) * scopeSettle;
  const mountGearDeg = (1 - scopeSettle) * 145 + scopeSettle * 40;

  // Angin menyapu jejak debu memudar hilang (sent 8)
  const windSweep = smoothTimeline(
    nt,
    [s[8] - 0.15, s[8] + 0.5, e[8] - 0.15, e[8] + 0.6],
    [0, 1, 0.92, 0]
  );
  const footprintsFade = smoothTimeline(nt, [s[8] + 0.12, e[8] + 0.05], [1, 0]);

  // Pintu besi menutup & kunci besi mengunci pintu kubah dengan tenang (sent 9)
  const doorOpen = smoothTimeline(nt, [-3, s[9] - 0.25, s[9] + 0.55], [0.86, 0.82, 0]);
  const keyToLock = smoothTimeline(nt, [s[9] - 0.05, s[9] + 0.7], [0, 1]);
  const keyTurnDeg = smoothTimeline(nt, [s[9] + 0.72, e[9] - 0.05], [0, 180]);
  const keyVisible = smoothTimeline(nt, [-3, s[9] - 0.25, s[9] + 0.25, e[9] + 0.2, s[10] + 0.45], [0.35, 0.45, 1, 0.96, 0.45]);
  const keyX = KEY_DOOR_POS.x + (KEY_LOCK_POS.x - KEY_DOOR_POS.x) * keyToLock;
  const keyY = KEY_DOOR_POS.y + (KEY_LOCK_POS.y - KEY_DOOR_POS.y) * keyToLock;
  const keyRot = -22 * (1 - keyToLock) + keyTurnDeg;
  const keyGlow = smoothTimeline(nt, [s[9] - 0.1, s[9] + 0.65, e[9], s[10] + 0.4], [0.16, 0.86, 0.9, 0.24]);

  return {
    camX,
    camY,
    dolly,
    domeSlitOpen,
    domeRotShift,
    starRadiance: smoothTimeline(nt, [-3, s[1], s[4] + 0.4, e[4], s[7], s[10]], [0.76, 0.86, 1.0, 1.0, 0.72, 0.64]),
    morningLight: 0,
    scopeAngleDeg,
    mountGearDeg,
    lensGlow,
    doorOpen,
    keyVisible,
    keyX,
    keyY,
    keyRot,
    keyScale: 1.0 + keyToLock * 0.08,
    keyGlow,
    keyTremble: 0,
    bookOpen,
    bookBlankMode: 1,
    bookGlow: smoothTimeline(nt, [-3, s[2], s[5] + 0.4, s[6] + 0.6, s[10]], [0.54, 0.78, 0.94, 0.36, 0.24]),
    penShift: smoothTimeline(nt, [-3, s[6] + 0.1, s[6] + 0.75], [1, 1, 0.12]),
    penWriteProgress,
    flashlightPower: 0,
    flashlightX: 540,
    flashlightY: 960,
    deskFootprints: 7,
    deskFootprintsOp: 0.72 * footprintsFade,
    lensFootprints: 5,
    lensFootprintsOp: 0.92 * footprintsFade,
    windSweep,
    dustDensity: smoothTimeline(nt, [-3, s[4], s[6], s[8], s[10]], [0.76, 0.64, 0.56, 0.48, 0.3]),
    warmPeace,
    dreadDim: smoothTimeline(nt, [-3, s[0] + 0.9, s[3], s[6]], [0.18, 0.08, 0.04, 0]),
    coldPulse: smoothTimeline(nt, [-3, s[1], s[3], s[6]], [0.32, 0.16, 0.06, 0]),
  };
};

// ============================================================================
// LAPIS 1: LANGIT BERBINTANG TAJAM PUNCAK BUKIT + SATU BINTANG TERANG DOMINAN
// ============================================================================
const Layer1StarrySky: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const morning = state.morningLight;

  // Palet biru malam pekat -> pagi pucat dingin (B2 sent 0-1) -> menghangat lembut (B3 akhir)
  const nightTop: readonly [number, number, number] = [3, 8, 22];
  const nightMid: readonly [number, number, number] = [8, 20, 46];
  const nightBot: readonly [number, number, number] = [14, 32, 64];

  const skyTopBase = mixRgba(nightTop, [44, 66, 98], morning * 0.85, 1);
  const skyMidBase = mixRgba(nightMid, [96, 128, 162], morning * 0.85, 1);
  const skyBotBase = mixRgba(nightBot, [146, 168, 188], morning * 0.85, 1);

  const skyTop = peace > 0.01 ? mixRgba(nightTop, [18, 26, 48], peace, 1) : skyTopBase;
  const skyMid = peace > 0.01 ? mixRgba(nightMid, [42, 46, 68], peace, 1) : skyMidBase;
  const skyBot = peace > 0.01 ? mixRgba(nightBot, [88, 70, 66], peace, 1) : skyBotBase;

  const starVis = clamp01(1 - morning * 0.72);
  const domPulse = 0.84 + 0.16 * Math.sin(t * 1.45);
  const domRayLen = (54 + state.starRadiance * 48) * domPulse;

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <defs>
        <linearGradient id="l1_obsSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="52%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <radialGradient id="l1_milkyBand" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba([146, 188, 240], [238, 210, 174], peace * 0.7, 0.22 * starVis)}
          />
          <stop
            offset="62%"
            stopColor={mixRgba([78, 118, 176], [164, 140, 122], peace * 0.7, 0.08 * starVis)}
          />
          <stop offset="100%" stopColor="rgba(10, 22, 44, 0)" />
        </radialGradient>
        <radialGradient id="l1_dominantStarHalo" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [246, 252, 255],
              [255, 242, 210],
              peace * 0.65,
              (0.76 + 0.24 * state.starRadiance) * (0.45 + 0.55 * starVis)
            )}
          />
          <stop
            offset="24%"
            stopColor={mixRgba(
              [172, 214, 255],
              [255, 218, 158],
              peace * 0.65,
              0.42 * state.starRadiance
            )}
          />
          <stop
            offset="58%"
            stopColor={mixRgba(
              [96, 148, 218],
              [224, 178, 122],
              peace * 0.65,
              0.14 * state.starRadiance
            )}
          />
          <stop offset="100%" stopColor="rgba(12, 26, 52, 0)" />
        </radialGradient>
      </defs>

      {/* Latar langit puncak bukit luas di balik bukaan celah kubah & jendela dinding */}
      <rect x="-420" y="-360" width="1920" height="2640" fill="url(#l1_obsSkyGrad)" />

      {/* Pita samar Bima Sakti melintas diagonal di balik celah kubah */}
      <ellipse
        cx="566"
        cy="306"
        rx="280"
        ry="96"
        transform="rotate(-24 566 306)"
        fill="url(#l1_milkyBand)"
      />

      {/* Bintang-bintang malam tajam deterministik */}
      <g>
        {SKY_STARS.map(([x, y, r, baseOp, phase, warmTint], i) => {
          const twinkle = 0.68 + 0.32 * Math.sin(t * 1.15 + phase);
          const op = baseOp * twinkle * starVis;
          const col = mixRgba([226, 240, 255], [255, 232, 192], clamp01(warmTint + peace * 0.5), op);
          return <circle key={i} cx={x} cy={y} r={r} fill={col} />;
        })}
      </g>

      {/* SATU BINTANG TERANG DOMINAN (sasaran tetap teleskop raksasa) */}
      <g transform={`translate(${TARGET_STAR.x}, ${TARGET_STAR.y})`}>
        {/* Halo cahaya bintang meluas */}
        <circle
          cx="0"
          cy="0"
          r={(96 + state.starRadiance * 88).toFixed(1)}
          fill="url(#l1_dominantStarHalo)"
        />
        {/* Sinar difraksi silang 4 arah + diagonal halus */}
        <line
          x1={(-domRayLen).toFixed(1)}
          y1="0"
          x2={domRayLen.toFixed(1)}
          y2="0"
          stroke={mixRgba([230, 246, 255], [255, 240, 206], peace * 0.6, 0.72 * state.starRadiance)}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="0"
          y1={(-domRayLen * 1.15).toFixed(1)}
          x2="0"
          y2={(domRayLen * 1.15).toFixed(1)}
          stroke={mixRgba([230, 246, 255], [255, 240, 206], peace * 0.6, 0.78 * state.starRadiance)}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1={(-domRayLen * 0.44).toFixed(1)}
          y1={(-domRayLen * 0.44).toFixed(1)}
          x2={(domRayLen * 0.44).toFixed(1)}
          y2={(domRayLen * 0.44).toFixed(1)}
          stroke={mixRgba([206, 232, 255], [255, 230, 188], peace * 0.6, 0.42 * state.starRadiance)}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1={(-domRayLen * 0.44).toFixed(1)}
          y1={(domRayLen * 0.44).toFixed(1)}
          x2={(domRayLen * 0.44).toFixed(1)}
          y2={(-domRayLen * 0.44).toFixed(1)}
          stroke={mixRgba([206, 232, 255], [255, 230, 188], peace * 0.6, 0.42 * state.starRadiance)}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Inti berlian bintang terang */}
        <circle
          cx="0"
          cy="0"
          r={(6.2 + state.starRadiance * 4.4).toFixed(2)}
          fill={mixRgba([244, 250, 255], [255, 248, 228], peace * 0.55, 0.98)}
        />
      </g>

      {/* Awan malam / kabut langit tipis melintas pelan di balik celah kubah */}
      {SKY_CLOUDS.map(([cx, cy, rx, ry, speed, phase, baseOp], i) => {
        const dx = Math.sin(t * 0.12 * speed + phase) * 26;
        const col = mixRgba(
          [22, 42, 74],
          morning > 0.1 ? [146, 170, 194] : [76, 68, 82],
          Math.max(peace * 0.68, morning * 0.72),
          baseOp
        );
        return (
          <ellipse key={i} cx={(cx + dx).toFixed(1)} cy={cy} rx={rx} ry={ry} fill={col} />
        );
      })}

      {/* Siluet puncak bukit & cemara samar di cakrawala bawah jendela dinding */}
      <path
        d="M84,782 Q132,744 194,768 L194,812 L84,812 Z M886,766 Q940,738 996,778 L996,812 L886,812 Z"
        fill={mixRgba([6, 14, 26], [38, 48, 66], morning * 0.7, 0.92)}
      />
    </svg>
  );
};

// ============================================================================
// LAPIS 2: RUANG KUBAH OBSERVATORIUM BATU TUA, KUBAH BESI BERKARAT BERPUTAR & CELAH ATAP (SLIT)
// ============================================================================
const Layer2ObservatoryDome: React.FC<{ state: SceneState }> = ({ state }) => {
  const peace = state.warmPeace;
  const morning = state.morningLight;

  const stoneDark = mixRgba([14, 20, 32], [38, 34, 38], peace, 1);
  const stoneMid = mixRgba([24, 33, 50], [58, 52, 52], peace, 1);
  const stoneLight = mixRgba([38, 49, 70], [82, 72, 68], peace, 1);
  const mortarCol = mixRgba([8, 12, 20], [20, 18, 22], peace, 0.74);
  const floorDark = mixRgba([14, 20, 30], [34, 29, 28], peace, 1);
  const ironRustDark = mixRgba([26, 22, 26], [46, 36, 34], peace, 1);
  const ironRustMid = mixRgba([54, 42, 40], [82, 60, 50], peace, 1);
  const ironRustRim = mixRgba([86, 58, 44], [126, 86, 62], peace, 0.72);

  // Pergeseran kelopak penutup celah kubah (slit shutters): 0 = menutup rapat, 1 = membuka lebar 142px tiap sisi
  const shutterOffset = state.domeSlitOpen * 142;

  // Pergeseran deterministik periodik untuk ilusi putaran kubah besi & rel gigi melingkar
  const ribShift = ((state.domeRotShift % 130) + 130) % 130;
  const trackShift = ((state.domeRotShift * 1.4) % 34 + 34) % 34;

  // Bukaan celah atap kubah (slit) yang dipotong tembus (evenodd) agar Lapis 1 terlihat
  const slitLeft = 398;
  const slitRight = 682;
  const slitTop = 84;
  const slitBot = 588;

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <defs>
        <linearGradient id="l2_obsWallGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={stoneDark} />
          <stop offset="22%" stopColor={stoneMid} />
          <stop offset="50%" stopColor={stoneLight} />
          <stop offset="78%" stopColor={stoneMid} />
          <stop offset="100%" stopColor={stoneDark} />
        </linearGradient>
        <linearGradient id="l2_domeShellGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#121722" />
          <stop offset="48%" stopColor={ironRustMid} />
          <stop offset="100%" stopColor={ironRustDark} />
        </linearGradient>
        <linearGradient id="l2_shutterGradL" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={ironRustDark} />
          <stop offset="78%" stopColor={ironRustMid} />
          <stop offset="100%" stopColor="#3c2a24" />
        </linearGradient>
        <linearGradient id="l2_shutterGradR" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor={ironRustDark} />
          <stop offset="78%" stopColor={ironRustMid} />
          <stop offset="100%" stopColor="#3c2a24" />
        </linearGradient>
        <radialGradient id="l2_slitRimGlow" cx="50%" cy="38%" r="56%">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [158, 206, 252],
              morning > 0.1 ? [196, 222, 244] : [255, 214, 152],
              Math.max(peace * 0.78, morning * 0.7),
              0.24 * state.domeSlitOpen
            )}
          />
          <stop offset="100%" stopColor="rgba(16, 28, 48, 0)" />
        </radialGradient>
        <clipPath id="l2_domeClip">
          <path d="M54,592 C54,234 252,70 540,70 C828,70 1026,234 1026,592 Z" />
        </clipPath>
        <clipPath id="l2_slitClip">
          <path
            d={`M${slitLeft},${slitBot} L${slitLeft},${slitTop + 56} Q540,${slitTop - 16} ${slitRight},${slitTop + 56} L${slitRight},${slitBot} Z`}
          />
        </clipPath>
      </defs>

      {/* =====================================================================
          DINDING BATU TUA SILINDER + BUKAAN CELAH KUBAH & 2 JENDELA DINDING (evenodd)
         ===================================================================== */}
      <path
        fillRule="evenodd"
        fill="url(#l2_obsWallGrad)"
        d={[
          "M-420,-360 L1500,-360 L1500,2280 L-420,2280 Z",
          // Cutout 1: Celah atap kubah besar (slit)
          `M${slitLeft},${slitBot} L${slitLeft},${slitTop + 56} Q540,${slitTop - 16} ${slitRight},${slitTop + 56} L${slitRight},${slitBot} Z`,
          // Cutout 2: Jendela celah batu kiri atas
          "M120,792 L120,704 Q152,654 184,704 L184,792 Z",
          // Cutout 3: Jendela celah batu kanan atas
          "M896,792 L896,704 Q928,654 960,704 L960,792 Z",
        ].join(" ")}
      />

      {/* Sambungan blok batu tua melingkar pada dinding observatorium */}
      <g stroke={mortarCol} strokeWidth="2.3" opacity="0.64">
        {[640, 726, 812, 898, 984, 1070, 1156, 1242, 1328].map((rowY, ri) => (
          <React.Fragment key={ri}>
            <line x1="-220" y1={rowY} x2="1300" y2={rowY} />
            {[-120, 20, 160, 300, 440, 580, 720, 860, 1000, 1140].map((colX, ci) => {
              const bx = colX + (ri % 2 === 0 ? 0 : 70);
              return <line key={ci} x1={bx} y1={rowY} x2={bx} y2={rowY + 86} />;
            })}
          </React.Fragment>
        ))}
      </g>

      {/* Bercak lembap & bayangan lengkung dinding silinder batu tua */}
      <g fill="rgba(6, 10, 20, 0.28)">
        <ellipse cx="176" cy="918" rx="84" ry="128" />
        <ellipse cx="914" cy="942" rx="88" ry="136" />
        <ellipse cx="524" cy="1116" rx="142" ry="96" />
      </g>

      {/* Bingkai besi & palang pada 2 jendela batu kiri & kanan */}
      {[120, 896].map((wx, idx) => (
        <g key={idx}>
          <path
            d={`M${wx},792 L${wx},704 Q${wx + 32},654 ${wx + 64},704 L${wx + 64},792 Z`}
            fill="none"
            stroke="#101622"
            strokeWidth="7"
          />
          <line x1={wx + 32} y1="676" x2={wx + 32} y2="792" stroke="#131b28" strokeWidth="3.5" />
          <line x1={wx} y1="736" x2={wx + 64} y2="736" stroke="#131b28" strokeWidth="3.2" />
        </g>
      ))}

      {/* =====================================================================
          KUBAH BESI BERKARAT MELENGKUNG BESAR DI ATAS (DENGAN RUSUK & KELOPAK SLIT BERGERAK)
         ===================================================================== */}
      <g>
        {/* Pendar lembut dari celah kubah ke bagian dalam cangkang kubah */}
        {state.domeSlitOpen > 0.03 && (
          <ellipse cx="540" cy="364" rx="450" ry="260" fill="url(#l2_slitRimGlow)" />
        )}

        {/* Cangkang dalam kubah besi berkarat (terpotong di celah atap slit agar Lapis 1 tembus) */}
        <path
          fillRule="evenodd"
          fill="url(#l2_domeShellGrad)"
          stroke="#0c0e14"
          strokeWidth="5"
          d={[
            "M54,592 C54,234 252,70 540,70 C828,70 1026,234 1026,592 Z",
            `M${slitLeft},${slitBot} L${slitLeft},${slitTop + 56} Q540,${slitTop - 16} ${slitRight},${slitTop + 56} L${slitRight},${slitBot} Z`,
          ].join(" ")}
        />

        {/* Rusuk besi lengkung & sambungan pelat kubah yang bergeser saat kubah berputar */}
        <g clipPath="url(#l2_domeClip)">
          {/* Cincin horisontal pelat kubah */}
          {[196, 318, 444, 542].map((cy, i) => (
            <path
              key={i}
              d={`M48,${cy} Q540,${cy - 44} 1032,${cy}`}
              fill="none"
              stroke="rgba(14, 14, 18, 0.72)"
              strokeWidth="4"
            />
          ))}
          {/* Rusuk vertikal melengkung (terpotong di luar area celah terbuka) */}
          {[-390, -260, -130, 0, 130, 260, 390, 520].map((offset, i) => {
            const xBottom = 540 + offset + ribShift - 65;
            if (xBottom > slitLeft + 18 && xBottom < slitRight - 18) return null;
            const ctrlX = 540 + (xBottom - 540) * 0.62;
            return (
              <g key={i}>
                <path
                  d={`M540,70 Q${ctrlX.toFixed(1)},290 ${xBottom.toFixed(1)},594`}
                  fill="none"
                  stroke="#121014"
                  strokeWidth="12"
                />
                <path
                  d={`M540,70 Q${ctrlX.toFixed(1)},290 ${xBottom.toFixed(1)},594`}
                  fill="none"
                  stroke={ironRustRim}
                  strokeWidth="3.5"
                  strokeDasharray="10 14"
                />
              </g>
            );
          })}
        </g>

        {/* KELOPAK PENUTUP CELAH ATAP KUBAH (SLIT SHUTTERS) YANG MEMBUKA & MENUTUP HALUS */}
        <g clipPath="url(#l2_slitClip)">
          {/* Kelopak kiri (bergeser ke kiri saat domeSlitOpen: 0 -> 1) */}
          <g transform={`translate(${(-shutterOffset).toFixed(2)}, 0)`}>
            <rect
              x={slitLeft - 14}
              y={slitTop - 24}
              width={156}
              height={slitBot - slitTop + 32}
              fill="url(#l2_shutterGradL)"
              stroke="#0c0e14"
              strokeWidth="4"
            />
            {/* Sabuk besi horizontal & paku keling kelopak kiri */}
            {[164, 266, 368, 470, 548].map((ry, i) => (
              <React.Fragment key={i}>
                <line x1={slitLeft} y1={ry} x2="538" y2={ry} stroke="#1a1414" strokeWidth="5" />
                <circle cx="526" cy={ry - 14} r="2.8" fill="#8b654c" opacity="0.65" />
                <circle cx="468" cy={ry - 14} r="2.8" fill="#7c5944" opacity="0.58" />
              </React.Fragment>
            ))}
            {/* Bibir baja tepi dalam kelopak kiri */}
            <rect x="530" y={slitTop - 20} width="10" height={slitBot - slitTop + 26} fill="#1d181c" />
          </g>

          {/* Kelopak kanan (bergeser ke kanan saat domeSlitOpen: 0 -> 1) */}
          <g transform={`translate(${shutterOffset.toFixed(2)}, 0)`}>
            <rect
              x="540"
              y={slitTop - 24}
              width={156}
              height={slitBot - slitTop + 32}
              fill="url(#l2_shutterGradR)"
              stroke="#0c0e14"
              strokeWidth="4"
            />
            {[164, 266, 368, 470, 548].map((ry, i) => (
              <React.Fragment key={i}>
                <line x1="542" y1={ry} x2={slitRight} y2={ry} stroke="#1a1414" strokeWidth="5" />
                <circle cx="554" cy={ry - 14} r="2.8" fill="#8b654c" opacity="0.65" />
                <circle cx="612" cy={ry - 14} r="2.8" fill="#7c5944" opacity="0.58" />
              </React.Fragment>
            ))}
            {/* Bibir baja tepi dalam kelopak kanan */}
            <rect x="540" y={slitTop - 20} width="10" height={slitBot - slitTop + 26} fill="#1d181c" />
          </g>
        </g>

        {/* Bingkai lengkung baja berat di tepi bukaan celah atap kubah */}
        <path
          d={`M${slitLeft},${slitBot} L${slitLeft},${slitTop + 56} Q540,${slitTop - 16} ${slitRight},${slitTop + 56} L${slitRight},${slitBot}`}
          fill="none"
          stroke="#151318"
          strokeWidth="13"
        />
        <path
          d={`M${slitLeft},${slitBot} L${slitLeft},${slitTop + 56} Q540,${slitTop - 16} ${slitRight},${slitTop + 56} L${slitRight},${slitBot}`}
          fill="none"
          stroke={ironRustRim}
          strokeWidth="2.5"
        />

        {/* =====================================================================
            REL BAJA BERGIGI PUTAR KUBAH (RING TRACK) & BALKON GALERI ATAS
           ===================================================================== */}
        <rect x="-80" y="582" width="1240" height="44" fill="#1b181c" stroke="#090a0e" strokeWidth="3.5" />
        <rect x="-80" y="590" width="1240" height="12" fill="#3a2c28" />
        {/* Gigi-gigi rel putar kubah yang bergeser saat kubah berputar */}
        <g fill="#5b4336" stroke="#110e10" strokeWidth="1.4">
          {Array.from({ length: 38 }, (_, gi) => {
            const gx = -90 + gi * 34 + trackShift;
            return <rect key={gi} x={gx.toFixed(1)} y="604" width="16" height="14" rx="1.5" />;
          })}
        </g>

        {/* Pagar besi galeri pengamatan melingkar di bawah rel kubah */}
        <rect x="-40" y="626" width="1160" height="12" fill="#232834" stroke="#0b0e14" strokeWidth="2.5" />
        <g stroke="#2a313e" strokeWidth="3.2" opacity="0.82">
          {Array.from({ length: 24 }, (_, ri) => {
            const rx = 44 + ri * 43;
            return <line key={ri} x1={rx} y1="638" x2={rx} y2="690" />;
          })}
          <line x1="-20" y1="690" x2="1100" y2="690" strokeWidth="5" />
        </g>

        {/* Pilar batu samping melengkung kiri & kanan ruang kubah */}
        <rect x="-120" y="584" width="194" height="1640" fill={stoneDark} />
        <rect x="1006" y="584" width="194" height="1640" fill={stoneDark} />
        <line x1="74" y1="584" x2="74" y2="2180" stroke="#0a0e16" strokeWidth="5" />
        <line x1="1006" y1="584" x2="1006" y2="2180" stroke="#0a0e16" strokeWidth="5" />
      </g>

      {/* =====================================================================
          LANTAI BATU OBSERVATORIUM BERDEBU DENGAN POLA LINGKARAN KOMPAS BATU
         ===================================================================== */}
      <polygon
        points="-240,1338 1320,1338 1480,2180 -400,2180"
        fill={floorDark}
        stroke="#090d14"
        strokeWidth="3.5"
      />
      {/* Garis sambungan ubin batu perspektif */}
      <g stroke="rgba(7, 11, 18, 0.64)" strokeWidth="2.4">
        {[-120, 80, 280, 480, 680, 880, 1080, 1240].map((fx, i) => (
          <line key={i} x1={fx} y1="1338" x2={540 + (fx - 540) * 1.65} y2="2060" />
        ))}
        {[1396, 1474, 1572, 1690, 1824].map((fy, i) => (
          <line key={i} x1="-260" y1={fy} x2="1340" y2={fy} />
        ))}
      </g>
      {/* Lapisan debu kelabu pucat menempel di permukaan lantai batu observatorium */}
      <ellipse cx="478" cy="1384" rx="442" ry="64" fill="rgba(176, 190, 206, 0.13)" />
      {/* Cincin batu melingkar di lantai sekeliling fondasi pilar teleskop */}
      <ellipse
        cx={SCOPE_PIVOT.cx}
        cy="1372"
        rx="168"
        ry="32"
        fill="none"
        stroke="rgba(116, 132, 152, 0.24)"
        strokeWidth="3.5"
      />
    </svg>
  );
};

// ============================================================================
// LAPIS 3 (TAJAM): TELESKOP RAKSASA + DUDUKAN RODA GIGI, PINTU BESI, KUNCI, MEJA + BUKU + PENA, JEJAK DEBU
// ============================================================================
const Layer3ObservatoryHero: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const morning = state.morningLight;
  const lensPulse = 0.88 + 0.12 * Math.sin(t * 2.1);

  // Putaran roda gigi dudukan teleskop saat tabung bergerak
  const gBig = state.mountGearDeg;
  const gMid = -gBig * 1.5 + 14;
  const gSmall = gBig * 1.8 - 8;

  // Pintu besi kiri: terbuka halus dari engsel kiri dalam perspektif
  const doorScaleX = 1 - state.doorOpen * 0.78;
  const doorSkewY = state.doorOpen * 7.5;

  // Posisi & sudut pena tua: diam -> bergeser sendiri (B2 sent 10) -> menulis 4 baris (B3 sent 5)
  const wp = state.penWriteProgress;
  let penX = PEN_REST_POS.x - state.penShift * 42;
  let penY = PEN_REST_POS.y - state.penShift * 8;
  let penRot = 24 - state.penShift * 44;

  if (wp > 0.005 && wp < 0.995) {
    const rowFloat = wp * 4;
    const rowIdx = Math.min(3, Math.floor(rowFloat));
    const rowProg = rowFloat - rowIdx;
    const strokeX = 772 + easeInOut(rowProg) * 34;
    const strokeY = 1205 + rowIdx * 4.5 + Math.sin(rowProg * Math.PI * 6) * 0.9;
    penX = strokeX + 26;
    penY = strokeY - 18;
    penRot = -46 + Math.sin(rowProg * Math.PI * 4) * 3.5;
  } else if (wp >= 0.995) {
    // Setelah selesai menulis & saat buku menutup, pena rebah tenang di samping buku
    const settle = clamp01(1 - state.bookOpen);
    penX = 824 + settle * 38;
    penY = 1212 + settle * 6;
    penRot = -20 + settle * 42;
  }

  // Helper gambar 1 roda gigi besi/kuningan dudukan teleskop
  const renderMountGear = (pathD: string, r: number, rotDeg: number, fillId: string) => (
    <g transform={`rotate(${rotDeg.toFixed(2)})`}>
      <path d={pathD} fill={`url(#${fillId})`} stroke="#141010" strokeWidth="2.2" />
      <circle cx="0" cy="0" r={r * 0.62} fill="#141820" stroke="#362b24" strokeWidth="2.4" />
      {[0, 60, 120].map((a) => (
        <rect
          key={a}
          x={-3.5}
          y={-r * 0.64}
          width={7}
          height={r * 1.28}
          rx="2"
          fill="#5c4632"
          stroke="#19130f"
          strokeWidth="1.2"
          transform={`rotate(${a})`}
        />
      ))}
      <circle cx="0" cy="0" r={r * 0.25} fill="#765c3c" stroke="#18120e" strokeWidth="2" />
      <circle cx="0" cy="0" r={r * 0.1} fill="#151922" />
    </g>
  );

  // Helper gambar 1 jejak debu di lantai batu (hanya tapak/bekas debu samar, tanpa orang/bayangan)
  const renderDustFootprint = (
    x: number,
    y: number,
    rotDeg: number,
    sc: number,
    opacity: number,
    keyId: string
  ) => {
    if (opacity <= 0.01) return null;
    return (
      <g
        key={keyId}
        transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rotDeg}) scale(${sc.toFixed(2)})`}
        opacity={clamp01(opacity).toFixed(3)}
      >
        <ellipse cx="0" cy="-6" rx="16" ry="23" fill="rgba(196, 210, 224, 0.18)" />
        <ellipse
          cx="0"
          cy="-12"
          rx="10.5"
          ry="15"
          fill="rgba(218, 226, 234, 0.74)"
          stroke="rgba(142, 156, 172, 0.46)"
          strokeWidth="1.3"
        />
        <ellipse
          cx="0"
          cy="12"
          rx="8"
          ry="9.5"
          fill="rgba(206, 216, 226, 0.7)"
          stroke="rgba(136, 150, 166, 0.42)"
          strokeWidth="1.2"
        />
        <circle cx="-11" cy="-3" r="1.8" fill="rgba(226, 234, 244, 0.52)" />
        <circle cx="10" cy="5" r="1.6" fill="rgba(226, 234, 244, 0.46)" />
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
        <linearGradient id="l3_brassTube" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mixRgba([146, 122, 74], [202, 164, 98], peace * 0.5 + 0.15, 1)} />
          <stop offset="28%" stopColor={mixRgba([176, 146, 86], [232, 188, 110], peace * 0.45 + 0.15, 1)} />
          <stop offset="68%" stopColor="#6c5432" />
          <stop offset="100%" stopColor="#2e2318" />
        </linearGradient>
        <linearGradient id="l3_ironTube" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4c5664" />
          <stop offset="46%" stopColor="#2c333e" />
          <stop offset="100%" stopColor="#141820" />
        </linearGradient>
        <linearGradient id="l3_castIron" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3c434e" />
          <stop offset="52%" stopColor="#222730" />
          <stop offset="100%" stopColor="#11151c" />
        </linearGradient>
        <linearGradient id="l3_gearBrass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b0884a" />
          <stop offset="50%" stopColor="#6e502c" />
          <stop offset="100%" stopColor="#322518" />
        </linearGradient>
        <linearGradient id="l3_gearIron" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6a4834" />
          <stop offset="55%" stopColor="#3d302c" />
          <stop offset="100%" stopColor="#1e2026" />
        </linearGradient>
        <linearGradient id="l3_ironDoor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3d4652" />
          <stop offset="54%" stopColor="#252c36" />
          <stop offset="100%" stopColor="#131820" />
        </linearGradient>
        <linearGradient id="l3_ironKey" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4ccd6" />
          <stop offset="42%" stopColor="#7c8592" />
          <stop offset="76%" stopColor="#4f433c" />
          <stop offset="100%" stopColor="#242226" />
        </linearGradient>
        <linearGradient id="l3_woodDesk" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={mixRgba([66, 46, 32], [96, 66, 42], clamp01(peace * 0.7 + morning * 0.35), 1)}
          />
          <stop offset="100%" stopColor="#23160f" />
        </linearGradient>
        <radialGradient id="l3_lensStarGlow" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [236, 248, 255],
              [255, 236, 192],
              peace * 0.65,
              0.86 * state.lensGlow
            )}
          />
          <stop
            offset="56%"
            stopColor={mixRgba(
              [144, 198, 250],
              [255, 208, 138],
              peace * 0.65,
              0.32 * state.lensGlow
            )}
          />
          <stop offset="100%" stopColor="rgba(120, 174, 236, 0)" />
        </radialGradient>
        <radialGradient id="l3_bookSoftGlow" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [216, 236, 255],
              [255, 214, 136],
              clamp01(peace * 0.85 + 0.38),
              0.52 * state.bookGlow
            )}
          />
          <stop
            offset="65%"
            stopColor={mixRgba(
              [136, 180, 226],
              [232, 168, 84],
              clamp01(peace * 0.85 + 0.35),
              0.18 * state.bookGlow
            )}
          />
          <stop offset="100%" stopColor="rgba(110, 146, 190, 0)" />
        </radialGradient>
      </defs>

      {/* =====================================================================
          1. PINTU BESI RUANG KUBAH DI KIRI (terbuka sendiri B1 sent 6, mengunci tenang B3 sent 9)
         ===================================================================== */}
      <g>
        {/* Kusen batu & baja lengkung pintu ruang kubah */}
        <path
          d={`M${DOOR_POS.x - 14},${DOOR_POS.y + DOOR_POS.h} L${DOOR_POS.x - 14},${DOOR_POS.y + 42} A${DOOR_POS.w / 2 + 14},54 0 0,1 ${DOOR_POS.x + DOOR_POS.w + 14},${DOOR_POS.y + 42} L${DOOR_POS.x + DOOR_POS.w + 14},${DOOR_POS.y + DOOR_POS.h} Z`}
          fill="#1b222e"
          stroke="#090d14"
          strokeWidth="3.5"
        />
        {/* Rongga tangga gelap di balik pintu */}
        <path
          d={`M${DOOR_POS.x},${DOOR_POS.y + DOOR_POS.h} L${DOOR_POS.x},${DOOR_POS.y + 44} A${DOOR_POS.w / 2},44 0 0,1 ${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y + 44} L${DOOR_POS.x + DOOR_POS.w},${DOOR_POS.y + DOOR_POS.h} Z`}
          fill="#080c14"
        />
        {/* Anak tangga batu samar terlihat saat pintu terbuka */}
        {state.doorOpen > 0.06 && (
          <g opacity={clamp01(state.doorOpen).toFixed(3)}>
            <rect x={DOOR_POS.x + 12} y={DOOR_POS.y + 228} width={DOOR_POS.w - 24} height="16" fill="#283242" />
            <rect x={DOOR_POS.x + 18} y={DOOR_POS.y + 196} width={DOOR_POS.w - 36} height="14" fill="#202836" />
            <rect x={DOOR_POS.x + 24} y={DOOR_POS.y + 166} width={DOOR_POS.w - 48} height="12" fill="#181f2b" />
          </g>
        )}

        {/* Daun pintu besi berat berengsel di kiri */}
        <g
          transform={`translate(${DOOR_POS.x}, ${DOOR_POS.y}) skewY(${doorSkewY.toFixed(2)}) scale(${doorScaleX.toFixed(3)}, 1)`}
        >
          <path
            d={`M0,${DOOR_POS.h} L0,44 A${DOOR_POS.w / 2},44 0 0,1 ${DOOR_POS.w},44 L${DOOR_POS.w},${DOOR_POS.h} Z`}
            fill="url(#l3_ironDoor)"
            stroke="#0b0e14"
            strokeWidth="3.5"
          />
          {/* Pelat sabuk besi tempa, paku keling & bercak karat */}
          <rect x="6" y="78" width={DOOR_POS.w - 12} height="12" fill="#1b2028" />
          <rect x="6" y="190" width={DOOR_POS.w - 12} height="12" fill="#1b2028" />
          {[22, 52, 92, 124].map((rx, i) => (
            <React.Fragment key={i}>
              <circle cx={rx} cy="84" r="2.5" fill="#636d7a" />
              <circle cx={rx} cy="196" r="2.5" fill="#636d7a" />
            </React.Fragment>
          ))}
          {/* Pelat lubang kunci besi & gagang cincin */}
          <rect x={DOOR_POS.w - 34} y="128" width="18" height="34" rx="4" fill="#161b22" stroke="#5a5048" strokeWidth="1.6" />
          <circle cx={DOOR_POS.w - 25} cy="142" r="4" fill="#070a0f" />
          <polygon points={`${DOOR_POS.w - 27},144 ${DOOR_POS.w - 23},144 ${DOOR_POS.w - 21},156 ${DOOR_POS.w - 29},156`} fill="#070a0f" />
          <circle cx={DOOR_POS.w - 25} cy="176" r="10" fill="none" stroke="#7c6e5c" strokeWidth="3.8" />
        </g>
      </g>

      {/* =====================================================================
          2. TELESKOP RAKSASA KUNINGAN KUSAM + BESI TUA DI ATAS DUDUKAN BERAT & RODA GIGI
         ===================================================================== */}
      <g>
        {/* Fondasi pilar batu & alas besi cor berat di lantai tengah */}
        <polygon
          points="336,1362 362,1152 502,1152 528,1362"
          fill={mixRgba([28, 35, 48], [50, 46, 46], peace, 1)}
          stroke="#0d1118"
          strokeWidth="3.5"
        />
        <rect x="322" y="1352" width="220" height="24" rx="3" fill="#1e242e" stroke="#0a0e14" strokeWidth="3" />
        {/* Sambungan batu pada pilar dudukan */}
        <line x1="354" y1="1218" x2="510" y2="1218" stroke="#121722" strokeWidth="2.5" />
        <line x1="346" y1="1288" x2="518" y2="1288" stroke="#121722" strokeWidth="2.5" />

        {/* Dudukan besi cor berat (equatorial pedestal & yoke) */}
        <polygon
          points="366,1152 388,1012 476,1012 498,1152"
          fill="url(#l3_castIron)"
          stroke="#0c0f16"
          strokeWidth="3.2"
        />
        <rect x="358" y="1142" width="148" height="18" rx="3" fill="#2c3340" stroke="#0d1016" strokeWidth="2.5" />

        {/* Roda-roda gigi mekanik penggerak teleskop pada dudukan berat */}
        <g transform="translate(468, 1054)">
          {renderMountGear(GEAR_PATH_MOUNT_BIG, 64, gBig, "l3_gearBrass")}
        </g>
        <g transform="translate(384, 1022)">
          {renderMountGear(GEAR_PATH_MOUNT_MID, 42, gMid, "l3_gearIron")}
        </g>
        <g transform="translate(432, 1114)">
          {renderMountGear(GEAR_PATH_MOUNT_SMALL, 28, gSmall, "l3_gearBrass")}
        </g>

        {/* Busur derajat kuningan kusam (declination sector arc) */}
        <path
          d={`M${SCOPE_PIVOT.cx - 82},${SCOPE_PIVOT.cy + 16} A84,84 0 0,0 ${SCOPE_PIVOT.cx + 76},${SCOPE_PIVOT.cy + 36}`}
          fill="none"
          stroke="#8a6d3e"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d={`M${SCOPE_PIVOT.cx - 82},${SCOPE_PIVOT.cy + 16} A84,84 0 0,0 ${SCOPE_PIVOT.cx + 76},${SCOPE_PIVOT.cy + 36}`}
          fill="none"
          stroke="#251d14"
          strokeWidth="2.2"
          strokeDasharray="4 6"
        />

        {/* Lengan garpu penopang poros tengah teleskop */}
        <path
          d={`M394,1022 L412,962 L452,962 L470,1022 Z`}
          fill="url(#l3_castIron)"
          stroke="#0b0e14"
          strokeWidth="3"
        />

        {/* TABUNG TELESKOP RAKSASA (BERPUTAR HALUS PADA SCOPE_PIVOT) */}
        <g
          transform={`translate(${SCOPE_PIVOT.cx}, ${SCOPE_PIVOT.cy}) rotate(${state.scopeAngleDeg.toFixed(2)})`}
        >
          {/* Batang penyeimbang (counterweight shaft) & beban besi bulat di sisi bawah poros */}
          <line x1="0" y1="34" x2="0" y2="128" stroke="#363e4a" strokeWidth="10" strokeLinecap="round" />
          <ellipse cx="0" cy="96" rx="26" ry="12" fill="#252c36" stroke="#0c0f14" strokeWidth="2.5" />
          <ellipse cx="0" cy="116" rx="22" ry="11" fill="#1e242e" stroke="#0c0f14" strokeWidth="2.5" />

          {/* Pelana penjepit tabung kuningan & besi di poros tengah */}
          <rect x="-56" y="-44" width="112" height="88" rx="8" fill="url(#l3_castIron)" stroke="#0b0e14" strokeWidth="3.2" />
          <rect x="-42" y="-48" width="14" height="96" rx="3" fill="#7a5e34" stroke="#18120c" strokeWidth="2" />
          <rect x="28" y="-48" width="14" height="96" rx="3" fill="#7a5e34" stroke="#18120c" strokeWidth="2" />

          {/* Bagian belakang tabung (menuju lensa mata / eyepiece di sisi negatif X) */}
          <polygon
            points="-52,-38 -172,-30 -172,30 -52,38"
            fill="url(#l3_ironTube)"
            stroke="#0b0f16"
            strokeWidth="3"
          />
          {/* Tabung fokus kuningan kusam & kenop putar */}
          <rect x="-214" y="-18" width="44" height="36" rx="3" fill="url(#l3_brassTube)" stroke="#18120c" strokeWidth="2.4" />
          <rect x="-242" y="-11" width="30" height="22" rx="2" fill="#8b6b3a" stroke="#18120c" strokeWidth="2.2" />
          {/* Cincin lensa mata (eyepiece) + pendar lembut di B3 sent 4 */}
          <rect x="-252" y="-14" width="12" height="28" rx="3" fill="#2a313c" stroke="#0c0f14" strokeWidth="2" />
          <circle cx="-192" cy="24" r="9.5" fill="#9a7742" stroke="#1e150c" strokeWidth="2" />
          <circle cx="-192" cy="24" r="3.5" fill="#3a2a16" />
          {state.lensGlow > 0.04 && (
            <circle cx="-250" cy="0" r={((26 + state.lensGlow * 28) * lensPulse).toFixed(1)} fill="url(#l3_lensStarGlow)" />
          )}

          {/* Bagian depan tabung utama raksasa (kuningan kusam + sabuk besi tua menuju sisi positif X) */}
          <polygon
            points="52,-40 318,-48 318,48 52,40"
            fill="url(#l3_brassTube)"
            stroke="#16110b"
            strokeWidth="3.2"
          />
          {/* Cincin penguat besi tua & paku keling sepanjang tabung utama */}
          {[116, 206, 286].map((bx, i) => (
            <g key={i}>
              <rect x={bx} y="-46" width="16" height="92" rx="2" fill="url(#l3_ironTube)" stroke="#0b0e14" strokeWidth="2.2" />
              <circle cx={bx + 8} cy="-30" r="2.2" fill="#8a7a64" />
              <circle cx={bx + 8} cy="0" r="2.2" fill="#8a7a64" />
              <circle cx={bx + 8} cy="30" r="2.2" fill="#8a7a64" />
            </g>
          ))}
          {/* Kilap halus memanjang pada kuningan kusam + lapisan debu tipis */}
          <line x1="60" y1="-22" x2="310" y2="-28" stroke="rgba(255, 232, 182, 0.3)" strokeWidth="6" strokeLinecap="round" />
          <line x1="64" y1="-34" x2="306" y2="-40" stroke="rgba(186, 196, 210, 0.2)" strokeWidth="4" strokeDasharray="24 14 10 18" />

          {/* Kerudung lensa depan (dew shield) & lensa objektif kaca memantulkan cahaya bintang */}
          <polygon
            points="318,-52 384,-58 384,58 318,52"
            fill="url(#l3_ironTube)"
            stroke="#0b0e14"
            strokeWidth="3.2"
          />
          <rect x="378" y="-58" width="12" height="116" rx="3" fill="#866838" stroke="#18120c" strokeWidth="2.2" />
          <ellipse
            cx="388"
            cy="0"
            rx="12"
            ry="50"
            fill={mixRgba([88, 134, 186], [238, 248, 255], clamp01(0.28 + state.lensGlow * 0.72), 0.86)}
            stroke="#2a384a"
            strokeWidth="2.5"
          />
          {/* Pendar bintang pada lensa objektif utama (menguat di B1 sent 7, B2 sent 7, puncak di B3 sent 4) */}
          {state.lensGlow > 0.04 && (
            <ellipse
              cx="390"
              cy="0"
              rx={((38 + state.lensGlow * 48) * lensPulse).toFixed(1)}
              ry={((66 + state.lensGlow * 54) * lensPulse).toFixed(1)}
              fill="url(#l3_lensStarGlow)"
            />
          )}

          {/* Teleskop pencari (finder scope) kecil sejajar di sisi atas tabung utama */}
          <rect x="68" y="-76" width="10" height="32" fill="#3a3228" stroke="#120e0a" strokeWidth="1.8" />
          <rect x="218" y="-80" width="10" height="34" fill="#3a3228" stroke="#120e0a" strokeWidth="1.8" />
          <rect x="26" y="-86" width="242" height="18" rx="4" fill="url(#l3_brassTube)" stroke="#18120c" strokeWidth="2" />
          <rect x="264" y="-89" width="14" height="24" rx="2" fill="#2c3340" stroke="#0d1016" strokeWidth="1.8" />

          {/* Poros baut tengah kuningan besar */}
          <circle cx="0" cy="0" r="19" fill="#6f552f" stroke="#140f0a" strokeWidth="2.8" />
          <circle cx="0" cy="0" r="8" fill="#c8a260" stroke="#241a0e" strokeWidth="1.8" />
        </g>
      </g>

      {/* =====================================================================
          3. MEJA KAYU BAWAH-KANAN + BUKU CATATAN BINTANG KULIT TUA + PENA TUA
         ===================================================================== */}
      <g>
        {/* Kaki meja kayu tua */}
        <rect x={DESK_POS.x + 18} y={DESK_POS.y + 18} width="20" height={DESK_POS.h} fill="#22160f" stroke="#0c0805" strokeWidth="2.5" />
        <rect x={DESK_POS.x + DESK_POS.w - 38} y={DESK_POS.y + 18} width="20" height={DESK_POS.h} fill="#22160f" stroke="#0c0805" strokeWidth="2.5" />
        {/* Badan laci meja kayu */}
        <rect
          x={DESK_POS.x + 32}
          y={DESK_POS.y + 20}
          width={DESK_POS.w - 64}
          height="74"
          fill="#2c1d14"
          stroke="#0f0906"
          strokeWidth="2.5"
        />
        <rect x={DESK_POS.x + 48} y={DESK_POS.y + 34} width="114" height="44" fill="#372418" stroke="#18100a" strokeWidth="1.8" />
        <circle cx={DESK_POS.x + 105} cy={DESK_POS.y + 56} r="4.8" fill="#9a7740" />
        <rect x={DESK_POS.x + 174} y={DESK_POS.y + 34} width="110" height="44" fill="#372418" stroke="#18100a" strokeWidth="1.8" />
        <circle cx={DESK_POS.x + 229} cy={DESK_POS.y + 56} r="4.8" fill="#9a7740" />

        {/* Daun meja kayu tua perspektif */}
        <polygon
          points={`${DESK_POS.x - 14},${DESK_POS.y + 22} ${DESK_POS.x + 14},${DESK_POS.y - 16} ${DESK_POS.x + DESK_POS.w - 14},${DESK_POS.y - 16} ${DESK_POS.x + DESK_POS.w + 14},${DESK_POS.y + 22}`}
          fill="url(#l3_woodDesk)"
          stroke="#110a06"
          strokeWidth="3"
        />
        {/* Lapisan debu tipis di sudut meja */}
        <ellipse cx={DESK_POS.x + 68} cy={DESK_POS.y + 4} rx="46" ry="9" fill="rgba(182, 194, 208, 0.14)" />

        {/* Botol tinta kaca tua & kompas kuningan kecil di sudut kanan atas meja */}
        <g transform={`translate(${DESK_POS.x + 286}, ${DESK_POS.y - 4})`}>
          <rect x="-10" y="-12" width="20" height="20" rx="4" fill="#182030" stroke="#5c6c82" strokeWidth="1.6" />
          <rect x="-6" y="-18" width="12" height="7" rx="2" fill="#463524" stroke="#15100a" strokeWidth="1.4" />
          <ellipse cx="-2" cy="-5" rx="3" ry="5" fill="rgba(210, 228, 248, 0.25)" />
        </g>

        {/* BUKU CATATAN BINTANG KULIT TUA (tertutup <-> terbuka mulus, halaman penuh lama <-> halaman akhir kosong) */}
        <g transform={`translate(${BOOK_POS.x}, ${BOOK_POS.y})`}>
          {state.bookGlow > 0.03 && (
            <ellipse cx="0" cy="-6" rx="116" ry="66" fill="url(#l3_bookSoftGlow)" />
          )}

          {/* Bentuk tertutup (transisi mulus saat bookOpen < 0.45) */}
          {state.bookOpen < 0.5 && (
            <g opacity={clamp01(1 - state.bookOpen * 2.2).toFixed(3)}>
              <polygon
                points="-44,12 -32,-14 44,-14 32,12"
                fill="#44281a"
                stroke="#160c07"
                strokeWidth="2.4"
              />
              <line x1="-38" y1="8" x2="30" y2="8" stroke="#c8b38c" strokeWidth="3.5" />
              {/* Emblem bintang geometris timbul di sampul kulit (tanpa teks) */}
              <polygon points="0,-7 2,-2 7,-1 2,1 0,6 -2,1 -7,-1 -2,-2" fill="#b48a46" opacity="0.72" />
            </g>
          )}

          {/* Bentuk terbuka (mengembang mulus saat bookOpen > 0.15) */}
          {state.bookOpen > 0.12 && (
            <g
              opacity={clamp01((state.bookOpen - 0.12) / 0.45).toFixed(3)}
              transform={`scale(${(0.56 + 0.44 * clamp01(state.bookOpen)).toFixed(3)}, 1)`}
            >
              {/* Sampul kulit tua terbuka */}
              <polygon
                points="-68,15 -54,-18 0,-13 54,-18 68,15 0,19"
                fill="#3d2316"
                stroke="#140b06"
                strokeWidth="2.4"
              />
              {/* Halaman kiri perkamen tua */}
              <polygon
                points="-61,11 -49,-15 -2,-11 -2,14"
                fill={mixRgba([198, 180, 146], [248, 228, 188], clamp01(state.bookGlow * 0.7 + morning * 0.4), 0.96)}
                stroke="#765f42"
                strokeWidth="1.4"
              />
              {/* Halaman kanan perkamen tua */}
              <polygon
                points="61,11 49,-15 2,-11 2,14"
                fill={mixRgba([194, 176, 142], [252, 234, 196], clamp01(state.bookGlow * 0.78 + state.bookBlankMode * 0.25), 0.98)}
                stroke="#765f42"
                strokeWidth="1.4"
              />

              {/* Halaman kiri: garis catatan astronom masa lalu & peta rasi bintang mini (tanpa teks) */}
              {[-8, -3, 2, 7].map((ly, i) => (
                <line
                  key={i}
                  x1="-44"
                  y1={ly}
                  x2={i === 3 ? -16 : -10}
                  y2={ly + 0.8}
                  stroke="#5b432b"
                  strokeWidth="1.5"
                  opacity="0.72"
                />
              ))}
              {/* Titik rasi bintang kecil di halaman kiri */}
              <polyline
                points="-40,-10 -31,-12 -22,-8 -14,-11"
                fill="none"
                stroke="#6b5034"
                strokeWidth="0.9"
                opacity="0.65"
              />
              {[
                [-40, -10],
                [-31, -12],
                [-22, -8],
                [-14, -11],
              ].map(([sx, sy], i) => (
                <circle key={i} cx={sx} cy={sy} r="1.4" fill="#46321e" opacity="0.78" />
              ))}

              {/* Halaman kanan mode 0: garis catatan lama penuh namun berhenti mendadak di tengah halaman (B1 sent 10, B2 sent 0-4) */}
              {state.bookBlankMode < 0.95 && (
                <g opacity={(1 - state.bookBlankMode).toFixed(3)}>
                  <line x1="10" y1="-8" x2="42" y2="-7.2" stroke="#5b432b" strokeWidth="1.5" opacity="0.7" />
                  <line x1="10" y1="-3.5" x2="40" y2="-2.8" stroke="#5b432b" strokeWidth="1.5" opacity="0.68" />
                  {/* Garis ketiga berhenti terpotong di tengah halaman */}
                  <line x1="10" y1="1.2" x2="25" y2="1.6" stroke="#5b432b" strokeWidth="1.6" opacity="0.72" />
                  {/* Sketsa lingkaran bintang kecil */}
                  <circle cx="38" cy="5.5" r="4.5" fill="none" stroke="#64492d" strokeWidth="1.1" opacity="0.55" />
                  <circle cx="38" cy="5.5" r="1.2" fill="#4e3720" opacity="0.7" />
                </g>
              )}

              {/* Halaman kanan mode 1: halaman terakhir kosong bersih (B2 sent 9-10, B3 sent 0-4) lalu terisi tinta saat pena menulis (B3 sent 5) */}
              {state.bookBlankMode > 0.05 && (
                <g opacity={clamp01(state.bookBlankMode).toFixed(3)}>
                  {/* Garis panduan halaman kosong amat samar */}
                  {[-8.5, -4, 0.5, 5].map((ly, i) => (
                    <line
                      key={i}
                      x1="9"
                      y1={ly}
                      x2="45"
                      y2={ly + 0.6}
                      stroke="rgba(128, 108, 82, 0.24)"
                      strokeWidth="0.9"
                    />
                  ))}
                  {/* Garis tinta pengamatan terakhir yang tertulis seiring penWriteProgress (B3 sent 5) */}
                  {[0, 1, 2, 3].map((row) => {
                    const seg = clamp01(state.penWriteProgress * 4 - row);
                    if (seg <= 0.01) return null;
                    const ly = -8.5 + row * 4.5;
                    const xEnd = 10 + seg * (row === 3 ? 22 : 33);
                    return (
                      <line
                        key={row}
                        x1="10"
                        y1={ly}
                        x2={xEnd.toFixed(1)}
                        y2={(ly + 0.5).toFixed(1)}
                        stroke="#2e2116"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        opacity="0.88"
                      />
                    );
                  })}
                  {/* Tanda bintang kecil selesai dicatat pada akhir baris terakhir */}
                  {state.penWriteProgress > 0.88 && (
                    <polygon
                      points="39,2.5 40.3,5.2 43,6 40.3,6.8 39,9.5 37.7,6.8 35,6 37.7,5.2"
                      fill="#3b2814"
                      opacity={clamp01((state.penWriteProgress - 0.88) / 0.12).toFixed(3)}
                    />
                  )}
                </g>
              )}
            </g>
          )}
        </g>

        {/* PENA TUA KUNINGAN-EBONI DI SEBELAH BUKU (bergeser sendiri B2 sent 10, menulis B3 sent 5) */}
        <g
          transform={`translate(${penX.toFixed(1)}, ${penY.toFixed(1)}) rotate(${penRot.toFixed(1)})`}
        >
          {/* Pendar halus saat pena bergeser sendiri atau menulis */}
          {(state.penShift > 0.05 || state.penWriteProgress > 0.02) && (
            <ellipse
              cx="0"
              cy="0"
              rx="40"
              ry="14"
              fill={mixRgba(
                [198, 228, 255],
                [255, 214, 134],
                clamp01(peace * 0.85 + 0.35),
                0.28 * Math.max(state.penShift, state.penWriteProgress)
              )}
            />
          )}
          {/* Bayangan tipis pena di atas meja */}
          <ellipse cx="2" cy="5" rx="28" ry="3.2" fill="rgba(0, 0, 0, 0.38)" />
          {/* Batang pena kayu eboni gelap */}
          <polygon points="-24,-3 26,-4.2 30,0 26,4.2 -24,3" fill="#2b1e16" stroke="#0d0907" strokeWidth="1.4" />
          {/* Cincin kuningan tengah */}
          <rect x="-8" y="-3.8" width="6" height="7.6" fill="#d4a652" stroke="#36240c" strokeWidth="1" />
          {/* Mata pena logam runcing (nib) di sisi kiri */}
          <polygon points="-24,-2.6 -37,0 -24,2.6" fill="#d8b878" stroke="#3a2a12" strokeWidth="1.1" />
          <line x1="-25" y1="0" x2="-35" y2="0" stroke="#1e150c" strokeWidth="0.9" />
          {/* Kilap halus sepanjang badan pena */}
          <line x1="-18" y1="-1.5" x2="22" y2="-2" stroke="rgba(255, 232, 186, 0.44)" strokeWidth="1.2" />
        </g>
      </g>

      {/* =====================================================================
          4. JEJAK DEBU DI LANTAI BATU (menuju meja B1 sent 9, berhenti di bawah lensa B2 sent 8, hilang B3 sent 8)
         ===================================================================== */}
      {state.deskFootprintsOp > 0.01 &&
        DESK_FOOTPRINTS.map(([fx, fy, frot, fsc], idx) => {
          const appear = clamp01(state.deskFootprints - idx);
          return renderDustFootprint(fx, fy, frot, fsc, appear * state.deskFootprintsOp, `desk-fp-${idx}`);
        })}

      {state.lensFootprintsOp > 0.01 &&
        LENS_FOOTPRINTS.map(([fx, fy, frot, fsc], idx) => {
          const appear = clamp01(state.lensFootprints - idx);
          return renderDustFootprint(fx, fy, frot, fsc, appear * state.lensFootprintsOp, `lens-fp-${idx}`);
        })}

      {/* =====================================================================
          5. KUNCI BESI BESAR KUBAH (diserahkan dekat pintu B1 sent 1, tetap terlihat B1 sent 6, mengunci B3 sent 9)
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
              rx="66"
              ry="38"
              fill={mixRgba(
                [255, 218, 134],
                [255, 224, 154],
                peace,
                0.38 * state.keyGlow
              )}
            />
          )}
          {/* Bayangan tipis di bawah kunci */}
          <ellipse cx="4" cy="12" rx="44" ry="7.5" fill="rgba(0, 0, 0, 0.42)" />
          {/* Cincin gantungan besi tua + tag logam kecil berkarat (tanpa teks) */}
          <circle cx="-46" cy="-4" r="8" fill="none" stroke="#6b645c" strokeWidth="2.4" />
          <ellipse cx="-58" cy="12" rx="10" ry="6" transform="rotate(-18 -58 12)" fill="#5c4434" stroke="#1c1410" strokeWidth="1.6" />
          {/* Kepala cincin kunci besi berat berukir */}
          <circle cx="-26" cy="0" r="16.5" fill="none" stroke="url(#l3_ironKey)" strokeWidth="7" />
          <circle cx="-26" cy="0" r="7.5" fill="none" stroke="#d4dce6" strokeWidth="1.5" opacity="0.56" />
          {/* Batang kunci besi berat */}
          <rect
            x="-10"
            y="-4.6"
            width="60"
            height="9.2"
            rx="4"
            fill="url(#l3_ironKey)"
            stroke="#16181e"
            strokeWidth="1.8"
          />
          <rect x="0" y="-7.5" width="5.5" height="15" rx="2" fill="#828a96" stroke="#16181e" strokeWidth="1.4" />
          {/* Gigi kunci besi tua klasik */}
          <rect x="26" y="4.5" width="7.5" height="16" rx="1.5" fill="#707884" stroke="#16181e" strokeWidth="1.5" />
          <rect x="38" y="4.5" width="8.5" height="20" rx="1.5" fill="#88909c" stroke="#16181e" strokeWidth="1.5" />
          <line x1="-6" y1="-2" x2="44" y2="-2" stroke="#eef4fc" strokeWidth="1.4" opacity="0.6" />
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// LAPIS 4: BERKAS CAHAYA BINTANG / PAGI, SOROT SENTER KUNING HANGAT, ANGIN, KABUT & DEBU
// ============================================================================
const Layer4Atmosphere: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const flash = state.flashlightPower;
  const peace = state.warmPeace;
  const morning = state.morningLight;
  const slitLight = clamp01(state.domeSlitOpen * (0.38 + 0.62 * state.starRadiance));

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
    >
      <defs>
        {/* Berkas cahaya bintang perak (atau cahaya pagi pucat tipis di B2 sent 0-1) turun dari celah kubah */}
        <linearGradient id="l4_starShaft" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [194, 224, 255],
              morning > 0.1 ? [216, 232, 246] : [255, 226, 174],
              Math.max(peace * 0.78, morning * 0.75),
              (0.24 * slitLight + 0.18 * morning)
            )}
          />
          <stop
            offset="58%"
            stopColor={mixRgba(
              [132, 178, 234],
              morning > 0.1 ? [184, 208, 230] : [242, 198, 138],
              Math.max(peace * 0.78, morning * 0.75),
              (0.11 * slitLight + 0.1 * morning)
            )}
          />
          <stop offset="100%" stopColor="rgba(72, 110, 158, 0)" />
        </linearGradient>

        {/* Sorot senter kuning hangat menyapu ruangan */}
        <linearGradient id="l4_warmFlashCone" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={`rgba(255, 218, 126, ${(0.34 * flash).toFixed(3)})`} />
          <stop offset="65%" stopColor={`rgba(248, 196, 94, ${(0.16 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(232, 168, 68, 0)" />
        </linearGradient>
        <radialGradient id="l4_warmFlashSpot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={`rgba(255, 238, 178, ${(0.44 * flash).toFixed(3)})`} />
          <stop offset="54%" stopColor={`rgba(250, 202, 106, ${(0.18 * flash).toFixed(3)})`} />
          <stop offset="100%" stopColor="rgba(232, 168, 68, 0)" />
        </radialGradient>

        {/* Kabut tipis malam */}
        <radialGradient id="l4_mistGrad" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={mixRgba(
              [154, 188, 224],
              morning > 0.1 ? [204, 220, 236] : [250, 214, 164],
              Math.max(peace * 0.82, morning * 0.65),
              0.22
            )}
          />
          <stop
            offset="65%"
            stopColor={mixRgba(
              [104, 138, 178],
              morning > 0.1 ? [164, 184, 206] : [216, 176, 126],
              Math.max(peace * 0.82, morning * 0.65),
              0.08
            )}
          />
          <stop offset="100%" stopColor="rgba(16, 26, 44, 0)" />
        </radialGradient>
      </defs>

      {/* Berkas cahaya bintang (atau pagi pucat tipis) jatuh diagonal dari celah kubah ke teleskop & meja */}
      {(slitLight > 0.02 || morning > 0.02) && (
        <polygon
          points={`${(540 - 124 * Math.max(state.domeSlitOpen, morning * 0.45)).toFixed(1)},224 ${(540 + 124 * Math.max(state.domeSlitOpen, morning * 0.45)).toFixed(1)},224 926,1380 226,1380`}
          fill="url(#l4_starShaft)"
        />
      )}

      {/* Pendar hangat tipis di atas meja buku catatan bintang saat B3 awal-akhir */}
      {(state.bookGlow > 0.08 || peace > 0.05) && (
        <ellipse
          cx={BOOK_POS.x + 12}
          cy={BOOK_POS.y - 10}
          rx="188"
          ry="134"
          fill={mixRgba(
            [188, 218, 250],
            [255, 202, 122],
            clamp01(peace * 0.85 + 0.35),
            0.14 * Math.max(state.bookGlow, peace)
          )}
        />
      )}

      {/* Sorot senter kuning hangat menyapu tangga/pintu/ruang kubah/jejak debu */}
      {flash > 0.02 && (
        <g>
          <polygon
            points={`464,1780 544,1780 ${(state.flashlightX + 168).toFixed(1)},${(state.flashlightY - 94).toFixed(1)} ${(state.flashlightX - 168).toFixed(1)},${(state.flashlightY - 94).toFixed(1)}`}
            fill="url(#l4_warmFlashCone)"
          />
          <ellipse
            cx={state.flashlightX.toFixed(1)}
            cy={state.flashlightY.toFixed(1)}
            rx="184"
            ry="148"
            fill="url(#l4_warmFlashSpot)"
          />
        </g>
      )}

      {/* Hembusan angin malam menyapu jejak debu di lantai batu hingga memudar hilang (B3 sent 8) */}
      {state.windSweep > 0.02 && (
        <g opacity={(state.windSweep * 0.74).toFixed(3)}>
          {[
            [140, 1344, 690, 1372, 0.0],
            [210, 1384, 780, 1352, 0.34],
            [110, 1412, 640, 1386, 0.68],
          ].map(([x1, y1, x2, y2, ph], idx) => {
            const shift = ((t * 145 + ph * 220) % 240) - 90;
            return (
              <path
                key={idx}
                d={`M${(x1 + shift).toFixed(1)},${y1} Q${((x1 + x2) / 2 + shift).toFixed(1)},${y1 - 24} ${(x2 + shift).toFixed(1)},${y2}`}
                fill="none"
                stroke={mixRgba([206, 230, 252], [255, 228, 178], peace * 0.72, 0.56)}
                strokeWidth="4.4"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {/* Kabut tipis melayang perlahan di dalam ruang kubah */}
      {DOME_MIST_PUFFS.map(([cx, baseY, rx, ry, driftX, riseY, phase, baseOp], i) => {
        const mx = cx + Math.sin(t * 0.27 + phase) * driftX;
        const my = baseY + Math.cos(t * 0.23 + phase * 1.2) * riseY;
        const op = baseOp * (0.42 + 0.76 * state.dustDensity);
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

      {/* Partikel debu beterbangan di berkas cahaya bintang & senter */}
      {FLOATING_DUST_MOTES.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const mx = x + Math.sin(t * 0.4 + phase) * dx + state.windSweep * 52;
        const my = y + Math.cos(t * 0.34 + phase * 1.1) * dy;
        const pulse = 0.64 + 0.36 * Math.sin(t * 1.4 + phase * 2.0);
        const op = baseOp * pulse * (0.46 + 0.56 * state.dustDensity + 0.22 * peace);
        const warmMix = clamp01(peace * 0.82 + flash * 0.48 + (y > 1150 ? 0.28 : 0.06));
        return (
          <circle
            key={i}
            cx={mx.toFixed(1)}
            cy={my.toFixed(1)}
            r={r}
            fill={mixRgba([206, 228, 252], [255, 224, 152], warmMix, op)}
          />
        );
      })}
    </svg>
  );
};

// ============================================================================
// LAPIS 5 (FOREGROUND BURAM): RANGKA / BALOK BESI LENGKUNG OBSERVATORIUM & BOKEH DEBU LENSA
// ============================================================================
const Layer5Foreground: React.FC<{ t: number; state: SceneState }> = ({ t, state }) => {
  const peace = state.warmPeace;
  const frameDark = mixRgba([10, 14, 22], [24, 20, 18], peace * 0.7, 0.94);
  const frameEdge = mixRgba([26, 34, 48], [52, 40, 34], peace * 0.7, 0.64);

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
    >
      {/* Balok & rangka besi melengkung buram di sudut kiri-atas & kanan-atas foreground */}
      <path d="M-160,-140 L264,-140 Q124,180 -64,492 L-160,492 Z" fill={frameDark} />
      <path
        d="M254,-140 Q116,180 -64,492"
        fill="none"
        stroke={frameEdge}
        strokeWidth="10"
      />

      <path d="M1240,-140 L816,-140 Q956,180 1144,492 L1240,492 Z" fill={frameDark} />
      <path
        d="M826,-140 Q964,180 1144,492"
        fill="none"
        stroke={frameEdge}
        strokeWidth="10"
      />

      {/* Tiang rangka besi tepi bawah kiri & kanan */}
      <polygon points="-180,1030 52,1030 20,1980 -180,1980" fill={frameDark} opacity="0.88" />
      <polygon points="1260,1030 1028,1030 1060,1980 1260,1980" fill={frameDark} opacity="0.88" />

      {/* Partikel debu lensa & bokeh lembut melayang dekat kamera */}
      {FORE_LENS_DUST.map(([x, y, r, dx, dy, phase, baseOp], i) => {
        const bx = x + Math.sin(t * 0.42 + phase) * dx;
        const by = y + Math.cos(t * 0.35 + phase * 1.2) * dy;
        const op = baseOp * (0.62 + 0.44 * state.dustDensity);
        return (
          <circle
            key={i}
            cx={bx.toFixed(1)}
            cy={by.toFixed(1)}
            r={r}
            fill={mixRgba(
              [202, 226, 252],
              [255, 222, 162],
              clamp01(peace * 0.78 + state.flashlightPower * 0.38 + 0.14),
              op
            )}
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
// KOMPONEN UTAMA: Cerita #26 TELESKOP OBSERVATORIUM BERGERAK SENDIRI (Bagian 1, 2, 3)
// ============================================================================
export const Scene: React.FC<{ part: number }> = ({ part }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const narTime = t - TITLE_FRAMES / FPS;

  const words = part === 1 ? CLEAN_WORDS1 : part === 2 ? CLEAN_WORDS2 : CLEAN_WORDS3;
  const lastWordEnd = words.length > 0 ? words[words.length - 1].end : 32;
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

  const chillGlow =
    state.coldPulse * (0.08 + 0.03 * Math.sin(t * 1.9)) * (1 - state.warmPeace * 0.92);

  return (
    <AbsoluteFill style={{ backgroundColor: "#030712", overflow: "hidden" }}>
      {/* LAPIS 1: Langit berbintang tajam puncak bukit & satu bintang terang dominan */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.SKY)}>
        <Layer1StarrySky t={t} state={state} />
      </div>

      {/* LAPIS 2: Ruang kubah batu tua, kubah besi berkarat berputar & celah atap (slit), lantai batu */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.DOME)}>
        <Layer2ObservatoryDome state={state} />
      </div>

      {/* LAPIS 3 (TAJAM): Teleskop raksasa + dudukan roda gigi, pintu besi kiri, kunci besi besar, meja kayu + buku catatan + pena, jejak debu */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.HERO)}>
        <Layer3ObservatoryHero t={t} state={state} />
      </div>

      {/* LAPIS 4: Berkas cahaya bintang/pagi, sorot senter kuning hangat, hembusan angin, kabut tipis & debu beterbangan */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.ATMOSPHERE)}>
        <Layer4Atmosphere t={t} state={state} />
      </div>

      {/* LAPIS 5 (foreground buram): Balok/rangka besi lengkung observatorium & debu lensa/bokeh */}
      <div style={layerStyle(state.camX, state.camY, state.dolly, DEPTH.FOREGROUND)}>
        <Layer5Foreground t={t} state={state} />
      </div>

      {/* Nuansa hangat tenang di akhir Bagian 3 */}
      {state.warmPeace > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 84% 72% at 50% 45%, rgba(255, 206, 130, ${(0.22 * state.warmPeace).toFixed(3)}) 0%, rgba(255, 174, 96, 0) 78%)`,
          }}
        />
      )}

      {/* Nuansa biru malam dingin halus saat ketegangan meningkat */}
      {chillGlow > 0.008 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 80% 68% at 50% 47%, rgba(142, 198, 240, 0) 34%, rgba(68, 128, 188, ${chillGlow.toFixed(3)}) 84%, rgba(126, 188, 236, ${(chillGlow * 1.22).toFixed(3)}) 100%)`,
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
          TELESKOP OBSERVATORIUM
          <br />
          BERGERAK SENDIRI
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
          {`Cerita Fiksi Malam #26 · Bagian ${part} dari 3`}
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
