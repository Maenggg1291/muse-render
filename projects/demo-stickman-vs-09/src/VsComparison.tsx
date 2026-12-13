import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

export const FPS = 30;
export const TOTAL_FRAMES = 300;

const FONT_FAMILY = "'Arial Black', Arial, sans-serif";
const COLOR_BG = "#050508";
const COLOR_WHITE = "#F5F6FA";
const COLOR_WHITE_BACK = "#D0D4E0";
const COLOR_GRAY = "#7A7A82";
const COLOR_GRAY_BACK = "#606068";
const COLOR_RED = "#FF3B30";
const COLOR_GOLD = "#FFC93C";

const TRACK_X1 = 64;
const TRACK_X2 = 612;
const TRACK_WIDTH = TRACK_X2 - TRACK_X1;
const STAR_X = 652;
const LANE_YS = [350, 610, 870] as const;

type Keypoint = { t: number; d: number; v: number };

const BAKAT_KEYS: Keypoint[] = [
  { t: 0.0, d: 0, v: 6.0 },
  { t: 2.0, d: 34, v: 20.0 },
  { t: 3.5, d: 55, v: 9.333 },
  { t: 5.0, d: 62, v: 0.0 },
  { t: 10.0, d: 62, v: 0.0 },
];

const KERJA_KEYS: Keypoint[] = [
  { t: 0.0, d: 0, v: 6.5 },
  { t: 4.0, d: 40, v: 10.5 },
  { t: 8.0, d: 74, v: 5.5 },
  { t: 10.0, d: 82, v: 2.5 },
];

const KONSISTENSI_KEYS: Keypoint[] = [
  { t: 0.0, d: 0, v: 3.5 },
  { t: 2.0, d: 10, v: 7.5 },
  { t: 5.5, d: 52, v: 13.5 },
  { t: 9.2, d: 100, v: 11.0 },
  { t: 10.0, d: 100, v: 0.0 },
];

const clamp = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, val));

const smoothstep = (x: number) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const mixRgb = (
  a: [number, number, number],
  b: [number, number, number],
  t: number
) => {
  const u = clamp(t, 0, 1);
  const r = Math.round(lerp(a[0], b[0], u));
  const g = Math.round(lerp(a[1], b[1], u));
  const bl = Math.round(lerp(a[2], b[2], u));
  return `rgb(${r}, ${g}, ${bl})`;
};

const hash01 = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

const evalSpline = (keys: Keypoint[], t: number): { d: number; v: number } => {
  if (t <= keys[0].t) return { d: keys[0].d, v: keys[0].v };
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (t <= k1.t) {
      if (k0.d === k1.d && k0.v === 0 && k1.v === 0) {
        return { d: k1.d, v: 0 };
      }
      const dt = k1.t - k0.t;
      const u = (t - k0.t) / dt;
      const u2 = u * u;
      const u3 = u2 * u;
      const h00 = 2 * u3 - 3 * u2 + 1;
      const h10 = u3 - 2 * u2 + u;
      const h01 = -2 * u3 + 3 * u2;
      const h11 = u3 - u2;
      const d = h00 * k0.d + h10 * dt * k0.v + h01 * k1.d + h11 * dt * k1.v;

      const dh00 = (6 * u2 - 6 * u) / dt;
      const dh10 = 3 * u2 - 4 * u + 1;
      const dh01 = (-6 * u2 + 6 * u) / dt;
      const dh11 = 3 * u2 - 2 * u;
      const v = dh00 * k0.d + dh10 * k0.v + dh01 * k1.d + dh11 * k1.v;
      return { d, v: Math.max(0, v) };
    }
  }
  const last = keys[keys.length - 1];
  return { d: last.d, v: 0 };
};

const getKonsistensiMotion = (t: number) => {
  if (t >= 9.2) return { d: 100, v: 0 };
  return evalSpline(KONSISTENSI_KEYS, t);
};

const starPoints = (cx: number, cy: number, outerR: number, innerR: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(" ");
};

type Point = { x: number; y: number };

const lerpPt = (a: Point, b: Point, t: number): Point => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});

interface StickmanPose {
  head: Point;
  shoulder: Point;
  hip: Point;
  leftKnee: Point;
  leftFoot: Point;
  rightKnee: Point;
  rightFoot: Point;
  leftElbow: Point;
  leftHand: Point;
  rightElbow: Point;
  rightHand: Point;
}

const buildRunningPose = (
  stridePhase: number,
  speed: number,
  extraLean: number,
  wobble: number
): StickmanPose => {
  const runAmp = smoothstep(speed / 5.5);
  const torsoLen = 40;
  const upperLeg = 24;
  const lowerLeg = 23;
  const upperArm = 19;
  const lowerArm = 18;

  const baseLean = (12 * Math.PI) / 180;
  const speedLean = clamp((speed - 8) * 0.008, -0.04, 0.08);
  const lean = (baseLean + speedLean + extraLean) * runAmp + wobble;

  const bob = -Math.abs(Math.sin(stridePhase)) * 5.5 * runAmp;
  const hip: Point = { x: 0, y: -49 + bob };
  const shoulder: Point = {
    x: hip.x + Math.sin(lean) * torsoLen,
    y: hip.y - Math.cos(lean) * torsoLen,
  };
  const head: Point = {
    x: shoulder.x + Math.sin(lean * 0.72) * 23.5,
    y: shoulder.y - Math.cos(lean * 0.72) * 23.5,
  };

  const legAt = (phase: number) => {
    const thighAngle = (Math.sin(phase) * 0.68 + 0.07) * runAmp;
    const kneeBend =
      (0.2 + 0.92 * (0.5 - 0.5 * Math.sin(phase + 0.3))) * runAmp;
    const shinAngle = thighAngle - kneeBend;
    const knee: Point = {
      x: hip.x + Math.sin(thighAngle) * upperLeg,
      y: hip.y + Math.cos(thighAngle) * upperLeg,
    };
    const foot: Point = {
      x: knee.x + Math.sin(shinAngle) * lowerLeg,
      y: knee.y + Math.cos(shinAngle) * lowerLeg,
    };
    return { knee, foot };
  };

  const armAt = (phase: number) => {
    const upperAngle = Math.sin(phase) * 0.64 * runAmp;
    const elbowBend =
      (0.82 + 0.46 * (0.5 + 0.5 * Math.sin(phase))) * runAmp;
    const foreAngle = upperAngle + elbowBend;
    const elbow: Point = {
      x: shoulder.x + Math.sin(upperAngle) * upperArm,
      y: shoulder.y + Math.cos(upperAngle) * upperArm,
    };
    const hand: Point = {
      x: elbow.x + Math.sin(foreAngle) * lowerArm,
      y: elbow.y + Math.cos(foreAngle) * lowerArm,
    };
    return { elbow, hand };
  };

  const rightLeg = legAt(stridePhase);
  const leftLeg = legAt(stridePhase + Math.PI);
  const rightArm = armAt(stridePhase + Math.PI);
  const leftArm = armAt(stridePhase);

  return {
    head,
    shoulder,
    hip,
    rightKnee: rightLeg.knee,
    rightFoot: rightLeg.foot,
    leftKnee: leftLeg.knee,
    leftFoot: leftLeg.foot,
    rightElbow: rightArm.elbow,
    rightHand: rightArm.hand,
    leftElbow: leftArm.elbow,
    leftHand: leftArm.hand,
  };
};

const buildTiredPose = (t: number): StickmanPose => {
  const breath = Math.sin((t - 5.0) * 2.5) * 2.0;
  const hip: Point = { x: -5, y: -44 + breath * 0.25 };
  const shoulder: Point = { x: 22, y: -67 + breath };
  const head: Point = { x: 38, y: -76 + breath * 1.15 };

  return {
    head,
    shoulder,
    hip,
    leftKnee: { x: -4, y: -24 },
    leftFoot: { x: -11, y: -6 },
    rightKnee: { x: 11, y: -24 },
    rightFoot: { x: 8, y: -6 },
    leftElbow: { x: 18, y: -51 + breath * 0.7 },
    leftHand: { x: 10, y: -31 + breath * 0.4 },
    rightElbow: { x: 26, y: -50 + breath * 0.7 },
    rightHand: { x: 17, y: -30 + breath * 0.4 },
  };
};

const buildWinPose = (winTime: number): StickmanPose => {
  const bounce =
    Math.sin(winTime * 7.5) * Math.exp(-winTime * 2.8) * 4.5 +
    Math.sin(winTime * 3.2) * 1.2;
  const hip: Point = { x: 0, y: -48 - bounce };
  const shoulder: Point = { x: -1, y: -88 - bounce };
  const head: Point = { x: 0, y: -111.5 - bounce };

  return {
    head,
    shoulder,
    hip,
    leftKnee: { x: -8, y: -26 - bounce * 0.4 },
    leftFoot: { x: -12, y: -6 },
    rightKnee: { x: 9, y: -26 - bounce * 0.4 },
    rightFoot: { x: 12, y: -6 },
    leftElbow: { x: -16, y: -102 - bounce },
    leftHand: { x: -24, y: -120 - bounce },
    rightElbow: { x: 17, y: -101 - bounce },
    rightHand: { x: 31, y: -114 - bounce },
  };
};

const blendPose = (a: StickmanPose, b: StickmanPose, t: number): StickmanPose => ({
  head: lerpPt(a.head, b.head, t),
  shoulder: lerpPt(a.shoulder, b.shoulder, t),
  hip: lerpPt(a.hip, b.hip, t),
  leftKnee: lerpPt(a.leftKnee, b.leftKnee, t),
  leftFoot: lerpPt(a.leftFoot, b.leftFoot, t),
  rightKnee: lerpPt(a.rightKnee, b.rightKnee, t),
  rightFoot: lerpPt(a.rightFoot, b.rightFoot, t),
  leftElbow: lerpPt(a.leftElbow, b.leftElbow, t),
  leftHand: lerpPt(a.leftHand, b.leftHand, t),
  rightElbow: lerpPt(a.rightElbow, b.rightElbow, t),
  rightHand: lerpPt(a.rightHand, b.rightHand, t),
});

interface StickmanProps {
  x: number;
  groundY: number;
  pose: StickmanPose;
  frontColor: string;
  backColor: string;
  filter?: string;
}

const Stickman: React.FC<StickmanProps> = ({
  x,
  groundY,
  pose,
  frontColor,
  backColor,
  filter,
}) => {
  return (
    <g transform={`translate(${x.toFixed(2)}, ${groundY.toFixed(2)})`}>
      <ellipse cx={0} cy={1} rx={24} ry={5} fill="rgba(0, 0, 0, 0.72)" />
      <ellipse cx={0} cy={0} rx={16} ry={2.5} fill="rgba(255, 255, 255, 0.08)" />
      <g style={filter ? { filter } : undefined}>
        <polyline
          points={`${pose.hip.x},${pose.hip.y} ${pose.leftKnee.x},${pose.leftKnee.y} ${pose.leftFoot.x},${pose.leftFoot.y}`}
          fill="none"
          stroke={backColor}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={`${pose.shoulder.x},${pose.shoulder.y} ${pose.leftElbow.x},${pose.leftElbow.y} ${pose.leftHand.x},${pose.leftHand.y}`}
          fill="none"
          stroke={backColor}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1={pose.hip.x}
          y1={pose.hip.y}
          x2={pose.shoulder.x}
          y2={pose.shoulder.y}
          stroke={frontColor}
          strokeWidth={12.5}
          strokeLinecap="round"
        />
        <polyline
          points={`${pose.hip.x},${pose.hip.y} ${pose.rightKnee.x},${pose.rightKnee.y} ${pose.rightFoot.x},${pose.rightFoot.y}`}
          fill="none"
          stroke={frontColor}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={`${pose.shoulder.x},${pose.shoulder.y} ${pose.rightElbow.x},${pose.rightElbow.y} ${pose.rightHand.x},${pose.rightHand.y}`}
          fill="none"
          stroke={frontColor}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={pose.head.x}
          cy={pose.head.y}
          r={17.5}
          fill={frontColor}
          stroke="none"
        />
      </g>
    </g>
  );
};

interface CaptionEntry {
  start: number;
  end: number;
  render: () => React.ReactNode;
}

const CAPTIONS: CaptionEntry[] = [
  {
    start: 0.15,
    end: 1.42,
    render: () => (
      <>
        Siapa sampai ke{" "}
        <span style={{ color: COLOR_GOLD, textShadow: "0 0 14px rgba(255,201,60,0.65)" }}>
          puncak
        </span>
        ?
      </>
    ),
  },
  {
    start: 1.76,
    end: 2.59,
    render: () => (
      <>
        Bakat{" "}
        <span style={{ color: COLOR_RED, textShadow: "0 0 14px rgba(255,59,48,0.65)" }}>
          berhenti
        </span>
        .
      </>
    ),
  },
  {
    start: 3.07,
    end: 4.15,
    render: () => (
      <>
        Kerja keras{" "}
        <span style={{ color: COLOR_RED, textShadow: "0 0 14px rgba(255,59,48,0.65)" }}>
          goyah
        </span>
        .
      </>
    ),
  },
  {
    start: 4.6,
    end: 7.3,
    render: () => (
      <>
        Konsistensi melangkah
        <br />
        tiap hari, menyentuh{" "}
        <span style={{ color: COLOR_GOLD, textShadow: "0 0 14px rgba(255,201,60,0.65)" }}>
          emas
        </span>
        .
      </>
    ),
  },
  {
    start: 7.74,
    end: 9.9,
    render: () => (
      <>
        Pemenangnya yang
        <br />
        <span style={{ color: COLOR_GOLD, textShadow: "0 0 14px rgba(255,201,60,0.65)" }}>
          tidak berhenti
        </span>
        .
      </>
    ),
  },
];

export const VsComparison: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  const cameraScale = interpolate(frame, [0, TOTAL_FRAMES], [1.0, 1.04], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const titleOpacity = interpolate(frame, [0, 75, 90], [1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bakat = evalSpline(BAKAT_KEYS, t);
  const kerja = evalSpline(KERJA_KEYS, t);
  const konsistensi = getKonsistensiMotion(t);

  const bakatX = 84 + (bakat.d / 100) * 528;
  const kerjaX = 84 + (kerja.d / 100) * 528;
  const konsistensiX = 84 + (konsistensi.d / 100) * 528;

  const bakatGaveUp = t >= 5.0;
  const bakatGrayMix = smoothstep((t - 5.0) / 0.25);
  const bakatTiredBlend = smoothstep((t - 4.78) / 0.42);
  const bakatFrontColor = mixRgb([245, 246, 250], [122, 122, 130], bakatGrayMix);
  const bakatBackColor = mixRgb([208, 212, 224], [96, 96, 104], bakatGrayMix);

  const bakatRunPose = buildRunningPose(bakat.d * 0.85, bakat.v, 0, 0);
  const bakatPose = blendPose(bakatRunPose, buildTiredPose(t), bakatTiredBlend);

  const kerjaFatigue = smoothstep((t - 3.8) / 4.2);
  const kerjaWobble = Math.sin(t * 7.8) * 0.085 * kerjaFatigue;
  const kerjaPose = buildRunningPose(
    kerja.d * 0.85,
    kerja.v,
    0.16 * kerjaFatigue,
    kerjaWobble
  );

  const konsistensiWon = t >= 9.2;
  const winTime = Math.max(0, t - 9.2);
  const winBlend = smoothstep((t - 9.2) / 0.26);
  const konsistensiRunPose = buildRunningPose(
    konsistensi.d * 0.85,
    konsistensi.v,
    0.02,
    0
  );
  const konsistensiPose = blendPose(
    konsistensiRunPose,
    buildWinPose(winTime),
    winBlend
  );

  const konsistensiGlowStrength =
    0.35 +
    0.35 * smoothstep((t - 5.8) / 2.2) +
    0.65 * smoothstep((t - 9.15) / 0.2);
  const konsistensiFilter = konsistensiWon
    ? "drop-shadow(0 0 10px rgba(255, 59, 48, 0.95)) drop-shadow(0 0 24px rgba(255, 59, 48, 0.72))"
    : `drop-shadow(0 0 ${(8 * konsistensiGlowStrength).toFixed(1)}px rgba(255, 59, 48, ${(
        0.75 * konsistensiGlowStrength
      ).toFixed(2)}))`;

  const rainEnvelope =
    frame >= 120 && frame <= 215
      ? Math.min(
          interpolate(frame, [120, 132], [0, 1], { extrapolateRight: "clamp" }),
          interpolate(frame, [203, 215], [1, 0], { extrapolateLeft: "clamp" })
        )
      : 0;

  const bubbleIn = smoothstep((t - 5.2) / 0.22);
  const bubbleOut = 1 - smoothstep((t - 8.22) / 0.28);
  const bubbleAlpha = t >= 5.2 && t <= 8.5 ? bubbleIn * bubbleOut : 0;
  const bubbleScale = 0.82 + 0.18 * bubbleIn;

  const winStarScale = konsistensiWon
    ? 1 +
      0.42 * smoothstep(winTime / 0.22) +
      0.16 * Math.sin(winTime * 11) * Math.exp(-winTime * 4.5)
    : 1;

  const lanes = [
    {
      id: "bakat",
      label: "BAKAT",
      laneY: LANE_YS[0],
      dist: bakat.d,
      x: bakatX,
      labelColor: mixRgb([245, 246, 250], [162, 164, 174], bakatGrayMix),
      labelShadow: "none",
      statusText: bakatGaveUp ? "MENYERAH" : "TERCEPAT",
      statusColor: bakatGaveUp ? COLOR_RED : "#C4C8D4",
      statusShadow: bakatGaveUp ? "0 0 10px rgba(255, 59, 48, 0.45)" : "none",
      barColor: mixRgb([245, 246, 250], [122, 122, 130], bakatGrayMix),
      barGlow: "none",
      distColor: bakatGaveUp ? "#B0B3BE" : COLOR_WHITE,
      pose: bakatPose,
      frontColor: bakatFrontColor,
      backColor: bakatBackColor,
      filter: undefined,
      starScale: 1,
      isWinner: false,
    },
    {
      id: "kerja",
      label: "KERJA KERAS",
      laneY: LANE_YS[1],
      dist: kerja.d,
      x: kerjaX,
      labelColor: COLOR_WHITE,
      labelShadow: "none",
      statusText: "BERJUANG",
      statusColor: "#C4C8D4",
      statusShadow: "none",
      barColor: COLOR_WHITE,
      barGlow: "none",
      distColor: COLOR_WHITE,
      pose: kerjaPose,
      frontColor: COLOR_WHITE,
      backColor: COLOR_WHITE_BACK,
      filter: undefined,
      starScale: 1,
      isWinner: false,
    },
    {
      id: "konsistensi",
      label: "KONSISTENSI",
      laneY: LANE_YS[2],
      dist: konsistensi.d,
      x: konsistensiX,
      labelColor: COLOR_RED,
      labelShadow: "0 0 16px rgba(255, 59, 48, 0.75)",
      statusText: konsistensiWon ? "MENANG!" : "STABIL",
      statusColor: konsistensiWon ? COLOR_GOLD : "#C4C8D4",
      statusShadow: konsistensiWon ? "0 0 12px rgba(255, 201, 60, 0.7)" : "none",
      barColor: COLOR_RED,
      barGlow: "0 0 10px rgba(255, 59, 48, 0.7)",
      distColor: konsistensiWon ? COLOR_GOLD : COLOR_WHITE,
      pose: konsistensiPose,
      frontColor: COLOR_WHITE,
      backColor: COLOR_WHITE_BACK,
      filter: konsistensiFilter,
      starScale: winStarScale,
      isWinner: konsistensiWon,
    },
  ];

  const activeCaption = CAPTIONS.find((c) => t >= c.start && t <= c.end);
  const captionAlpha = activeCaption
    ? Math.min(
        smoothstep((t - activeCaption.start) / 0.1),
        smoothstep((activeCaption.end - t) / 0.1)
      )
    : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLOR_BG,
        fontFamily: FONT_FAMILY,
        fontWeight: 900,
        overflow: "hidden",
      }}
    >
      <Sequence from={5}>
        <Audio src={staticFile("narasi.mp3")} />
      </Sequence>

      <AbsoluteFill
        style={{
          transform: `scale(${cameraScale.toFixed(5)})`,
          transformOrigin: "50% 50%",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 68% 52% at 50% 48%, rgba(255,255,255,0.06) 0%, rgba(45,50,78,0.04) 42%, rgba(5,5,8,0) 76%)",
          }}
        />

        {konsistensiWon && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(circle 280px at 652px 870px, rgba(255,201,60,${(
                0.16 * smoothstep(winTime / 0.25)
              ).toFixed(3)}) 0%, rgba(255,59,48,${(
                0.08 * smoothstep(winTime / 0.25)
              ).toFixed(3)}) 45%, rgba(5,5,8,0) 78%)`,
            }}
          />
        )}

        {titleOpacity > 0.001 && (
          <div
            style={{
              position: "absolute",
              top: 76,
              left: 0,
              width: "100%",
              display: "flex",
              justifyContent: "center",
              opacity: titleOpacity,
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                fontSize: 44,
                fontWeight: 900,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
                whiteSpace: "nowrap",
                textAlign: "center",
                textShadow: "0 4px 18px rgba(0, 0, 0, 0.65)",
              }}
            >
              SIAPA MENYENTUH{" "}
              <span
                style={{
                  color: COLOR_GOLD,
                  textShadow:
                    "0 0 18px rgba(255, 201, 60, 0.85), 0 0 36px rgba(255, 201, 60, 0.45)",
                }}
              >
                EMAS
              </span>
              ?
            </div>
          </div>
        )}

        {lanes.map((lane) => {
          const roundedDist = Math.round(lane.dist);
          const pct = Math.min(100, Math.max(0, roundedDist));
          return (
            <div
              key={lane.id}
              style={{
                position: "absolute",
                top: lane.laneY - 150,
                left: TRACK_X1,
                width: TRACK_WIDTH,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div
                style={{
                  fontSize: 30,
                  lineHeight: 1.1,
                  fontWeight: 900,
                  color: lane.labelColor,
                  textShadow: lane.labelShadow,
                  letterSpacing: "0.01em",
                  paddingTop: 4,
                }}
              >
                {lane.label}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                }}
              >
                <div
                  style={{
                    fontSize: 34,
                    lineHeight: 1.0,
                    fontWeight: 900,
                    color: lane.distColor,
                    fontVariantNumeric: "tabular-nums",
                    textShadow: lane.isWinner
                      ? "0 0 14px rgba(255, 201, 60, 0.65)"
                      : "none",
                  }}
                >
                  {roundedDist} m
                </div>
                <div
                  style={{
                    marginTop: 5,
                    fontSize: 19,
                    lineHeight: 1.1,
                    fontWeight: 800,
                    color: "#B8BCC8",
                    fontVariantNumeric: "tabular-nums",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span>{pct}%</span>
                  <span style={{ opacity: 0.45 }}>•</span>
                  <span
                    style={{
                      color: lane.statusColor,
                      textShadow: lane.statusShadow,
                    }}
                  >
                    {lane.statusText}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        <svg
          width={720}
          height={1280}
          viewBox="0 0 720 1280"
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            <filter id="goldGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {lanes.map((lane) => {
            const groundY = lane.laneY + 58;
            const barY = lane.laneY + 69;
            const fillWidth = Math.max(0, Math.min(TRACK_WIDTH, (lane.dist / 100) * TRACK_WIDTH));
            const pulse = 1 + 0.04 * Math.sin(t * 3.5 + lane.laneY * 0.01);
            const starR = 21 * lane.starScale * pulse;

            return (
              <g key={lane.id}>
                <line
                  x1={TRACK_X1}
                  y1={groundY}
                  x2={TRACK_X2}
                  y2={groundY}
                  stroke="#9EA3B2"
                  strokeOpacity={0.55}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                {[0.25, 0.5, 0.75].map((mark) => {
                  const mx = TRACK_X1 + mark * TRACK_WIDTH;
                  return (
                    <line
                      key={mark}
                      x1={mx}
                      y1={groundY - 4}
                      x2={mx}
                      y2={groundY + 4}
                      stroke="#9EA3B2"
                      strokeOpacity={0.28}
                      strokeWidth={1.5}
                    />
                  );
                })}

                <rect
                  x={TRACK_X1}
                  y={barY}
                  width={TRACK_WIDTH}
                  height={7}
                  rx={3.5}
                  fill="rgba(255, 255, 255, 0.12)"
                />
                {fillWidth > 0 && (
                  <rect
                    x={TRACK_X1}
                    y={barY}
                    width={fillWidth}
                    height={7}
                    rx={3.5}
                    fill={lane.barColor}
                    style={
                      lane.barGlow !== "none"
                        ? { filter: `drop-shadow(${lane.barGlow})` }
                        : undefined
                    }
                  />
                )}

                <g>
                  <circle
                    cx={STAR_X}
                    cy={lane.laneY}
                    r={starR * 1.45}
                    fill={COLOR_GOLD}
                    fillOpacity={lane.isWinner ? 0.34 : 0.14}
                  />
                  <polygon
                    points={starPoints(STAR_X, lane.laneY, starR, starR * 0.45)}
                    fill={COLOR_GOLD}
                    stroke="#FFF2B2"
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    filter="url(#goldGlow)"
                  />
                  <polygon
                    points={starPoints(STAR_X, lane.laneY, starR * 0.48, starR * 0.22)}
                    fill="#FFF7D1"
                    fillOpacity={0.85}
                  />
                </g>

                <Stickman
                  x={lane.x}
                  groundY={groundY}
                  pose={lane.pose}
                  frontColor={lane.frontColor}
                  backColor={lane.backColor}
                  filter={lane.filter}
                />
              </g>
            );
          })}

          {t >= 3.4 && (
            <g>
              {Array.from({ length: 5 }).map((_, i) => {
                const cycle = 0.78 + hash01(i + 11) * 0.32;
                const localT = (t - 3.4 + i * 0.29) % cycle;
                const prog = localT / cycle;
                const headBaseX = kerjaX + kerjaPose.head.x;
                const headBaseY = LANE_YS[1] + 58 + kerjaPose.head.y;
                const vx = -(22 + hash01(i + 31) * 28);
                const vy = -(28 + hash01(i + 47) * 22);
                const px = headBaseX - 8 + vx * prog;
                const py = headBaseY - 12 + vy * prog + 62 * prog * prog;
                const alpha =
                  Math.sin(Math.PI * prog) *
                  0.85 *
                  smoothstep((t - 3.4) / 0.8);
                return (
                  <ellipse
                    key={i}
                    cx={px}
                    cy={py}
                    rx={2.3}
                    ry={3.8}
                    transform={`rotate(${(-28 - prog * 35).toFixed(1)}, ${px.toFixed(1)}, ${py.toFixed(1)})`}
                    fill="#CBE8FF"
                    fillOpacity={alpha}
                  />
                );
              })}
            </g>
          )}

          {konsistensiWon && (
            <g>
              <circle
                cx={STAR_X}
                cy={LANE_YS[2]}
                r={22 + winTime * 95}
                fill="none"
                stroke={COLOR_GOLD}
                strokeWidth={3.5 * Math.max(0, 1 - winTime / 0.65)}
                strokeOpacity={Math.max(0, 0.85 * (1 - winTime / 0.65))}
              />
              {Array.from({ length: 28 }).map((_, i) => {
                const angle =
                  (i / 28) * Math.PI * 2 + (hash01(i + 71) - 0.5) * 0.22;
                const speed = 75 + hash01(i + 97) * 145;
                const decay = 1 - Math.exp(-winTime * 2.6);
                const dist = (speed / 2.6) * decay;
                const px = STAR_X + Math.cos(angle) * dist;
                const py =
                  LANE_YS[2] +
                  Math.sin(angle) * dist +
                  34 * winTime * winTime;
                const radius = (2.6 + hash01(i + 131) * 3.6) * Math.max(0, 1 - winTime / 0.95);
                const alpha = Math.max(0, 1 - winTime / 0.85);
                const color =
                  i % 3 === 0 ? "#FFF4C2" : i % 3 === 1 ? COLOR_GOLD : "#FFB224";
                return (
                  <circle
                    key={i}
                    cx={px}
                    cy={py}
                    r={radius}
                    fill={color}
                    fillOpacity={alpha}
                  />
                );
              })}
            </g>
          )}

          {rainEnvelope > 0.001 && (
            <g opacity={rainEnvelope}>
              {Array.from({ length: 58 }).map((_, i) => {
                const speed = 460 + hash01(i + 3) * 260;
                const len = 16 + hash01(i + 17) * 16;
                const startX = hash01(i + 29) * 860;
                const startY = hash01(i + 43) * 1360;
                const xPos =
                  (((startX - t * speed * 0.24) % 860) + 860) % 860 - 70;
                const yPos =
                  (((startY + t * speed) % 1360) + 1360) % 1360 - 40;
                const strokeAlpha = 0.14 + hash01(i + 61) * 0.2;
                return (
                  <line
                    key={i}
                    x1={xPos}
                    y1={yPos}
                    x2={xPos - len * 0.24}
                    y2={yPos + len}
                    stroke="#B8CCF0"
                    strokeOpacity={strokeAlpha}
                    strokeWidth={1.4}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}
        </svg>

        {bubbleAlpha > 0.001 && (
          <div
            style={{
              position: "absolute",
              left: bakatX + 26,
              top: LANE_YS[0] - 82,
              transform: `translate(-50%, 0) scale(${bubbleScale.toFixed(3)})`,
              transformOrigin: "50% 100%",
              opacity: bubbleAlpha,
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                position: "relative",
                backgroundColor: "#F4F5F8",
                color: "#14151C",
                padding: "7px 14px",
                borderRadius: 12,
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: "0.01em",
                whiteSpace: "nowrap",
                boxShadow: "0 6px 18px rgba(0, 0, 0, 0.5)",
              }}
            >
              TERLALU{" "}
              <span style={{ color: "#E0201A" }}>BERAT</span>.
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  bottom: -7,
                  marginLeft: -6,
                  width: 0,
                  height: 0,
                  borderLeft: "6px solid transparent",
                  borderRight: "6px solid transparent",
                  borderTop: "8px solid #F4F5F8",
                }}
              />
            </div>
          </div>
        )}

        <div
          style={{
            position: "absolute",
            top: 1010,
            left: 0,
            width: "100%",
            textAlign: "center",
            fontSize: 17,
            fontWeight: 700,
            color: "#8E93A2",
            letterSpacing: "0.02em",
          }}
        >
          Angka jarak = ilustrasi
        </div>
      </AbsoluteFill>

      {activeCaption && captionAlpha > 0.001 && (
        <div
          style={{
            position: "absolute",
            top: 1120,
            left: 0,
            width: "100%",
            transform: `translateY(${(-50 + (1 - captionAlpha) * 6).toFixed(2)}%)`,
            display: "flex",
            justifyContent: "center",
            opacity: captionAlpha,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.76)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              borderRadius: 22,
              padding: "13px 28px",
              fontSize: 34,
              lineHeight: 1.24,
              fontWeight: 900,
              color: "#FFFFFF",
              textAlign: "center",
              maxWidth: 660,
              boxShadow: "0 10px 28px rgba(0, 0, 0, 0.6)",
            }}
          >
            {activeCaption.render()}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
