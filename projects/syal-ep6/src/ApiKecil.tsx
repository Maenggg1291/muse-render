import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

export const FPS = 30;
export const TOTAL_FRAMES = 1170;

const SCENE_W = 720;
const SCENE_H = 1280;
const CX = SCENE_W / 2;
const CY = SCENE_H / 2;
const ROAD_BASE_Y = 892;

// ---------------------------------------------------------------------------
// Deterministic math & color helpers (no Math.random anywhere)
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

const toHex2 = (n: number): string =>
  clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");

const parseRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const lerpColor = (colA: string, colB: string, u: number): string => {
  const k = clamp(u, 0, 1);
  const [r1, g1, b1] = parseRgb(colA);
  const [r2, g2, b2] = parseRgb(colB);
  return `#${toHex2(r1 + (r2 - r1) * k)}${toHex2(g1 + (g2 - g1) * k)}${toHex2(
    b1 + (b2 - b1) * k
  )}`;
};

const seeded01 = (seed: number): number => {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

// Gently undulating valley road Y coordinate
const roadYAt = (x: number): number =>
  ROAD_BASE_Y + Math.sin(x * 0.0042 - 0.6) * 14 + Math.cos(x * 0.0021) * 7;

// Deterministic ignition flare pulse (peaks briefly right after litAt)
const ignitionFlare = (t: number, litAt: number): number => {
  if (t < litAt - 0.1 || t > litAt + 0.95) return 0;
  const rise = smoothstep(litAt - 0.1, litAt + 0.16, t);
  const fall = 1 - smoothstep(litAt + 0.16, litAt + 0.95, t);
  return rise * fall;
};

// ---------------------------------------------------------------------------
// Deterministic scene data (wide continuous valley ~3000px coverage)
// ---------------------------------------------------------------------------

interface StarSpec {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly ph: number;
  readonly freq: number;
  readonly tint: string;
}

const STARS: ReadonlyArray<StarSpec> = Array.from({ length: 68 }, (_, i) => {
  const sx = -420 + seeded01(i * 11 + 3) * 1840;
  const sy = -360 + seeded01(i * 17 + 9) * 1020;
  const r = 1.0 + seeded01(i * 23 + 5) * 2.1;
  const tints = ["#fff9e6", "#dce8ff", "#ffe9b8", "#ffffff"];
  return {
    x: sx,
    y: sy,
    r,
    ph: seeded01(i * 31 + 1) * Math.PI * 2,
    freq: 1.6 + seeded01(i * 19 + 7) * 2.8,
    tint: tints[i % tints.length],
  };
});

interface DistantHutSpec {
  readonly x: number;
  readonly y: number;
  readonly s: number;
  readonly litAt: number;
  readonly roofType: "thatch" | "gable";
}

const DISTANT_HUTS: ReadonlyArray<DistantHutSpec> = [
  { x: -380, y: 690, s: 0.44, litAt: 22.8, roofType: "thatch" },
  { x: -165, y: 668, s: 0.48, litAt: 21.8, roofType: "gable" },
  { x: 45, y: 656, s: 0.45, litAt: 20.6, roofType: "thatch" },
  { x: 245, y: 642, s: 0.42, litAt: 19.8, roofType: "gable" },
  { x: 425, y: 632, s: 0.46, litAt: 20.3, roofType: "thatch" },
  { x: 630, y: 640, s: 0.44, litAt: 21.1, roofType: "gable" },
  { x: 825, y: 634, s: 0.48, litAt: 21.7, roofType: "thatch" },
  { x: 1020, y: 650, s: 0.45, litAt: 22.4, roofType: "gable" },
  { x: 1215, y: 666, s: 0.46, litAt: 23.1, roofType: "thatch" },
  { x: 1435, y: 682, s: 0.43, litAt: 23.6, roofType: "gable" },
  { x: 1650, y: 695, s: 0.42, litAt: 24.0, roofType: "thatch" },
];

interface DistantTreeSpec {
  readonly x: number;
  readonly y: number;
  readonly s: number;
}

const DISTANT_TREES: ReadonlyArray<DistantTreeSpec> = Array.from(
  { length: 28 },
  (_, i) => {
    const x = -540 + i * 86 + (seeded01(i * 13 + 4) - 0.5) * 32;
    const y = 640 + Math.sin(x * 0.0028) * 34 + (seeded01(i * 7 + 2) - 0.5) * 18;
    const s = 0.52 + seeded01(i * 29 + 11) * 0.45;
    return { x, y, s };
  }
);

type RoofStyle = "thatch" | "tile-gable" | "slate-steep";

interface HouseSpec {
  readonly id: number;
  readonly x: number;
  readonly w: number;
  readonly h: number;
  readonly roof: RoofStyle;
  readonly wallColor: string;
  readonly roofColor: string;
  readonly roofShade: string;
  readonly trimColor: string;
  readonly litAt: number;
  readonly hasChimney: boolean;
  readonly windowCount: 1 | 2 | 3;
  readonly doorSide: "left" | "center" | "right";
}

// 8 main valley houses (ids 0..7) plus 2 flanking edge houses (-1, 8) for seamless wide pan coverage
const HOUSES: ReadonlyArray<HouseSpec> = [
  {
    id: -1,
    x: -70,
    w: 150,
    h: 118,
    roof: "thatch",
    wallColor: "#cbb99c",
    roofColor: "#a67e42",
    roofShade: "#6f5023",
    trimColor: "#5e432c",
    litAt: 23.8,
    hasChimney: false,
    windowCount: 1,
    doorSide: "left",
  },
  {
    id: 0,
    x: 128,
    w: 158,
    h: 126,
    roof: "tile-gable",
    wallColor: "#d9c6a7",
    roofColor: "#9a4b38",
    roofShade: "#652c20",
    trimColor: "#63452d",
    litAt: 23.0,
    hasChimney: true,
    windowCount: 2,
    doorSide: "left",
  },
  {
    // House 1: C01's Home
    id: 1,
    x: 305,
    w: 168,
    h: 132,
    roof: "thatch",
    wallColor: "#e4d3b6",
    roofColor: "#be924b",
    roofShade: "#805d26",
    trimColor: "#6a482e",
    litAt: 18.8,
    hasChimney: true,
    windowCount: 2,
    doorSide: "center",
  },
  {
    // House 2: First Neighbor's Home
    id: 2,
    x: 486,
    w: 156,
    h: 124,
    roof: "tile-gable",
    wallColor: "#d8be98",
    roofColor: "#a8543d",
    roofShade: "#703223",
    trimColor: "#5d4029",
    litAt: 19.5,
    hasChimney: false,
    windowCount: 2,
    doorSide: "right",
  },
  {
    // House 3: Tall slate-roofed cottage near valley center
    id: 3,
    x: 656,
    w: 152,
    h: 146,
    roof: "slate-steep",
    wallColor: "#cfc6b6",
    roofColor: "#46556e",
    roofShade: "#2a3447",
    trimColor: "#544033",
    litAt: 20.2,
    hasChimney: true,
    windowCount: 3,
    doorSide: "left",
  },
  {
    // House 4: Cozy warm ochre thatched cottage
    id: 4,
    x: 822,
    w: 162,
    h: 126,
    roof: "thatch",
    wallColor: "#dfc194",
    roofColor: "#b58842",
    roofShade: "#7a5722",
    trimColor: "#65452b",
    litAt: 20.9,
    hasChimney: false,
    windowCount: 2,
    doorSide: "right",
  },
  {
    // House 5: Terracotta roofed cottage
    id: 5,
    x: 982,
    w: 158,
    h: 134,
    roof: "tile-gable",
    wallColor: "#ded0b8",
    roofColor: "#9e4d3a",
    roofShade: "#682d21",
    trimColor: "#62432c",
    litAt: 21.6,
    hasChimney: true,
    windowCount: 2,
    doorSide: "left",
  },
  {
    // House 6: Timber-framed slate cottage
    id: 6,
    x: 1142,
    w: 154,
    h: 138,
    roof: "slate-steep",
    wallColor: "#d7c4a5",
    roofColor: "#4e5c73",
    roofShade: "#2f384a",
    trimColor: "#583e2a",
    litAt: 22.3,
    hasChimney: false,
    windowCount: 3,
    doorSide: "center",
  },
  {
    // House 7: Eastern valley thatched cottage
    id: 7,
    x: 1304,
    w: 160,
    h: 124,
    roof: "thatch",
    wallColor: "#dfd0b4",
    roofColor: "#ba8f4a",
    roofShade: "#7e5c24",
    trimColor: "#68472e",
    litAt: 23.6,
    hasChimney: true,
    windowCount: 2,
    doorSide: "left",
  },
  {
    id: 8,
    x: 1495,
    w: 152,
    h: 120,
    roof: "tile-gable",
    wallColor: "#d1be9f",
    roofColor: "#954936",
    roofShade: "#60291e",
    trimColor: "#5b3e29",
    litAt: 24.1,
    hasChimney: false,
    windowCount: 1,
    doorSide: "right",
  },
];

interface TreeSpec {
  readonly x: number;
  readonly scale: number;
  readonly kind: "round" | "pine";
  readonly back: boolean;
}

const VALLEY_TREES: ReadonlyArray<TreeSpec> = [
  { x: -240, scale: 1.05, kind: "pine", back: true },
  { x: -155, scale: 0.92, kind: "round", back: true },
  { x: 28, scale: 1.08, kind: "round", back: true },
  { x: 215, scale: 0.96, kind: "pine", back: true },
  { x: 398, scale: 1.02, kind: "round", back: true },
  { x: 572, scale: 0.94, kind: "pine", back: true },
  { x: 740, scale: 1.12, kind: "round", back: true },
  { x: 904, scale: 0.95, kind: "pine", back: true },
  { x: 1064, scale: 1.04, kind: "round", back: true },
  { x: 1222, scale: 0.92, kind: "pine", back: true },
  { x: 1396, scale: 1.06, kind: "round", back: true },
  { x: 1595, scale: 1.0, kind: "pine", back: true },
  { x: 1715, scale: 0.92, kind: "round", back: true },
];

interface VillagerSpec {
  readonly id: number;
  readonly xKeys: ReadonlyArray<readonly [number, number]>;
  readonly yOffset: number;
  readonly scale: number;
  readonly tunic: string;
  readonly pants: string;
  readonly hair: string;
  readonly skin: string;
  readonly litAt: number;
  readonly appearAt: number;
  readonly faceDir: (t: number) => 1 | -1;
  readonly leanAt?: number;
}

// 7 diverse villagers (ZERO red scarves!) each carrying a candle
const VILLAGERS: ReadonlyArray<VillagerSpec> = [
  {
    // Neighbor #1 (Scene 2 co-star)
    id: 1,
    xKeys: [
      [0, 505],
      [6.1, 505],
      [8.25, 408],
      [20.2, 408],
      [23.2, 355],
      [39, 355],
    ],
    yOffset: 6,
    scale: 0.74,
    tunic: "#3b7a9e",
    pants: "#34394a",
    hair: "#3c271b",
    skin: "#f2c49e",
    litAt: 9.45,
    appearAt: 5.8,
    faceDir: (t) => (t < 22.8 ? -1 : 1),
    leanAt: 9.15,
  },
  {
    // Villager #2 (House 2 door, lit in Scene 3)
    id: 2,
    xKeys: [
      [0, 584],
      [21.0, 584],
      [23.5, 535],
      [39, 535],
    ],
    yOffset: 2,
    scale: 0.75,
    tunic: "#5e8a4a",
    pants: "#4b3d32",
    hair: "#241c17",
    skin: "#f5cda7",
    litAt: 13.95,
    appearAt: 11.5,
    faceDir: (t) => (t < 22.2 ? -1 : 1),
    leanAt: 13.85,
  },
  {
    // Villager #3 (House 3/4 center, lit in Scene 3, steps nicely to side before Scene 5 close-up)
    id: 3,
    xKeys: [
      [0, 814],
      [20.8, 814],
      [23.6, 876],
      [39, 876],
    ],
    yOffset: 4,
    scale: 0.72,
    tunic: "#c78f32",
    pants: "#3c4454",
    hair: "#523421",
    skin: "#ebb993",
    litAt: 15.65,
    appearAt: 13.5,
    faceDir: (t) => (t < 21.0 ? -1 : t < 23.6 ? 1 : -1),
    leanAt: 15.55,
  },
  {
    // Villager #4 (Elder near House 5, lit in Scene 3)
    id: 4,
    xKeys: [
      [0, 1052],
      [21.5, 1052],
      [24.0, 1004],
      [39, 1004],
    ],
    yOffset: 5,
    scale: 0.76,
    tunic: "#7a5388",
    pants: "#39353c",
    hair: "#c8c6cc",
    skin: "#f2c9a5",
    litAt: 17.35,
    appearAt: 15.2,
    faceDir: () => -1,
    leanAt: 17.25,
  },
  {
    // Villager #5 (House 6, lit right at Scene 3->4 handoff)
    id: 5,
    xKeys: [
      [0, 1152],
      [21.5, 1152],
      [24.2, 1146],
      [39, 1146],
    ],
    yOffset: 3,
    scale: 0.74,
    tunic: "#4d6d8c",
    pants: "#4a3b30",
    hair: "#2f221b",
    skin: "#f4cba4",
    litAt: 18.65,
    appearAt: 16.5,
    faceDir: () => -1,
    leanAt: 18.55,
  },
  {
    // Villager #6 (Left side gathering in Scene 4-6)
    id: 6,
    xKeys: [
      [0, 182],
      [20.5, 182],
      [23.2, 214],
      [39, 214],
    ],
    yOffset: 1,
    scale: 0.69,
    tunic: "#869c4c",
    pants: "#473b33",
    hair: "#362519",
    skin: "#f5cea8",
    litAt: 21.1,
    appearAt: 19.6,
    faceDir: () => 1,
  },
  {
    // Villager #7 (Right side gathering in Scene 4-6)
    id: 7,
    xKeys: [
      [0, 1272],
      [21.4, 1272],
      [24.2, 1246],
      [39, 1246],
    ],
    yOffset: 2,
    scale: 0.74,
    tunic: "#9c6c46",
    pants: "#323a4f",
    hair: "#1f1a22",
    skin: "#efc09a",
    litAt: 22.5,
    appearAt: 20.6,
    faceDir: () => -1,
  },
];

// L4 Mid-near elements (parallax 1.0): wooden fences, bushes, street lanterns, roadside stones
const FENCE_POST_GROUPS: ReadonlyArray<{ x: number; posts: number }> = [
  { x: -620, posts: 5 },
  { x: -120, posts: 4 },
  { x: 420, posts: 4 },
  { x: 960, posts: 5 },
  { x: 1520, posts: 4 },
  { x: 2040, posts: 5 },
];

const STREET_LANTERNS: ReadonlyArray<{ x: number; litAt: number }> = [
  { x: -240, litAt: 23.2 },
  { x: 185, litAt: 19.4 },
  { x: 645, litAt: 20.6 },
  { x: 1120, litAt: 21.8 },
  { x: 1620, litAt: 22.9 },
  { x: 2140, litAt: 23.8 },
];

const L4_BUSHES: ReadonlyArray<{ x: number; s: number; flip: number }> = [
  { x: -520, s: 1.05, flip: 1 },
  { x: -25, s: 0.92, flip: -1 },
  { x: 345, s: 0.86, flip: 1 },
  { x: 780, s: 1.02, flip: -1 },
  { x: 1270, s: 0.95, flip: 1 },
  { x: 1750, s: 1.08, flip: -1 },
  { x: 2240, s: 0.94, flip: 1 },
];

const L4_STONES: ReadonlyArray<{
  x: number;
  yOff: number;
  rx: number;
  ry: number;
  rot: number;
}> = Array.from({ length: 18 }, (_, i) => ({
  x: -640 + i * 175 + (seeded01(i * 19 + 3) - 0.5) * 60,
  yOff: (seeded01(i * 7 + 5) - 0.5) * 28,
  rx: 14 + seeded01(i * 11 + 2) * 18,
  ry: 8 + seeded01(i * 13 + 7) * 9,
  rot: (seeded01(i * 5 + 9) - 0.5) * 16,
}));

// Golden fireflies / dust particles (deterministic)
interface FireflySpec {
  readonly x0: number;
  readonly y0: number;
  readonly r: number;
  readonly vx: number;
  readonly vy: number;
  readonly ph: number;
  readonly freq: number;
  readonly tint: string;
}

const FIREFLIES: ReadonlyArray<FireflySpec> = Array.from(
  { length: 40 },
  (_, i) => {
    const tints = ["#ffe98a", "#ffd066", "#fff6c8", "#ffbe4f"];
    return {
      x0: -480 + seeded01(i * 29 + 1) * 2960,
      y0: 420 + seeded01(i * 37 + 4) * 620,
      r: 2.2 + seeded01(i * 17 + 8) * 3.4,
      vx: (seeded01(i * 13 + 2) - 0.35) * 14,
      vy: -6 - seeded01(i * 23 + 6) * 12,
      ph: seeded01(i * 41 + 3) * Math.PI * 2,
      freq: 1.4 + seeded01(i * 19 + 5) * 2.4,
      tint: tints[i % tints.length],
    };
  }
);

// Dreamy golden bokeh orbs (bloom behind C01 during Scene 5 Dolly Zoom!)
interface BokehOrb {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly ph: number;
  readonly color: string;
  readonly op: number;
}

const BOKEH_ORBS: ReadonlyArray<BokehOrb> = Array.from(
  { length: 26 },
  (_, i) => {
    const cols = ["#ffd973", "#ffbb44", "#fff0ad", "#ff9e36"];
    return {
      x: 420 + seeded01(i * 31 + 2) * 620,
      y: 520 + seeded01(i * 19 + 7) * 410,
      r: 14 + seeded01(i * 23 + 5) * 34,
      ph: seeded01(i * 13 + 9) * Math.PI * 2,
      color: cols[i % cols.length],
      op: 0.22 + seeded01(i * 7 + 1) * 0.36,
    };
  }
);

// L5 Foreground blurred grass clusters across very wide span (parallax 1.5)
const FG_GRASS_CLUSTERS: ReadonlyArray<{
  x: number;
  h: number;
  lean: number;
  blades: number;
}> = Array.from({ length: 48 }, (_, i) => ({
  x: -1600 + i * 118 + (seeded01(i * 17 + 2) - 0.5) * 40,
  h: 72 + seeded01(i * 23 + 5) * 86,
  lean: (seeded01(i * 11 + 3) - 0.5) * 34,
  blades: 3 + (i % 3),
}));

// C01 walk path keyframes along valley road
const C01_X_KEYS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 310],
  [12.3, 310],
  [13.6, 488],
  [14.3, 488],
  [15.3, 718],
  [16.0, 718],
  [17.0, 955],
  [17.7, 955],
  [18.6, 1055],
  [19.9, 1055],
  [24.3, 720],
  [39.0, 720],
];

// ---------------------------------------------------------------------------
// Reusable Vector Sub-Components
// ---------------------------------------------------------------------------

// Two-layer deterministic candle flame (outer orange teardrop + yellow-white core)
const CandleFlame: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly t: number;
  readonly seed: number;
  readonly intensity: number;
  readonly sway?: number;
  readonly flare?: number;
  readonly scale?: number;
}> = ({
  x,
  y,
  t,
  seed,
  intensity,
  sway = 0,
  flare = 0,
  scale = 1,
}) => {
  if (intensity <= 0.01) return null;
  const pulse =
    1 +
    0.055 * Math.sin(t * 13.7 + seed * 2.1) +
    0.032 * Math.sin(t * 21.3 + seed * 4.7) +
    0.025 * Math.cos(t * 7.9 + seed);
  const tipWave =
    Math.sin(t * 9.4 + seed * 1.9) * 1.7 +
    Math.cos(t * 16.2 + seed) * 0.8 +
    sway;
  const s = intensity * pulse * scale * (1 + flare * 0.42);
  const haloR = (44 + flare * 38) * scale * (0.95 + 0.08 * Math.sin(t * 11.2 + seed));

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Soft warm halo */}
      <circle
        cx={0}
        cy={-11 * s}
        r={haloR * 1.9}
        fill="url(#candleOuterHalo)"
        opacity={clamp(intensity * (0.62 + flare * 0.35), 0, 1)}
      />
      <circle
        cx={0}
        cy={-10 * s}
        r={haloR * 0.82}
        fill="url(#candleInnerHalo)"
        opacity={clamp(intensity * (0.85 + flare * 0.15), 0, 1)}
      />

      {/* Ignition flare rays & tiny golden sparks */}
      {flare > 0.03 && (
        <g transform={`translate(0, ${-11 * s})`} opacity={flare * 0.92}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={0}
              y1={0}
              x2={Math.cos((deg * Math.PI) / 180) * (20 + flare * 24) * scale}
              y2={Math.sin((deg * Math.PI) / 180) * (20 + flare * 24) * scale}
              stroke="#fff4b8"
              strokeWidth={2.2 * scale}
              strokeLinecap="round"
            />
          ))}
          <circle cx={-10 * scale} cy={-16 * scale} r={2.2 * scale} fill="#fff9d6" />
          <circle cx={14 * scale} cy={-12 * scale} r={1.8 * scale} fill="#ffd873" />
          <circle cx={5 * scale} cy={-24 * scale} r={2.0 * scale} fill="#fff6c4" />
        </g>
      )}

      {/* Outer flame layer (warm orange-gold teardrop) */}
      <path
        d={`M 0 2 C ${-9.5 * s} ${-3 * s}, ${-10.5 * s} ${-15 * s}, ${tipWave * s} ${
          -27 * s
        } C ${10.5 * s} ${-15 * s}, ${9.5 * s} ${-3 * s}, 0 2 Z`}
        fill="url(#flameOuterGrad)"
      />

      {/* Inner core layer (bright yellow-white) */}
      <path
        d={`M 0 0 C ${-4.8 * s} ${-3 * s}, ${-5.4 * s} ${-10.5 * s}, ${
          tipWave * 0.55 * s
        } ${-17.5 * s} C ${5.4 * s} ${-10.5 * s}, ${4.8 * s} ${-3 * s}, 0 0 Z`}
        fill="url(#flameCoreGrad)"
      />
    </g>
  );
};

// Handheld beeswax candle on small brass saucer (always vertical)
const HandheldCandle: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly t: number;
  readonly seed: number;
  readonly lit: number;
  readonly flare: number;
  readonly sway: number;
  readonly scale?: number;
}> = ({ x, y, t, seed, lit, flare, sway, scale = 1 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Brass holder saucer */}
    <ellipse cx={0} cy={2} rx={12} ry={4.2} fill="#9c7334" stroke="#5c4019" strokeWidth={1.3} />
    <ellipse cx={0} cy={1} rx={9} ry={2.8} fill="#c99b4d" />
    {/* Beeswax candle shaft */}
    <rect
      x={-5.2}
      y={-28}
      width={10.4}
      height={29}
      rx={3}
      fill="#f7eed7"
      stroke="#b9a886"
      strokeWidth={1.2}
    />
    {/* Wax drip */}
    <path
      d="M -4 -26 C -5 -19, -2 -18, -2 -14"
      fill="none"
      stroke="#fff9ea"
      strokeWidth={2}
      strokeLinecap="round"
    />
    {/* Dark wick */}
    <line x1={0} y1={-28} x2={0} y2={-33} stroke="#2b1e17" strokeWidth={1.7} strokeLinecap="round" />
    {/* Two-layer pulsing flame */}
    <CandleFlame
      x={0}
      y={-32}
      t={t}
      seed={seed}
      intensity={lit}
      sway={sway}
      flare={flare}
      scale={1.08}
    />
  </g>
);

// ---------------------------------------------------------------------------
// Locked Character C01: Si Syal Merah (exact Ep5 visual identity + candle)
// ---------------------------------------------------------------------------

interface RedScarfChildProps {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly t: number;
  readonly facing: 1 | -1;
  readonly walkActivity: number;
  readonly windStrength: number;
  readonly candleLit: number;
  readonly candleFlare: number;
  readonly armRaise: number; // 0 = natural forward hold, 1 = raised high
  readonly leanForward: number; // 0..1 when lighting a neighbor's candle
  readonly smileLevel: number; // 0..1
  readonly warmGlow: number; // ambient + candle warmth on face/rim
}

const RedScarfChild: React.FC<RedScarfChildProps> = ({
  x,
  y,
  scale,
  t,
  facing,
  walkActivity,
  windStrength,
  candleLit,
  candleFlare,
  armRaise,
  leanForward,
  smileLevel,
  warmGlow,
}) => {
  const walkPhase = t * 9.2;
  const stepSwing = Math.sin(walkPhase) * 20 * walkActivity;
  const walkBob = Math.abs(Math.sin(walkPhase)) * 6.5 * walkActivity;

  // Gentle breathing + leaning forward when passing flame
  const bendAngle = Math.sin(t * 1.9) * 1.4 + leanForward * 8.5 + walkActivity * 3.5;

  // Deterministic eye blink every ~3.4s
  const blinkPhase = (t + 0.7) % 3.4;
  const eyeScaleY = blinkPhase > 3.28 ? 0.14 : 1;

  // Red scarf (#d42a1e) tail fluttering behind neck
  const effWind = windStrength + walkActivity * 0.55;
  const wf = 5.0 + effWind * 5.2;
  const amp = 9 + effWind * 14;
  const len = 74 + effWind * 32;
  const w1 = Math.sin(t * wf) * amp;
  const w2 = Math.sin(t * wf - 1.35) * (amp * 1.32);
  const tailPath = `M -20 -80 C ${-20 - len * 0.38} ${-82 + w1}, ${
    -20 - len * 0.72
  } ${-68 + w2}, ${-20 - len} ${-76 + w2 * 0.9} L ${-20 - len + 8} ${
    -54 + w2 * 0.9
  } C ${-20 - len * 0.68} ${-48 + w2}, ${-20 - len * 0.36} ${
    -60 + w1
  }, -16 -60 Z`;

  // Front arm angle holding the candle cleanly forward (never overlapping face!)
  // Shoulder is at (-10, -64) in torso coords; arm length 54 downward at rotate=0.
  // Negative rotation lifts arm FORWARD (to +x when facing=+1).
  const frontArmRot = -62 - armRaise * 28 - leanForward * 14 + Math.sin(t * 2.1) * 1.8;
  const backArmRot = 14 - Math.sin(walkPhase) * 18 * walkActivity;

  // Compute exact hand position in torso space so the candle stays strictly UPRIGHT
  const armRad = (frontArmRot * Math.PI) / 180;
  const handX = -10 - Math.sin(armRad) * 56;
  const handY = -64 + Math.cos(armRad) * 56;

  // Flickering warm contact light pool on ground beneath C01
  const flamePulse = 0.94 + 0.06 * Math.sin(t * 12.5);
  const lightPoolOp = clamp(candleLit * 0.56 * flamePulse + candleFlare * 0.25, 0, 0.85);
  const faceGlowOp = clamp(candleLit * 0.52 * flamePulse + warmGlow * 0.32, 0, 0.85);

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Warm golden contact light pool on ground beneath character */}
      {candleLit > 0.02 && (
        <ellipse
          cx={facing * 26 * scale}
          cy={6 * scale}
          rx={(118 + candleFlare * 36) * scale}
          ry={(32 + candleFlare * 10) * scale}
          fill="url(#groundLightPool)"
          opacity={lightPoolOp}
        />
      )}

      {/* Soft contact ground shadow */}
      <ellipse
        cx={0}
        cy={4 * scale}
        rx={38 * scale}
        ry={10.5 * scale}
        fill="rgba(7, 10, 24, 0.52)"
      />

      {/* Main character scaled & mirrored by facing */}
      <g transform={`translate(0, ${-walkBob * scale}) scale(${scale * facing}, ${scale})`}>
        {/* Back & front bare legs */}
        <g transform={`translate(-11, -56) rotate(${-stepSwing})`}>
          <rect x={-9} y={0} width={18} height={50} rx={8} fill="#ecc09a" />
          <ellipse cx={4} cy={52} rx={15} ry={7} fill="#ecc09a" />
        </g>
        <g transform={`translate(11, -56) rotate(${stepSwing})`}>
          <rect x={-9} y={0} width={18} height={50} rx={8} fill="#f7cfb0" />
          <ellipse cx={4} cy={52} rx={15} ry={7} fill="#f7cfb0" />
        </g>

        {/* Brown shorts #7a5136 */}
        <path
          d="M -27 -88 L 27 -88 L 31 -46 L 4 -46 L 0 -62 L -4 -46 L -31 -46 Z"
          fill="#7a5136"
          stroke="#4f3321"
          strokeWidth={2}
        />

        {/* Upper torso + head */}
        <g transform={`translate(0, -84) rotate(${bendAngle})`}>
          {/* Fluttering red scarf tail #d42a1e behind neck */}
          <path
            d={tailPath}
            fill="#d42a1e"
            stroke="#991a12"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <path
            d={`M -20 -73 Q ${-20 - len * 0.45} ${-71 + w1 * 0.8}, ${
              -20 - len * 0.85
            } ${-68 + w2 * 0.8}`}
            fill="none"
            stroke="#ef4b3f"
            strokeWidth={3.5}
            strokeLinecap="round"
            opacity={0.72}
          />

          {/* Back arm */}
          <g transform={`translate(14, -64) rotate(${backArmRot})`}>
            <rect
              x={-8}
              y={0}
              width={16}
              height={50}
              rx={8}
              fill="#e6d6b5"
              stroke="#b8a37f"
              strokeWidth={1.6}
            />
            <circle cx={0} cy={52} r={9} fill="#f0c4a0" />
          </g>

          {/* Cream tunic #f2e5cb */}
          <path
            d="M -28 -76 C -28 -84, 28 -84, 28 -76 L 35 4 C 20 12, -20 12, -35 4 Z"
            fill="#f2e5cb"
            stroke="#bda986"
            strokeWidth={2}
          />
          {/* Warm candle bounce on front of tunic */}
          {candleLit > 0.02 && (
            <path
              d="M 4 -76 C 18 -78, 28 -78, 28 -74 L 34 3 C 22 8, 12 9, 4 7 Z"
              fill="#ffcf6e"
              opacity={faceGlowOp * 0.32}
            />
          )}
          {/* Tunic belt & fold */}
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

          {/* Neck & Red Scarf collar #d42a1e */}
          <rect x={-10} y={-92} width={20} height={18} rx={7} fill="#f5c9a6" />
          <path
            d="M -31 -86 C -22 -70, 22 -70, 31 -86 C 34 -74, 28 -61, 0 -59 C -28 -61, -34 -74, -31 -86 Z"
            fill="#d42a1e"
            stroke="#991a12"
            strokeWidth={2}
          />
          <path
            d="M -22 -78 Q 0 -70, 22 -78"
            fill="none"
            stroke="#f25044"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.68}
          />

          {/* Round child head (skin #fdd9bd, short black hair with bangs, big dark eyes) */}
          <g transform="translate(0, -132)">
            {/* Ears */}
            <circle cx={-38} cy={6} r={9} fill="#f6caa8" />
            <circle cx={38} cy={6} r={9} fill="#f6caa8" />

            {/* Face circle */}
            <circle
              cx={0}
              cy={0}
              r={42}
              fill="#fdd9bd"
              stroke="#d8a885"
              strokeWidth={2}
            />

            {/* Soft night shadow on back cheek when valley is dark */}
            <path
              d="M -8 -41 A 42 42 0 0 0 -10 41 C -26 26, -32 -14, -8 -41 Z"
              fill="#262c54"
              opacity={clamp((1 - warmGlow) * 0.24, 0.03, 0.24)}
            />

            {/* Warm golden candlelight glow across front cheek & rim */}
            {faceGlowOp > 0.02 && (
              <>
                <circle
                  cx={18}
                  cy={10}
                  r={28}
                  fill="url(#faceCandleWarmth)"
                  opacity={faceGlowOp * 0.58}
                />
                <path
                  d="M 16 -38 A 42 42 0 0 1 38 20"
                  fill="none"
                  stroke="#ffe17d"
                  strokeWidth={4}
                  strokeLinecap="round"
                  opacity={faceGlowOp * 0.78}
                />
              </>
            )}

            {/* Short black hair with curved bangs */}
            <path
              d="M -43 -4 C -45 -34, -22 -48, 2 -47 C 28 -46, 45 -30, 43 -2 C 36 -18, 24 -24, 14 -16 C 6 -25, -8 -24, -18 -14 C -27 -21, -36 -15, -43 -4 Z"
              fill="#1f1c24"
            />
            {/* Small cowlick */}
            <path d="M -6 -45 C -2 -56, 12 -55, 16 -44" fill="#1f1c24" />

            {/* Rosy cheeks */}
            <ellipse cx={-21} cy={14} rx={7} ry={4.2} fill="#f49c8e" opacity={0.55} />
            <ellipse cx={24} cy={14} rx={7} ry={4.2} fill="#f49c8e" opacity={0.62} />

            {/* Big dark eyes with white catchlight + warm candle glint */}
            <g transform={`translate(-12, 3) scale(1, ${eyeScaleY})`}>
              <ellipse cx={0} cy={0} rx={6.4} ry={7.8} fill="#1d1a22" />
              <circle cx={2.2} cy={-2.5} r={2.3} fill="#ffffff" />
              {candleLit > 0.2 && (
                <circle cx={2.5} cy={2.6} r={1.3} fill="#ffd973" opacity={0.9} />
              )}
            </g>
            <g transform={`translate(16, 3) scale(1, ${eyeScaleY})`}>
              <ellipse cx={0} cy={0} rx={6.4} ry={7.8} fill="#1d1a22" />
              <circle cx={2.2} cy={-2.5} r={2.3} fill="#ffffff" />
              {candleLit > 0.2 && (
                <circle cx={2.5} cy={2.6} r={1.3} fill="#ffd973" opacity={0.9} />
              )}
            </g>

            {/* Gentle -> radiant warm smile */}
            <path
              d={
                smileLevel > 0.65
                  ? "M -6 19 Q 5 30, 17 18"
                  : "M -4 20 Q 5 26, 13 19"
              }
              fill="none"
              stroke="#7d4335"
              strokeWidth={3}
              strokeLinecap="round"
            />
          </g>

          {/* Front arm reaching forward to hold the candle */}
          <g transform={`translate(-10, -64) rotate(${frontArmRot})`}>
            <rect
              x={-8}
              y={0}
              width={17}
              height={54}
              rx={8}
              fill="#f2e5cb"
              stroke="#bda986"
              strokeWidth={1.8}
            />
            <circle cx={0} cy={56} r={9.5} fill="#fdd9bd" />
          </g>

          {/* Upright candle in front hand (counter-rotated against torso bend) */}
          <g transform={`translate(${handX + 8}, ${handY - 2}) rotate(${-bendAngle})`}>
            <HandheldCandle
              x={0}
              y={0}
              t={t}
              seed={1.3}
              lit={candleLit}
              flare={candleFlare}
              sway={-walkActivity * 2.2}
              scale={1.08}
            />
          </g>
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Supporting Villager Component (varied outfits, NO red scarf, holds candle)
// ---------------------------------------------------------------------------

const VillagerFigure: React.FC<{
  readonly spec: VillagerSpec;
  readonly t: number;
  readonly valleyGlow: number;
}> = ({ spec, t, valleyGlow }) => {
  if (t < spec.appearAt - 0.5) return null;
  const opacity = smoothstep(spec.appearAt - 0.5, spec.appearAt + 0.4, t);
  const x = sampleTrack(t, spec.xKeys);
  const xPrev = sampleTrack(t - 0.08, spec.xKeys);
  const vx = (x - xPrev) / 0.08;
  const walkAct = clamp(Math.abs(vx) / 70, 0, 1);
  const y = roadYAt(x) + spec.yOffset;
  const facing = spec.faceDir(t);

  const lit = smoothstep(spec.litAt - 0.08, spec.litAt + 0.35, t);
  const flare = ignitionFlare(t, spec.litAt);

  // Brief lean forward when catching the flame from C01
  const lean =
    spec.leanAt !== undefined
      ? smoothstep(spec.leanAt - 0.65, spec.leanAt - 0.1, t) *
        (1 - smoothstep(spec.leanAt + 0.45, spec.leanAt + 1.15, t))
      : 0;

  const walkPhase = t * 7.8 + spec.id * 1.9;
  const stepSwing = Math.sin(walkPhase) * 17 * walkAct;
  const bob = Math.abs(Math.sin(walkPhase)) * 5 * walkAct;
  const bend = lean * 11 + Math.sin(t * 1.6 + spec.id) * 1.2;
  const armRot = -56 - lean * 18 - lit * 10 + Math.sin(t * 2 + spec.id) * 2;
  const armRad = (armRot * Math.PI) / 180;
  const handX = 8 - Math.sin(armRad) * 52;
  const handY = -74 + Math.cos(armRad) * 52;

  const flamePulse = 0.94 + 0.06 * Math.sin(t * 11.8 + spec.id);
  const darkTint = clamp(1 - Math.max(lit * 0.72, valleyGlow * 0.8), 0.06, 0.76);

  return (
    <g transform={`translate(${x}, ${y})`} opacity={opacity}>
      {/* Contact light pool when villager's candle is lit */}
      {lit > 0.02 && (
        <ellipse
          cx={facing * 24 * spec.scale}
          cy={5 * spec.scale}
          rx={(92 + flare * 30) * spec.scale}
          ry={(25 + flare * 8) * spec.scale}
          fill="url(#groundLightPool)"
          opacity={clamp(lit * 0.48 * flamePulse + flare * 0.25, 0, 0.8)}
        />
      )}

      {/* Soft ground shadow */}
      <ellipse
        cx={0}
        cy={4 * spec.scale}
        rx={32 * spec.scale}
        ry={9 * spec.scale}
        fill="rgba(7, 10, 24, 0.48)"
      />

      <g
        transform={`translate(0, ${-bob * spec.scale}) scale(${
          spec.scale * facing
        }, ${spec.scale})`}
      >
        {/* Legs */}
        <g transform={`translate(-9, -62) rotate(${-stepSwing})`}>
          <rect x={-7} y={0} width={14} height={60} rx={6} fill={spec.pants} />
          <ellipse cx={3} cy={60} rx={11} ry={5} fill="#2b2422" />
        </g>
        <g transform={`translate(9, -62) rotate(${stepSwing})`}>
          <rect x={-7} y={0} width={14} height={60} rx={6} fill={spec.pants} />
          <ellipse cx={3} cy={60} rx={11} ry={5} fill="#2b2422" />
        </g>

        {/* Torso & head */}
        <g transform={`translate(0, -60) rotate(${bend})`}>
          {/* Tunic (strictly NO red scarf) */}
          <path
            d="M -25 -92 L 25 -92 L 30 0 L -30 0 Z"
            fill={spec.tunic}
            stroke="rgba(16, 16, 28, 0.35)"
            strokeWidth={2}
          />
          {/* Simple collar trim (matching dark tone, never red) */}
          <path
            d="M -16 -92 Q 0 -84, 16 -92"
            fill="none"
            stroke="rgba(255,245,220,0.28)"
            strokeWidth={3}
          />
          {/* Night shadow veil when unlit */}
          {darkTint > 0.05 && (
            <path
              d="M -25 -92 L 25 -92 L 30 0 L -30 0 Z"
              fill="#0d1330"
              opacity={darkTint * 0.58}
            />
          )}

          {/* Head */}
          <g transform="translate(0, -124)">
            <circle cx={0} cy={0} r={29} fill={spec.skin} stroke="#b5896b" strokeWidth={1.6} />
            {darkTint > 0.05 && (
              <circle cx={0} cy={0} r={29} fill="#12193b" opacity={darkTint * 0.52} />
            )}
            {/* Warm candle glow on cheek */}
            {lit > 0.05 && (
              <circle
                cx={12}
                cy={6}
                r={20}
                fill="url(#faceCandleWarmth)"
                opacity={lit * 0.48 * flamePulse}
              />
            )}
            {/* Hair */}
            <path
              d="M -30 -3 C -29 -29, 29 -29, 30 -1 C 21 -14, -18 -14, -30 -3 Z"
              fill={spec.hair}
            />
            {/* Eyes */}
            <circle cx={9} cy={-1} r={3.3} fill="#1d1a22" />
            <circle cx={10} cy={-2} r={1.1} fill="#ffffff" />
            {/* Expression: curious when unlit, warm smile once lit */}
            {lit > 0.35 ? (
              <path
                d="M 4 10 Q 11 17, 19 9"
                fill="none"
                stroke="#6b3528"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M 6 11 Q 11 13, 16 11"
                fill="none"
                stroke="#5c3228"
                strokeWidth={2}
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Arm holding candle forward */}
          <g transform={`translate(8, -74) rotate(${armRot})`}>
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
            {darkTint > 0.05 && (
              <rect
                x={-6.5}
                y={0}
                width={13}
                height={50}
                rx={6}
                fill="#0d1330"
                opacity={darkTint * 0.55}
              />
            )}
            <circle cx={0} cy={52} r={7.2} fill={spec.skin} />
          </g>

          {/* Upright candle in hand */}
          <g transform={`translate(${handX + 6}, ${handY - 2}) rotate(${-bend})`}>
            <HandheldCandle
              x={0}
              y={0}
              t={t}
              seed={spec.id * 2.7 + 4}
              lit={lit}
              flare={flare}
              sway={-walkAct * 1.5}
              scale={0.96}
            />
          </g>
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Valley Cottage Component (grounded solidly, varied roofs & glowing windows)
// ---------------------------------------------------------------------------

const ValleyHouse: React.FC<{
  readonly spec: HouseSpec;
  readonly t: number;
  readonly valleyGlow: number;
  readonly localCandleLight: number;
}> = ({ spec, t, valleyGlow, localCandleLight }) => {
  const baseY = roadYAt(spec.x) - 14;
  const winGlow = smoothstep(spec.litAt, spec.litAt + 0.85, t);
  const flicker = 0.94 + 0.06 * Math.sin(t * 7.4 + spec.id * 2.3);
  const effectiveWin = winGlow * flicker;

  // How dark the house facade is: deep indigo night at start -> warms as candles & windows light up
  const shadeAmt = clamp(
    0.84 - valleyGlow * 0.56 - winGlow * 0.16 - localCandleLight * 0.24,
    0.1,
    0.84
  );

  const halfW = spec.w / 2;
  const doorX =
    spec.doorSide === "left"
      ? -halfW + 24
      : spec.doorSide === "right"
      ? halfW - 56
      : -16;

  // Window placements depending on doorSide & count
  const windows: Array<{ x: number; y: number; w: number; h: number }> = [];
  if (spec.windowCount === 1) {
    windows.push({
      x: spec.doorSide === "left" ? 12 : -44,
      y: -spec.h + 40,
      w: 32,
      h: 34,
    });
  } else if (spec.windowCount === 2) {
    if (spec.doorSide === "center") {
      windows.push({ x: -halfW + 18, y: -spec.h + 44, w: 30, h: 32 });
      windows.push({ x: halfW - 48, y: -spec.h + 44, w: 30, h: 32 });
    } else if (spec.doorSide === "left") {
      windows.push({ x: -4, y: -spec.h + 42, w: 28, h: 32 });
      windows.push({ x: 34, y: -spec.h + 42, w: 28, h: 32 });
    } else {
      windows.push({ x: -halfW + 18, y: -spec.h + 42, w: 28, h: 32 });
      windows.push({ x: -halfW + 56, y: -spec.h + 42, w: 28, h: 32 });
    }
  } else {
    // 3 windows (2 lower + 1 upper attic/gable window)
    if (spec.doorSide === "center") {
      windows.push({ x: -halfW + 16, y: -spec.h + 56, w: 26, h: 30 });
      windows.push({ x: halfW - 42, y: -spec.h + 56, w: 26, h: 30 });
    } else {
      windows.push({ x: -4, y: -spec.h + 56, w: 26, h: 30 });
      windows.push({ x: 32, y: -spec.h + 56, w: 26, h: 30 });
    }
    windows.push({ x: -15, y: -spec.h - 24, w: 30, h: 28 });
  }

  return (
    <g transform={`translate(${spec.x}, ${baseY})`}>
      {/* Grounded contact shadow & foundation settling firmly into terrain */}
      <ellipse cx={0} cy={10} rx={halfW + 18} ry={16} fill="rgba(6, 9, 22, 0.58)" />

      {/* Warm light spill onto road outside glowing windows */}
      {effectiveWin > 0.04 && (
        <ellipse
          cx={0}
          cy={20}
          rx={halfW * 1.18}
          ry={34}
          fill="url(#windowGroundSpill)"
          opacity={effectiveWin * 0.55}
        />
      )}

      {/* Chimney */}
      {spec.hasChimney && (
        <g>
          <rect
            x={halfW - 36}
            y={-spec.h - 84}
            width={22}
            height={60}
            rx={2}
            fill="#7a685c"
            stroke="#463932"
            strokeWidth={2}
          />
          <rect x={halfW - 40} y={-spec.h - 88} width={30} height={8} rx={2} fill="#5e4e44" />
        </g>
      )}

      {/* Main wall extending 10px into terrain plinth so it NEVER floats */}
      <rect
        x={-halfW}
        y={-spec.h}
        width={spec.w}
        height={spec.h + 10}
        rx={3}
        fill={spec.wallColor}
        stroke="#4a3a2c"
        strokeWidth={2}
      />

      {/* Stone foundation base */}
      <rect
        x={-halfW - 2}
        y={-12}
        width={spec.w + 4}
        height={22}
        rx={2}
        fill="#6b6869"
        stroke="#3e3c40"
        strokeWidth={1.6}
      />

      {/* Timber framing beams */}
      <rect x={-halfW} y={-spec.h} width={9} height={spec.h} fill={spec.trimColor} />
      <rect x={halfW - 9} y={-spec.h} width={9} height={spec.h} fill={spec.trimColor} />
      <rect x={-halfW} y={-spec.h + 26} width={spec.w} height={7} fill={spec.trimColor} />

      {/* Wooden arched door */}
      <path
        d={`M ${doorX} 8 L ${doorX} -52 C ${doorX} -64, ${doorX + 32} -64, ${
          doorX + 32
        } -52 L ${doorX + 32} 8 Z`}
        fill="#593b27"
        stroke="#382316"
        strokeWidth={2}
      />
      <circle cx={doorX + 25} cy={-24} r={2.3} fill="#c49a4c" />

      {/* Roof geometry by style */}
      {spec.roof === "thatch" && (
        <g>
          <path
            d={`M ${-halfW - 24} ${-spec.h + 8} Q 0 ${-spec.h - 94}, ${halfW + 24} ${
              -spec.h + 8
            } L ${halfW + 12} ${-spec.h + 20} Q 0 ${-spec.h - 4}, ${-halfW - 12} ${
              -spec.h + 20
            } Z`}
            fill={spec.roofColor}
            stroke={spec.roofShade}
            strokeWidth={2.4}
          />
          {/* Straw texture lines */}
          <path
            d={`M ${-halfW + 4} ${-spec.h + 4} Q 0 ${-spec.h - 72}, ${halfW - 4} ${
              -spec.h + 4
            }`}
            fill="none"
            stroke={spec.roofShade}
            strokeWidth={2}
            opacity={0.45}
          />
        </g>
      )}

      {spec.roof === "tile-gable" && (
        <g>
          <polygon
            points={`${-halfW - 22},${-spec.h + 8} 0,${-spec.h - 78} ${halfW + 22},${
              -spec.h + 8
            }`}
            fill={spec.roofColor}
            stroke={spec.roofShade}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          {/* Subtle tile courses */}
          <line
            x1={-halfW * 0.72}
            y1={-spec.h - 18}
            x2={halfW * 0.72}
            y2={-spec.h - 18}
            stroke={spec.roofShade}
            strokeWidth={2}
            opacity={0.45}
          />
          <line
            x1={-halfW * 0.42}
            y1={-spec.h - 42}
            x2={halfW * 0.42}
            y2={-spec.h - 42}
            stroke={spec.roofShade}
            strokeWidth={2}
            opacity={0.45}
          />
        </g>
      )}

      {spec.roof === "slate-steep" && (
        <g>
          <polygon
            points={`${-halfW - 18},${-spec.h + 6} 0,${-spec.h - 98} ${halfW + 18},${
              -spec.h + 6
            }`}
            fill={spec.roofColor}
            stroke={spec.roofShade}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          {/* Gable triangle wall inset */}
          <polygon
            points={`${-halfW + 22},${-spec.h + 4} 0,${-spec.h - 68} ${halfW - 22},${
              -spec.h + 4
            }`}
            fill={spec.wallColor}
            stroke={spec.trimColor}
            strokeWidth={2.4}
          />
        </g>
      )}

      {/* Deep night shading overlay across wall & roof (lifts as valley illuminates) */}
      <g opacity={shadeAmt}>
        <rect x={-halfW - 2} y={-spec.h} width={spec.w + 4} height={spec.h + 10} fill="#0b1029" />
        <polygon
          points={`${-halfW - 26},${-spec.h + 20} 0,${-spec.h - 102} ${halfW + 26},${
            -spec.h + 20
          }`}
          fill="#090e26"
        />
      </g>

      {/* Warm golden moonlight / valley bounce rim along roof edge as village lights up */}
      {valleyGlow > 0.08 && (
        <path
          d={
            spec.roof === "thatch"
              ? `M ${-halfW - 18} ${-spec.h + 6} Q 0 ${-spec.h - 92}, ${halfW + 18} ${
                  -spec.h + 6
                }`
              : `M ${-halfW - 18} ${-spec.h + 6} L 0 ${
                  spec.roof === "slate-steep" ? -spec.h - 96 : -spec.h - 76
                } L ${halfW + 18} ${-spec.h + 6}`
          }
          fill="none"
          stroke="#ffd470"
          strokeWidth={3.2}
          strokeLinecap="round"
          opacity={valleyGlow * 0.65}
        />
      )}

      {/* Windows rendered ABOVE night shade so they shine brilliantly when lit */}
      {windows.map((w, idx) => (
        <g key={idx}>
          {/* Outer warm glow halo when window is lit */}
          {effectiveWin > 0.02 && (
            <circle
              cx={w.x + w.w / 2}
              cy={w.y + w.h / 2}
              r={46}
              fill="url(#windowGlowHalo)"
              opacity={effectiveWin * 0.72}
            />
          )}
          {/* Dark unlit pane base */}
          <rect
            x={w.x}
            y={w.y}
            width={w.w}
            height={w.h}
            rx={3}
            fill="#14182b"
            stroke="#3a291e"
            strokeWidth={2.6}
          />
          {/* Warm gradient glowing window interior */}
          {effectiveWin > 0.01 && (
            <rect
              x={w.x + 1}
              y={w.y + 1}
              width={w.w - 2}
              height={w.h - 2}
              rx={2}
              fill="url(#windowWarmGrad)"
              opacity={effectiveWin}
            />
          )}
          {/* Window mullions (crossbars) */}
          <line
            x1={w.x + w.w / 2}
            y1={w.y}
            x2={w.x + w.w / 2}
            y2={w.y + w.h}
            stroke="#422c1f"
            strokeWidth={2.2}
          />
          <line
            x1={w.x}
            y1={w.y + w.h / 2}
            x2={w.x + w.w}
            y2={w.y + w.h / 2}
            stroke="#422c1f"
            strokeWidth={2.2}
          />
          {/* Sill */}
          <rect
            x={w.x - 3}
            y={w.y + w.h - 1}
            width={w.w + 6}
            height={4.5}
            rx={1.5}
            fill="#4e3727"
          />
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Dark-Leaved Valley Tree with Golden Rim Light when Valley Illuminates
// ---------------------------------------------------------------------------

const NightTree: React.FC<{
  readonly spec: TreeSpec;
  readonly valleyGlow: number;
}> = ({ spec, valleyGlow }) => {
  const y = roadYAt(spec.x) - 18;
  const leafDark = lerpColor("#0e1824", "#1b332f", valleyGlow * 0.85);
  const leafMid = lerpColor("#152433", "#274739", valleyGlow * 0.85);
  const trunkCol = lerpColor("#231c1e", "#4e392b", valleyGlow * 0.75);

  return (
    <g transform={`translate(${spec.x}, ${y}) scale(${spec.scale})`}>
      <ellipse cx={0} cy={6} rx={34} ry={9} fill="rgba(6, 9, 22, 0.45)" />
      <rect x={-10} y={-95} width={20} height={102} rx={5} fill={trunkCol} />

      {spec.kind === "round" ? (
        <g>
          <circle cx={-34} cy={-114} r={42} fill={leafDark} />
          <circle cx={34} cy={-110} r={40} fill={leafDark} />
          <circle cx={0} cy={-148} r={52} fill={leafMid} />
          {/* Golden rim highlights along canopy edges as valley lights up */}
          {valleyGlow > 0.06 && (
            <g opacity={valleyGlow * 0.85}>
              <path
                d="M -66 -122 A 42 42 0 0 1 -28 -154"
                fill="none"
                stroke="#ffcf63"
                strokeWidth={3.2}
                strokeLinecap="round"
              />
              <path
                d="M -32 -186 A 52 52 0 0 1 42 -176"
                fill="none"
                stroke="#ffe184"
                strokeWidth={3.6}
                strokeLinecap="round"
              />
              <path
                d="M 44 -144 A 40 40 0 0 1 68 -96"
                fill="none"
                stroke="#f5ad42"
                strokeWidth={3.2}
                strokeLinecap="round"
              />
              {/* Warm upward bounce glow under canopy */}
              <ellipse
                cx={0}
                cy={-96}
                rx={44}
                ry={18}
                fill="#ffbe4a"
                opacity={valleyGlow * 0.22}
              />
            </g>
          )}
        </g>
      ) : (
        <g>
          <polygon points="-56,-70 0,-168 56,-70" fill={leafDark} />
          <polygon points="-46,-116 0,-206 46,-116" fill={leafMid} />
          <polygon points="-32,-158 0,-234 32,-158" fill={leafMid} />
          {valleyGlow > 0.06 && (
            <g opacity={valleyGlow * 0.82} stroke="#ffd66e" strokeWidth={2.8} fill="none" strokeLinecap="round">
              <path d="M -52 -72 L -14 -142" />
              <path d="M 52 -72 L 16 -138" />
              <path d="M -42 -118 L -8 -190" />
              <path d="M 42 -118 L 10 -186" />
              <path d="M -28 -160 L 0 -232 L 28 -160" />
            </g>
          )}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Main Composition: ApiKecil (Episode 6 — 39s, 1170 frames, 720x1280)
// ---------------------------------------------------------------------------

export const ApiKecil: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  // =========================================================================
  // 1. CONTINUOUS 6-SCENE CAMERA CHOREOGRAPHY (NO HARD CUTS)
  //    S1 (0-6.2):    Dolly-in perlahan
  //    S2 (6.2-12.4): Arc/orbit CCW around C01 + Neighbor #1 candles
  //    S3 (12.4-18.6): Lateral tracking left->right house to house
  //    S4 (18.6-25.2): Crane down from rooftops/hills to golden road
  //    S5 (25.2-32.0): Dolly zoom in (Vertigo differential scale) to C01 & flame
  //    S6 (32.0-39.0): Pull-back + crane up to wide golden valley panorama (hold)
  // =========================================================================

  const camZoom = sampleTrack(t, [
    [0.0, 0.85], // S1 start: wide-medium dark valley
    [6.2, 1.32], // S1 end: slow dolly-in onto C01's lone candle
    [9.3, 1.46], // S2 mid: CCW orbit apex around two candles
    [12.4, 1.18], // S2 end: smooth handoff into lateral track
    [15.6, 1.1], // S3 mid: lateral tracking along valley road
    [17.6, 1.04], // S3 late
    [19.5, 0.78], // S4 top: wide high vantage over rooftops & hills
    [25.2, 1.06], // S4 bottom: craned down to central golden road
    [31.2, 1.92], // S5 peak: tight dolly zoom onto C01 & bright flame
    [32.0, 1.9], // S5 hold edge
    [36.8, 0.56], // S6 panorama: wide pull-back showing all 8 glowing houses
    [39.0, 0.545], // S6 gentle hold to end
  ]);

  const camX = sampleTrack(t, [
    [0.0, -38], // S1 centered near C01 (x=310)
    [6.2, -35],
    [9.3, -20], // S2 midpoint between C01 & Neighbor #1
    [12.4, 68], // S2->S3 launch right
    [13.9, 325], // S3 House 2 stop
    [15.6, 755], // S3 House 3/4 stop
    [17.3, 1080], // S3 House 5 stop
    [18.6, 1030], // S3->S4 lift over eastern rooftops
    [19.6, 690], // S4 high vantage sweeping over central rooftops
    [25.2, 636], // S4 bottom centered on C01 at valley center (x=720)
    [31.2, 1190], // S5 dolly-zoom framing C01 + candle cleanly
    [32.0, 1178],
    [36.8, 336], // S6 centered on entire 8-house valley (x=720)
    [39.0, 336],
  ]);

  const camY = sampleTrack(t, [
    [0.0, 103], // S1 start
    [6.2, 271], // S1 dolly-in eye level
    [8.2, 304], // S2 CCW arc dips slightly then rises
    [10.8, 258],
    [12.4, 220], // S3 steady tracking level
    [17.4, 198],
    [19.5, -185], // S4 high rooftop/hilltop crane start
    [22.4, 15], // S4 mid crane-down
    [25.2, 210], // S4 road level arrival
    [31.2, 457], // S5 intimate close-up height (face safely ~573px)
    [32.0, 452],
    [36.8, -230], // S6 crane UP to grand starry night + golden valley
    [39.0, -242], // S6 serene hold
  ]);

  // Dolly-zoom Vertigo divergence (peaks in Scene 5: L3 zooms IN while L2 pulls/stays wide!)
  const vertigo =
    smoothstep(25.2, 30.8, t) * (1 - smoothstep(32.0, 35.6, t));

  // CCW Orbital parallax sweep in Scene 2 (6.2s - 12.4s)
  const orbitPhase = interpolate(t, [6.2, 12.4], [0, Math.PI * 2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });
  const orbitEnvelope =
    smoothstep(6.2, 7.2, t) * (1 - smoothstep(11.4, 12.4, t));
  const orbitShift = Math.sin(orbitPhase) * orbitEnvelope;

  // =========================================================================
  // 2. GLOBAL ILLUMINATION, BOKEH & ATMOSPHERE TRACKS
  // =========================================================================

  // Global valley golden warmth (0 = pitch dark S1 -> rises gently in S2-S3 -> blooms golden in S4-S6)
  const valleyGlow = sampleTrack(t, [
    [0.0, 0.0],
    [6.2, 0.03],
    [12.4, 0.09],
    [18.6, 0.24],
    [21.5, 0.56],
    [25.2, 0.88],
    [32.0, 0.96],
    [39.0, 1.0],
  ]);

  // Golden bokeh intensity behind C01 during Scene 5 dolly zoom
  const bokehAmt =
    smoothstep(25.4, 28.4, t) * (1 - smoothstep(31.8, 34.4, t));

  // Sky gradient shifts subtly from cold deep midnight indigo to warm starry golden-horizon night
  const skyTop = lerpColor("#050819", "#0a102b", valleyGlow * 0.7);
  const skyMid = lerpColor("#0e1636", "#1b244d", valleyGlow * 0.85);
  const skyBot = lerpColor("#1a2248", "#5b443e", valleyGlow);

  // Far hill silhouettes warm up gently with valley glow
  const hillBackCol = lerpColor("#0b1024", "#1b223d", valleyGlow);
  const hillMidCol = lerpColor("#0f172b", "#262b3f", valleyGlow);
  const valleyGroundCol = lerpColor("#0d1522", "#2b2929", valleyGlow);
  const roadCol = lerpColor("#181e2c", "#5e4d3c", valleyGlow);
  const roadHiCol = lerpColor("#232938", "#8f714c", valleyGlow);

  // =========================================================================
  // 3. C01 (SI SYAL MERAH) STATE
  // =========================================================================

  const c01X = sampleTrack(t, C01_X_KEYS);
  const c01XPrev = sampleTrack(t - 0.06, C01_X_KEYS);
  const c01Vx = (c01X - c01XPrev) / 0.06;
  const c01WalkAct = clamp(Math.abs(c01Vx) / 88, 0, 1);
  const c01Y = roadYAt(c01X) + 8;

  // Facing: right (+1) during S1-S3, left (-1) walking back to center in S4, right (+1) in S5-S6
  const c01Facing: 1 | -1 = t >= 20.1 && t < 24.35 ? -1 : 1;

  // C01's candle ignites at 0.55..1.35s and NEVER shrinks afterward!
  const c01CandleLit = smoothstep(0.55, 1.35, t);
  const c01CandleFlare =
    ignitionFlare(t, 0.78) +
    ignitionFlare(t, 9.45) * 0.55 +
    ignitionFlare(t, 13.95) * 0.4 +
    ignitionFlare(t, 15.65) * 0.4 +
    ignitionFlare(t, 17.35) * 0.4;

  // Leaning slightly forward when sharing his flame
  const c01Lean = Math.max(
    smoothstep(8.2, 8.95, t) * (1 - smoothstep(9.65, 10.4, t)),
    smoothstep(13.5, 13.85, t) * (1 - smoothstep(14.1, 14.4, t)),
    smoothstep(15.2, 15.55, t) * (1 - smoothstep(15.8, 16.1, t)),
    smoothstep(16.9, 17.25, t) * (1 - smoothstep(17.5, 17.8, t))
  );

  // Raising candle gently in S1 (proudly presenting light) & S6 (lifting flame in center of glowing valley)
  const c01ArmRaise = sampleTrack(t, [
    [0.0, 0.0],
    [1.6, 0.12],
    [5.8, 0.52],
    [7.2, 0.25],
    [12.4, 0.2],
    [25.2, 0.25],
    [28.8, 0.36],
    [33.0, 0.48],
    [36.2, 0.88],
    [39.0, 0.9],
  ]);

  const c01Smile = sampleTrack(t, [
    [0.0, 0.2],
    [2.5, 0.5],
    [9.8, 0.92],
    [12.4, 0.75],
    [25.2, 0.85],
    [39.0, 1.0],
  ]);

  const windStrength = 0.24 + valleyGlow * 0.22 + smoothstep(32.0, 36.5, t) * 0.28;

  // =========================================================================
  // 4. 5-LAYER 2.5D PARALLAX & DIFFERENTIAL DOLLY-ZOOM TRANSFORMS
  // =========================================================================

  const dz = camZoom - 1.0;

  // L1: Far night sky (parallax 0.15, light blur 1.2px)
  const sc1 = clamp(1.04 + dz * 0.14 - vertigo * 0.1, 0.94, 1.22);
  const tx1 = -camX * 0.15 - orbitShift * 78;
  const ty1 = -camY * 0.15;

  // L2: Far hills + distant village (parallax 0.35, blur 1.0px -> softens to 3.4px during S5 bokeh!)
  const sc2 = clamp(1.02 + dz * 0.42 - vertigo * 0.46, 0.78, 1.32);
  const tx2 = -camX * 0.35 - orbitShift * 48;
  const ty2 = -camY * 0.35;
  const blur2 = 1.0 + bokehAmt * 2.6;

  // L3: Main sharp valley scene (parallax 0.60, blur 0)
  const sc3 = camZoom;
  const tx3 = -camX * 0.6;
  const ty3 = -camY * 0.6;

  // L4: Mid-near roadside fences, shrubs, street lanterns (parallax 1.0, crisp/0.25px)
  const sc4 = clamp(1.0 + dz * 1.08 + vertigo * 0.18, 0.62, 2.35);
  const tx4 = -camX * 1.0 + orbitShift * 72;
  const ty4 = -camY * 1.0;

  // L5: Blurred foreground grass & framing corner twigs (parallax 1.5 horiz, 0.55 vert, blur 3.5px)
  const sc5 = clamp(1.02 + dz * 0.82 + vertigo * 0.38, 0.68, 2.45);
  const tx5 = -camX * 1.5 + orbitShift * 135;
  const ty5 = -camY * 0.55;

  const makeLayerStyle = (
    tx: number,
    ty: number,
    sc: number,
    blurPx: number
  ): React.CSSProperties => ({
    transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(
      4
    )})`,
    transformOrigin: `${CX}px ${CY}px`,
    filter: blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
    willChange: "transform",
  });

  // =========================================================================
  // RENDER 5-LAYER CONTINUOUS VECTOR WORLD (SILENT, ZERO TEXT)
  // =========================================================================

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#060919",
        overflow: "hidden",
      }}
    >
      {/* ================================================================= */}
      {/* L1: FAR NIGHT SKY (indigo gradient, twinkling stars, crescent moon) */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx1, ty1, sc1, 1.2)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="l1SkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="58%" stopColor={skyMid} />
              <stop offset="100%" stopColor={skyBot} />
            </linearGradient>
            <radialGradient id="l1MoonHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.46" />
              <stop offset="45%" stopColor="#a9bfff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#5d78c4" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="l1HorizonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffbe55" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#d97c38" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#4a2b3f" stopOpacity="0" />
            </radialGradient>
            <mask id="l1CrescentMask">
              <rect x={-100} y={-100} width={200} height={200} fill="#ffffff" />
              <circle cx={15} cy={-8} r={34} fill="#000000" />
            </mask>
          </defs>

          {/* Oversized sky backdrop covering all pan/crane ranges */}
          <rect x={-900} y={-900} width={2800} height={3100} fill="url(#l1SkyGrad)" />

          {/* Warm golden horizon glow rising from the illuminated valley */}
          {valleyGlow > 0.04 && (
            <ellipse
              cx={480}
              cy={760}
              rx={780}
              ry={310}
              fill="url(#l1HorizonGlow)"
              opacity={valleyGlow * 0.92}
            />
          )}

          {/* Deterministic twinkling stars */}
          {STARS.map((st, idx) => {
            const twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * st.freq + st.ph));
            return (
              <circle
                key={idx}
                cx={st.x}
                cy={st.y}
                r={st.r}
                fill={st.tint}
                opacity={twinkle * (0.72 + valleyGlow * 0.25)}
              />
            );
          })}

          {/* Soft wispy night clouds */}
          <g opacity={0.18}>
            <ellipse cx={110 + t * 2.2} cy={290} rx={170} ry={22} fill="#6d7fb5" />
            <ellipse cx={580 - t * 1.6} cy={220} rx={195} ry={24} fill="#5e72ad" />
            <ellipse cx={910 + t * 1.9} cy={340} rx={155} ry={19} fill="#687bb0" />
          </g>

          {/* Luminous crescent moon */}
          <g transform="translate(565, 195)">
            <circle cx={0} cy={0} r={148} fill="url(#l1MoonHalo)" />
            <circle cx={0} cy={0} r={36} fill="#fff6d1" mask="url(#l1CrescentMask)" />
          </g>
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L2: FAR HILLS + DISTANT VILLAGE (parallax 0.35, blur 1.0 -> 3.6px) */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx2, ty2, sc2, blur2)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <radialGradient id="l2DistantWinGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe58a" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#ffae38" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#ff881a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="l2BokehGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff3bd" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#ffc857" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#ff9e2c" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Back mountain silhouette ridge */}
          <path
            d="M -1200 620 Q -760 475, -360 565 Q 60 645, 420 515 Q 790 400, 1180 545 Q 1580 650, 2040 495 Q 2420 430, 2900 600 L 2900 2200 L -1200 2200 Z"
            fill={hillBackCol}
          />

          {/* Subtle golden mist rim along distant ridge when valley glows */}
          {valleyGlow > 0.1 && (
            <path
              d="M -1200 620 Q -760 475, -360 565 Q 60 645, 420 515 Q 790 400, 1180 545 Q 1580 650, 2040 495"
              fill="none"
              stroke="#e8b366"
              strokeWidth={3}
              opacity={valleyGlow * 0.28}
            />
          )}

          {/* Closer rolling valley hillside */}
          <path
            d="M -1200 720 Q -680 595, -180 662 Q 280 715, 680 622 Q 1120 565, 1560 668 Q 2040 725, 2900 630 L 2900 2200 L -1200 2200 Z"
            fill={hillMidCol}
          />

          {/* Distant pine silhouettes along hillside */}
          {DISTANT_TREES.map((tr, i) => (
            <g key={i} transform={`translate(${tr.x}, ${tr.y}) scale(${tr.s})`}>
              <polygon points="-20,16 0,-44 20,16" fill={lerpColor("#090f1f", "#182438", valleyGlow)} />
            </g>
          ))}

          {/* Distant tiny village huts whose windows light up in Act 4-6 */}
          {DISTANT_HUTS.map((hut, idx) => {
            const hLit = smoothstep(hut.litAt, hut.litAt + 1.0, t);
            return (
              <g key={idx} transform={`translate(${hut.x}, ${hut.y}) scale(${hut.s})`}>
                <rect x={-34} y={-44} width={68} height={48} fill={lerpColor("#10172b", "#2a2b3d", valleyGlow)} />
                {hut.roofType === "thatch" ? (
                  <path
                    d="M -46 -40 Q 0 -86, 46 -40 Z"
                    fill={lerpColor("#141b30", "#3a3238", valleyGlow)}
                  />
                ) : (
                  <polygon
                    points="-46,-40 0,-82 46,-40"
                    fill={lerpColor("#141b30", "#3d2f36", valleyGlow)}
                  />
                )}
                {/* Tiny glowing window */}
                <rect
                  x={-8}
                  y={-28}
                  width={16}
                  height={15}
                  rx={2}
                  fill={hLit > 0.02 ? "#ffd66b" : "#0b1021"}
                  opacity={hLit > 0.02 ? hLit : 0.8}
                />
                {hLit > 0.05 && (
                  <circle cx={0} cy={-20} r={34} fill="url(#l2DistantWinGlow)" opacity={hLit * 0.72} />
                )}
              </g>
            );
          })}

          {/* Warm golden bokeh orbs blooming in Scene 5 dolly zoom */}
          {bokehAmt > 0.02 && (
            <g opacity={bokehAmt}>
              {BOKEH_ORBS.map((orb, idx) => {
                const driftY = Math.sin(t * 0.85 + orb.ph) * 10;
                const driftX = Math.cos(t * 0.65 + orb.ph) * 8;
                const pulse = 0.85 + 0.15 * Math.sin(t * 2.4 + orb.ph);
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
      {/* L3: MAIN SHARP VALLEY SCENE (parallax 0.60, blur 0)               */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx3, ty3, sc3, 0)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <radialGradient id="candleOuterHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffcf5e" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#ff9429" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#ff6a00" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="candleInnerHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbe0" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#ffd15c" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ff9824" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="flameOuterGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ff6d14" />
              <stop offset="55%" stopColor="#ff9f24" />
              <stop offset="100%" stopColor="#ffe159" />
            </linearGradient>
            <linearGradient id="flameCoreGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ffea85" />
              <stop offset="55%" stopColor="#fffbe0" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
            <radialGradient id="groundLightPool" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffd66e" stopOpacity="0.95" />
              <stop offset="52%" stopColor="#f59e33" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#c45c14" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="faceCandleWarmth" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe58f" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#ffae42" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#ff8822" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="windowWarmGrad" cx="50%" cy="48%" r="60%">
              <stop offset="0%" stopColor="#fffbe0" />
              <stop offset="52%" stopColor="#ffd35e" />
              <stop offset="100%" stopColor="#e88724" />
            </radialGradient>
            <radialGradient id="windowGlowHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffda75" stopOpacity="0.78" />
              <stop offset="55%" stopColor="#f59a2d" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#e86f15" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="windowGroundSpill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffca57" stopOpacity="0.68" />
              <stop offset="60%" stopColor="#e08426" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#9e4c14" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="l3GoldenValleyAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffcf63" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#f29b38" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#b05218" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="l3BokehSoft" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff4bd" stopOpacity="0.72" />
              <stop offset="65%" stopColor="#ffc54d" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#ff9926" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Back meadow slope behind the houses (extends deep downward, zero gaps) */}
          <path
            d="M -1100 845 Q -420 795, 220 828 Q 760 855, 1340 818 Q 1920 792, 2650 845 L 2650 2300 L -1100 2300 Z"
            fill={valleyGroundCol}
          />

          {/* Winding valley road */}
          <path
            d={`M -1100 ${roadYAt(-1100) - 24}
                Q -520 ${roadYAt(-520) - 24}, 60 ${roadYAt(60) - 24}
                Q 560 ${roadYAt(560) - 24}, 1060 ${roadYAt(1060) - 24}
                Q 1620 ${roadYAt(1620) - 24}, 2550 ${roadYAt(2550) - 24}
                L 2550 ${roadYAt(2550) + 74}
                Q 1620 ${roadYAt(1620) + 74}, 1060 ${roadYAt(1060) + 74}
                Q 560 ${roadYAt(560) + 74}, 60 ${roadYAt(60) + 74}
                Q -520 ${roadYAt(-520) + 74}, -1100 ${roadYAt(-1100) + 74} Z`}
            fill={roadCol}
          />
          {/* Subtle lighter path center ribbon */}
          <path
            d={`M -1000 ${roadYAt(-1000) + 16}
                Q -420 ${roadYAt(-420) + 16}, 160 ${roadYAt(160) + 16}
                Q 660 ${roadYAt(660) + 16}, 1160 ${roadYAt(1160) + 16}
                Q 1720 ${roadYAt(1720) + 16}, 2500 ${roadYAt(2500) + 16}`}
            fill="none"
            stroke={roadHiCol}
            strokeWidth={28}
            strokeLinecap="round"
            opacity={0.48}
          />

          {/* Golden road & village ambient aura as valley brightens */}
          {valleyGlow > 0.08 && (
            <ellipse
              cx={720}
              cy={875}
              rx={880}
              ry={260}
              fill="url(#l3GoldenValleyAura)"
              opacity={valleyGlow}
            />
          )}

          {/* Dark-leaved valley trees (with golden rim highlights when bright) */}
          {VALLEY_TREES.map((tr, idx) => (
            <NightTree key={idx} spec={tr} valleyGlow={valleyGlow} />
          ))}

          {/* Row of 8 main valley houses (+ 2 flanking edge houses) */}
          {HOUSES.map((house) => {
            const distToC01 = Math.abs(house.x - c01X);
            const localLight = c01CandleLit * Math.exp(-(distToC01 * distToC01) / (155 * 155));
            return (
              <ValleyHouse
                key={house.id}
                spec={house}
                t={t}
                valleyGlow={valleyGlow}
                localCandleLight={localLight}
              />
            );
          })}

          {/* Supporting villagers (diverse colors, NO red scarf, holding candles) */}
          {VILLAGERS.map((v) => (
            <VillagerFigure key={v.id} spec={v} t={t} valleyGlow={valleyGlow} />
          ))}

          {/* Soft golden bokeh veil behind C01 during Scene 5 close-up */}
          {bokehAmt > 0.03 && (
            <g opacity={bokehAmt * 0.72}>
              {BOKEH_ORBS.slice(0, 14).map((orb, idx) => {
                const bx = 540 + (orb.x - 420) * 0.62 + Math.sin(t * 0.7 + orb.ph) * 8;
                const by = 605 + (orb.y - 520) * 0.68 + Math.cos(t * 0.9 + orb.ph) * 6;
                return (
                  <circle
                    key={idx}
                    cx={bx}
                    cy={by}
                    r={orb.r * 0.68}
                    fill="url(#l3BokehSoft)"
                    opacity={orb.op * 0.9}
                  />
                );
              })}
            </g>
          )}

          {/* Main Character C01: Si Syal Merah (always crisp on top of L3) */}
          <RedScarfChild
            x={c01X}
            y={c01Y}
            scale={0.68}
            t={t}
            facing={c01Facing}
            walkActivity={c01WalkAct}
            windStrength={windStrength}
            candleLit={c01CandleLit}
            candleFlare={c01CandleFlare}
            armRaise={c01ArmRaise}
            leanForward={c01Lean}
            smileLevel={c01Smile}
            warmGlow={valleyGlow}
          />
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L4: MID-NEAR ELEMENTS (parallax 1.0): fences, shrubs, lanterns,    */}
      {/*     roadside stones, drifting golden fireflies & dust              */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx4, ty4, sc4, 0.25)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          <defs>
            <radialGradient id="l4LanternHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe482" stopOpacity="0.88" />
              <stop offset="48%" stopColor="#ff9d2e" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#ff6f00" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="l4FireflyGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbe0" stopOpacity="0.96" />
              <stop offset="48%" stopColor="#ffd159" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#ff991a" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Wooden roadside fences */}
          {FENCE_POST_GROUPS.map((grp, gIdx) => {
            const fenceY = 1046;
            const postGap = 62;
            const totalW = (grp.posts - 1) * postGap;
            const woodFill = lerpColor("#231c24", "#5b412e", valleyGlow * 0.85);
            const woodRim = lerpColor("#2e2630", "#c9944e", valleyGlow * 0.72);
            return (
              <g key={gIdx} transform={`translate(${grp.x}, ${fenceY})`}>
                {/* Horizontal rails */}
                <rect x={-6} y={-46} width={totalW + 12} height={7} rx={2} fill={woodFill} />
                <rect x={-6} y={-24} width={totalW + 12} height={7} rx={2} fill={woodFill} />
                {valleyGlow > 0.12 && (
                  <line
                    x1={-4}
                    y1={-46}
                    x2={totalW + 4}
                    y2={-46}
                    stroke={woodRim}
                    strokeWidth={1.6}
                    opacity={valleyGlow * 0.65}
                  />
                )}
                {/* Vertical posts */}
                {Array.from({ length: grp.posts }, (_, pIdx) => (
                  <rect
                    key={pIdx}
                    x={pIdx * postGap - 5}
                    y={-58}
                    width={10}
                    height={66}
                    rx={2.5}
                    fill={woodFill}
                    stroke="#14111a"
                    strokeWidth={1.2}
                  />
                ))}
              </g>
            );
          })}

          {/* Roadside shrubs/bushes with warm golden rim light */}
          {L4_BUSHES.map((b, idx) => {
            const bushDark = lerpColor("#0c1522", "#1b302a", valleyGlow * 0.85);
            const bushMid = lerpColor("#121e2e", "#264034", valleyGlow * 0.85);
            return (
              <g key={idx} transform={`translate(${b.x}, 1054) scale(${b.s * b.flip}, ${b.s})`}>
                <ellipse cx={0} cy={4} rx={48} ry={10} fill="rgba(5, 8, 20, 0.45)" />
                <circle cx={-26} cy={-16} r={25} fill={bushDark} />
                <circle cx={24} cy={-14} r={23} fill={bushDark} />
                <circle cx={0} cy={-26} r={30} fill={bushMid} />
                {valleyGlow > 0.1 && (
                  <path
                    d="M -22 -48 A 30 30 0 0 1 24 -42"
                    fill="none"
                    stroke="#ffd46b"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    opacity={valleyGlow * 0.65}
                  />
                )}
              </g>
            );
          })}

          {/* Roadside stones */}
          {L4_STONES.map((st, idx) => (
            <g
              key={idx}
              transform={`translate(${st.x}, ${1062 + st.yOff}) rotate(${st.rot})`}
            >
              <ellipse
                cx={0}
                cy={0}
                rx={st.rx}
                ry={st.ry}
                fill={lerpColor("#1a2030", "#4d4a4c", valleyGlow * 0.8)}
                stroke="#0f1320"
                strokeWidth={1.2}
              />
              {valleyGlow > 0.15 && (
                <path
                  d={`M ${-st.rx * 0.65} ${-st.ry * 0.4} Q 0 ${-st.ry * 1.05}, ${st.rx * 0.6} ${
                    -st.ry * 0.4
                  }`}
                  fill="none"
                  stroke="#e8ba6b"
                  strokeWidth={1.6}
                  opacity={valleyGlow * 0.48}
                />
              )}
            </g>
          ))}

          {/* Wooden street lanterns (dark in S1-S3, glowing warmly in S4-S6) */}
          {STREET_LANTERNS.map((lan, idx) => {
            const lit = smoothstep(lan.litAt, lan.litAt + 0.75, t);
            const flicker = 0.93 + 0.07 * Math.sin(t * 10.6 + idx * 2.5);
            const postCol = lerpColor("#1c1a24", "#473527", valleyGlow * 0.85);
            return (
              <g key={idx} transform={`translate(${lan.x}, 1046)`}>
                {/* Post */}
                <rect x={-5} y={-152} width={10} height={158} rx={3} fill={postCol} />
                {/* Curved arm */}
                <path
                  d="M 2 -142 Q 26 -156, 36 -136"
                  fill="none"
                  stroke={postCol}
                  strokeWidth={5.5}
                  strokeLinecap="round"
                />
                {/* Hanging lantern housing */}
                <g transform="translate(36, -126)">
                  {lit > 0.02 && (
                    <circle
                      cx={0}
                      cy={12}
                      r={74 * flicker}
                      fill="url(#l4LanternHalo)"
                      opacity={lit * 0.82}
                    />
                  )}
                  <polygon points="-11,0 11,0 0,-10" fill="#27222b" />
                  <rect
                    x={-9}
                    y={0}
                    width={18}
                    height={22}
                    rx={3}
                    fill={lit > 0.02 ? "#ffd86e" : "#151929"}
                    stroke="#2a232e"
                    strokeWidth={2.2}
                    opacity={lit > 0.02 ? 0.35 + lit * 0.65 : 0.95}
                  />
                  {lit > 0.1 && (
                    <>
                      <ellipse cx={0} cy={12} rx={4.5 * flicker} ry={7 * flicker} fill="#ff9624" opacity={lit} />
                      <ellipse cx={0} cy={12} rx={2.2 * flicker} ry={4 * flicker} fill="#fffce3" opacity={lit} />
                    </>
                  )}
                  <rect x={-10} y={22} width={20} height={4} rx={1.5} fill="#27222b" />
                </g>
              </g>
            );
          })}

          {/* Drifting golden fireflies & warm luminous dust motes */}
          {FIREFLIES.map((ff, idx) => {
            const age = t + ff.ph;
            const px = ff.x0 + ff.vx * t + Math.sin(age * 0.9) * 18;
            const py = ff.y0 + ((ff.vy * t) % 240) + Math.cos(age * 1.1) * 14;
            const blink = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * ff.freq + ff.ph));
            // Sparse subtle motes early, lush golden fireflies as the valley glows
            const activeGate = idx < 8 ? 0.28 + valleyGlow * 0.72 : valleyGlow;
            const op = activeGate * blink * 0.85;
            if (op < 0.03) return null;
            return (
              <g key={idx} transform={`translate(${px}, ${py})`} opacity={op}>
                <circle cx={0} cy={0} r={ff.r * 3.8} fill="url(#l4FireflyGlow)" />
                <circle cx={0} cy={0} r={ff.r * 0.85} fill={ff.tint} />
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* L5: FOREGROUND (parallax 1.5, blur 3.5px): blurred grass & twigs   */}
      {/* ================================================================= */}
      <AbsoluteFill style={makeLayerStyle(tx5, ty5, sc5, 3.5)}>
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          style={{ overflow: "visible" }}
        >
          {/* Deep dark foreground earth silhouette across bottom edge */}
          <rect
            x={-1800}
            y={1212}
            width={5800}
            height={800}
            fill={lerpColor("#050814", "#12151f", valleyGlow * 0.7)}
          />

          {/* Blurred swaying grass blades along bottom edge */}
          {FG_GRASS_CLUSTERS.map((cl, idx) => {
            const sway = Math.sin(t * 1.7 + idx * 0.9) * 9;
            const grassFill = lerpColor("#070d1c", "#192228", valleyGlow * 0.75);
            return (
              <g key={idx} transform={`translate(${cl.x}, 1226)`}>
                {Array.from({ length: cl.blades }, (_, bIdx) => {
                  const spread = (bIdx - (cl.blades - 1) / 2) * 20;
                  const bh = cl.h * (0.76 + (bIdx % 2) * 0.28);
                  const tipX = spread + cl.lean + sway;
                  return (
                    <path
                      key={bIdx}
                      d={`M ${spread - 9} 24 Q ${spread + tipX * 0.35} ${-bh * 0.5}, ${tipX} ${-bh} Q ${
                        spread + tipX * 0.55 + 9
                      } ${-bh * 0.45}, ${spread + 9} 24 Z`}
                      fill={grassFill}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Subtle blurred dark overhanging corner branches framing top corners */}
          <g fill="none" stroke={lerpColor("#060a17", "#141824", valleyGlow * 0.6)} strokeLinecap="round">
            {[-480, 480, 1460, 2420].map((bx, idx) => {
              const dir = idx % 2 === 0 ? 1 : -1;
              const sway = Math.sin(t * 1.3 + idx) * 6;
              return (
                <g key={idx} transform={`translate(${bx}, -135)`}>
                  <path
                    d={`M 0 0 Q ${dir * 110} ${48 + sway}, ${dir * 225} ${92 + sway * 1.3}`}
                    strokeWidth={14}
                  />
                  <path
                    d={`M ${dir * 92} ${40 + sway * 0.7} Q ${dir * 135} ${96 + sway}, ${dir * 165} ${
                      138 + sway * 1.2
                    }`}
                    strokeWidth={7}
                  />
                  {/* Soft blurred leaf clusters */}
                  <ellipse
                    cx={dir * 155}
                    cy={68 + sway}
                    rx={26}
                    ry={11}
                    transform={`rotate(${dir * 20} ${dir * 155} ${68 + sway})`}
                    fill={lerpColor("#080f1f", "#182429", valleyGlow * 0.7)}
                    stroke="none"
                  />
                  <ellipse
                    cx={dir * 212}
                    cy={92 + sway * 1.2}
                    rx={24}
                    ry={10}
                    transform={`rotate(${dir * 14} ${dir * 212} ${92 + sway * 1.2})`}
                    fill={lerpColor("#080f1f", "#182429", valleyGlow * 0.7)}
                    stroke="none"
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </AbsoluteFill>

      {/* ================================================================= */}
      {/* SUBTLE CINEMATIC VIGNETTE & WARM FINAL GLOW OVERLAY (NO TEXT)      */}
      {/* ================================================================= */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg width={SCENE_W} height={SCENE_H} viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}>
          <defs>
            <radialGradient id="edgeVignette" cx="50%" cy="48%" r="72%">
              <stop offset="56%" stopColor="#050816" stopOpacity="0" />
              <stop offset="100%" stopColor="#040714" stopOpacity={0.62 - valleyGlow * 0.28} />
            </radialGradient>
            <radialGradient id="goldenFinalKiss" cx="50%" cy="66%" r="62%">
              <stop offset="0%" stopColor="#ffd770" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x={0} y={0} width={SCENE_W} height={SCENE_H} fill="url(#edgeVignette)" />
          {valleyGlow > 0.15 && (
            <rect
              x={0}
              y={0}
              width={SCENE_W}
              height={SCENE_H}
              fill="url(#goldenFinalKiss)"
              opacity={valleyGlow}
            />
          )}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
