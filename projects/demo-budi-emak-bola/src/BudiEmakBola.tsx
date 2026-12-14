import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from "remotion";

export const FPS = 30;
export const TOTAL_FRAMES = 300;

const FREEZE_FRAME = 285;

const clampOpts = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const FONT_FAMILY =
  "'Nunito', 'Fredoka', 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif";

interface CloudProps {
  x: number;
  y: number;
  scale: number;
  opacity?: number;
}

const Cloud: React.FC<CloudProps> = ({ x, y, scale, opacity = 0.92 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={opacity}>
    <ellipse cx="0" cy="14" rx="58" ry="22" fill="#FFFFFF" />
    <circle cx="-24" cy="2" r="24" fill="#FFFFFF" />
    <circle cx="8" cy="-8" r="30" fill="#FFFFFF" />
    <circle cx="34" cy="4" r="21" fill="#FFFFFF" />
    <ellipse cx="4" cy="22" rx="52" ry="11" fill="#E6F4FE" opacity="0.65" />
  </g>
);

interface TreeProps {
  x: number;
  y: number;
  scale: number;
  swayDeg: number;
  tint?: string;
}

const Tree: React.FC<TreeProps> = ({
  x,
  y,
  scale,
  swayDeg,
  tint = "#2E9E5B",
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <ellipse cx="0" cy="4" rx="34" ry="10" fill="rgba(15, 23, 42, 0.2)" />
    <g transform={`rotate(${swayDeg}, 0, 0)`}>
      <path
        d="M -10 2 L -7 -66 L 7 -66 L 11 2 Z"
        fill="#7C4A27"
        stroke="#4A2B15"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle
        cx="-26"
        cy="-78"
        r="32"
        fill={tint}
        stroke="#1C5E37"
        strokeWidth="3.5"
      />
      <circle
        cx="26"
        cy="-76"
        r="30"
        fill={tint}
        stroke="#1C5E37"
        strokeWidth="3.5"
      />
      <circle
        cx="0"
        cy="-106"
        r="38"
        fill={tint}
        stroke="#1C5E37"
        strokeWidth="3.5"
      />
      <circle cx="-8" cy="-114" r="18" fill="#5ED185" opacity="0.45" />
      <circle cx="16" cy="-84" r="12" fill="#5ED185" opacity="0.35" />
    </g>
  </g>
);

const BackgroundScene: React.FC<{ frame: number; camX: number }> = ({
  frame,
  camX,
}) => {
  const sunRotate = interpolate(frame, [0, TOTAL_FRAMES], [0, 32], clampOpts);

  const cloud1X = interpolate(frame, [0, TOTAL_FRAMES], [95, 225], clampOpts);
  const cloud2X = interpolate(frame, [0, TOTAL_FRAMES], [560, 680], clampOpts);
  const cloud3X = interpolate(frame, [0, TOTAL_FRAMES], [310, 405], clampOpts);
  const cloud4X = interpolate(frame, [0, TOTAL_FRAMES], [-30, 80], clampOpts);

  const swayA = Math.sin(frame * 0.055) * 1.8;
  const swayB = Math.sin(frame * 0.048 + 1.4) * 1.5;

  const skyShift = -camX * 0.18;
  const farHillShift = -camX * 0.42;
  const nearHillShift = -camX * 0.68;
  const roadShift = -camX * 1.0;

  return (
    <svg
      width="720"
      height="1280"
      viewBox="0 0 720 1280"
      style={{ position: "absolute", inset: 0 }}
    >
      <defs>
        <linearGradient id="morningSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#48B5F0" />
          <stop offset="52%" stopColor="#9EE2FF" />
          <stop offset="86%" stopColor="#FFF0BD" />
          <stop offset="100%" stopColor="#FFD98E" />
        </linearGradient>

        <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFBE0" stopOpacity="1" />
          <stop offset="48%" stopColor="#FFE066" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFD43B" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="farHillGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7AD184" />
          <stop offset="100%" stopColor="#4CAF67" />
        </linearGradient>

        <linearGradient id="nearHillGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5DC96E" />
          <stop offset="100%" stopColor="#2F8E47" />
        </linearGradient>

        <linearGradient id="meadowGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4EB85F" />
          <stop offset="100%" stopColor="#2D7D3E" />
        </linearGradient>

        <linearGradient id="asphaltGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#58616E" />
          <stop offset="45%" stopColor="#464E59" />
          <stop offset="100%" stopColor="#353B45" />
        </linearGradient>

        <linearGradient id="woodPostGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7D4C25" />
          <stop offset="50%" stopColor="#A26634" />
          <stop offset="100%" stopColor="#6B3E1C" />
        </linearGradient>

        <linearGradient id="woodBoardGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C98746" />
          <stop offset="100%" stopColor="#9A5F29" />
        </linearGradient>
      </defs>

      {/* Langit Pagi */}
      <rect x="0" y="0" width="720" height="620" fill="url(#morningSky)" />

      {/* Matahari Pagi + Awan (Parallax Layer 1) */}
      <g transform={`translate(${skyShift}, 0)`}>
        <g transform="translate(115, 118)">
          <circle cx="0" cy="0" r="105" fill="url(#sunGlow)" />
          <g transform={`rotate(${sunRotate})`}>
            {Array.from({ length: 12 }).map((_, i) => (
              <rect
                key={i}
                x="-4"
                y="-76"
                width="8"
                height="24"
                rx="4"
                fill="#FFE57F"
                opacity="0.72"
                transform={`rotate(${i * 30})`}
              />
            ))}
          </g>
          <circle
            cx="0"
            cy="0"
            r="44"
            fill="#FFF3B0"
            stroke="#FFD166"
            strokeWidth="4"
          />
        </g>

        <Cloud x={cloud4X} y={185} scale={0.76} opacity={0.82} />
        <Cloud x={cloud1X} y={132} scale={1.08} opacity={0.95} />
        <Cloud x={cloud3X} y={248} scale={0.88} opacity={0.86} />
        <Cloud x={cloud2X} y={158} scale={1.02} opacity={0.92} />
      </g>

      {/* Bukit Jauh (Parallax Layer 2) */}
      <g transform={`translate(${farHillShift}, 0)`}>
        <path
          d="M -80 480 Q 120 335 330 435 T 800 415 L 800 660 L -80 660 Z"
          fill="url(#farHillGrad)"
        />
        <path
          d="M -60 510 Q 250 385 520 455 T 820 475 L 820 680 L -60 680 Z"
          fill="#62C474"
          opacity="0.65"
        />
      </g>

      {/* Bukit Dekat + Siluet Pasar & Warung Kopi di Kejauhan (Parallax Layer 3) */}
      <g transform={`translate(${nearHillShift}, 0)`}>
        <path
          d="M -80 515 Q 160 445 360 505 T 800 495 L 800 720 L -80 720 Z"
          fill="url(#nearHillGrad)"
        />

        {/* Siluet Tenda Pasar di Kiri Jauh */}
        <g transform="translate(88, 466)">
          <rect
            x="-32"
            y="8"
            width="64"
            height="34"
            rx="4"
            fill="#FFF3D6"
            stroke="#5C3A21"
            strokeWidth="3"
          />
          <path
            d="M -40 12 L -28 -10 L 28 -10 L 40 12 Z"
            fill="#E85D4A"
            stroke="#5C3A21"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M -20 -10 L -24 12 L -8 12 L -6 -10 Z" fill="#FFF8E7" />
          <path d="M 6 -10 L 8 12 L 24 12 L 20 -10 Z" fill="#FFF8E7" />
          <rect x="-12" y="20" width="24" height="22" fill="#D98A4E" />
        </g>

        {/* Siluet Warung Kopi di Kanan Jauh */}
        <g transform="translate(632, 468)">
          <rect
            x="-34"
            y="6"
            width="68"
            height="36"
            rx="4"
            fill="#D89B5B"
            stroke="#4E2F16"
            strokeWidth="3"
          />
          <path
            d="M -42 10 L 0 -16 L 42 10 Z"
            fill="#6F4324"
            stroke="#422510"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect
            x="-20"
            y="16"
            width="40"
            height="14"
            rx="2"
            fill="#3E2723"
          />
          <rect x="-24" y="29" width="48" height="6" rx="2" fill="#8B5A2B" />
          {/* Uap halus dari warung */}
          <path
            d={`M 18 -18 Q ${24 + Math.sin(frame * 0.1) * 3} -28 18 -38`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>

        {/* Pohon-pohon Latar */}
        <Tree x={18} y={555} scale={0.72} swayDeg={swayB} tint="#2A9152" />
        <Tree x={210} y={532} scale={0.62} swayDeg={swayA} tint="#32A860" />
        <Tree x={510} y={530} scale={0.64} swayDeg={swayB} tint="#32A860" />
        <Tree x={702} y={556} scale={0.72} swayDeg={swayA} tint="#2A9152" />
      </g>

      {/* Lapangan Rumput + Jalan Aspal Bercabang + Papan Penunjuk (Parallax Layer 4) */}
      <g transform={`translate(${roadShift}, 0)`}>
        <rect x="-80" y="518" width="880" height="770" fill="url(#meadowGrad)" />

        {/* Aksen rumput lembut */}
        <ellipse cx="80" cy="645" rx="95" ry="26" fill="#3FA651" opacity="0.55" />
        <ellipse
          cx="650"
          cy="645"
          rx="95"
          ry="26"
          fill="#3FA651"
          opacity="0.55"
        />
        <ellipse
          cx="360"
          cy="625"
          rx="120"
          ry="34"
          fill="#3FA651"
          opacity="0.45"
        />

        {/* Bahu Jalan / Pinggiran Terang */}
        <path
          d="M 48 518 L 146 518 Q 250 618 360 668 Q 470 618 574 518 L 672 518 Q 560 680 658 830 L 790 1280 L -70 1280 L 62 830 Q 160 680 48 518 Z"
          fill="#D9CCA6"
        />

        {/* Permukaan Jalan Aspal Bercabang Kiri & Kanan */}
        <path
          d="M 60 518 L 136 518 Q 248 628 360 684 Q 472 628 584 518 L 660 518 Q 544 684 636 832 L 760 1280 L -40 1280 L 84 832 Q 176 684 60 518 Z"
          fill="url(#asphaltGrad)"
        />

        {/* Garis Tepi Jalan Putih */}
        <path
          d="M 64 520 Q 180 682 88 832 L -32 1280"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="5"
          opacity="0.72"
        />
        <path
          d="M 656 520 Q 540 682 632 832 L 752 1280"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="5"
          opacity="0.72"
        />
        <path
          d="M 134 520 Q 246 632 360 686 Q 474 632 586 520"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="5"
          opacity="0.65"
        />

        {/* Garis Marka Jalan Putus-putus Cabang Kiri */}
        <path
          d="M 98 524 Q 204 646 312 768"
          fill="none"
          stroke="#F8FAFC"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="24 22"
          opacity="0.9"
        />

        {/* Garis Marka Jalan Putus-putus Cabang Kanan */}
        <path
          d="M 622 524 Q 516 646 408 768"
          fill="none"
          stroke="#F8FAFC"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="24 22"
          opacity="0.9"
        />

        {/* Garis Marka Jalan Utama Tengah */}
        <path
          d="M 360 790 L 360 1265"
          fill="none"
          stroke="#FDE047"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray="34 28"
          opacity="0.92"
        />

        {/* Pohon Samping Dekat */}
        <Tree x={16} y={775} scale={0.95} swayDeg={swayA} tint="#289451" />
        <Tree x={704} y={775} scale={0.95} swayDeg={swayB} tint="#289451" />

        {/* Semak & Batu Kecil di Dasar Papan Penunjuk */}
        <g transform="translate(360, 650)">
          <ellipse cx="0" cy="8" rx="68" ry="18" fill="#277B3B" opacity="0.55" />
          <circle cx="-38" cy="0" r="18" fill="#329F4E" />
          <circle cx="-18" cy="-4" r="22" fill="#3EB55B" />
          <circle cx="22" cy="-2" r="21" fill="#3EB55B" />
          <circle cx="42" cy="2" r="16" fill="#2D8D45" />
        </g>

        {/* Papan Penunjuk Kayu di Tengah Persimpangan */}
        <g transform="translate(360, 446)">
          {/* Tiang Kayu */}
          <rect
            x="-13"
            y="-14"
            width="26"
            height="218"
            rx="6"
            fill="url(#woodPostGrad)"
            stroke="#4A2B13"
            strokeWidth="4"
          />
          <line
            x1="-4"
            y1="2"
            x2="-4"
            y2="195"
            stroke="#5C3618"
            strokeWidth="2"
            opacity="0.45"
          />
          <line
            x1="5"
            y1="20"
            x2="5"
            y2="188"
            stroke="#C98A51"
            strokeWidth="2"
            opacity="0.4"
          />

          {/* Papan Panah Kiri: PASAR */}
          <g transform="translate(0, 20) rotate(-3)">
            <path
              d="M 42 -30 L -186 -30 L -226 0 L -186 30 L 42 30 Z"
              fill="url(#woodBoardGrad)"
              stroke="#4A2B13"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <line
              x1="-174"
              y1="-16"
              x2="28"
              y2="-16"
              stroke="#DF9F5E"
              strokeWidth="2.5"
              opacity="0.55"
            />
            <circle cx="14" cy="-14" r="4" fill="#3F2410" />
            <circle cx="14" cy="14" r="4" fill="#3F2410" />
            <text
              x="-84"
              y="11"
              textAnchor="middle"
              fontFamily={FONT_FAMILY}
              fontSize="34"
              fontWeight="900"
              fill="#FFFDF5"
              stroke="#3F220D"
              strokeWidth="5"
              paintOrder="stroke fill"
              letterSpacing="1.5"
            >
              PASAR
            </text>
          </g>

          {/* Papan Panah Kanan: WARUNG KOPI */}
          <g transform="translate(0, 94) rotate(2.5)">
            <path
              d="M -42 -30 L 214 -30 L 254 0 L 214 30 L -42 30 Z"
              fill="url(#woodBoardGrad)"
              stroke="#4A2B13"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <line
              x1="-28"
              y1="-16"
              x2="202"
              y2="-16"
              stroke="#DF9F5E"
              strokeWidth="2.5"
              opacity="0.55"
            />
            <circle cx="-14" cy="-14" r="4" fill="#3F2410" />
            <circle cx="-14" cy="14" r="4" fill="#3F2410" />
            <text
              x="98"
              y="10"
              textAnchor="middle"
              fontFamily={FONT_FAMILY}
              fontSize="29"
              fontWeight="900"
              fill="#FFFDF5"
              stroke="#3F220D"
              strokeWidth="5"
              paintOrder="stroke fill"
              letterSpacing="0.8"
            >
              WARUNG KOPI
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
};

interface BudiBallProps {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  eyeLookX: number;
  eyeLookY: number;
  eyeScale: number;
  pupilScale: number;
  mouthOpen: number;
  shocked: number;
  hatLift: number;
  sweatProgress: number;
  frame: number;
}

const BudiBall: React.FC<BudiBallProps> = ({
  x,
  y,
  scaleX,
  scaleY,
  rotation,
  eyeLookX,
  eyeLookY,
  eyeScale,
  pupilScale,
  mouthOpen,
  shocked,
  hatLift,
  sweatProgress,
  frame,
}) => {
  const jitterX = shocked > 0.2 ? Math.sin(frame * 1.9) * 2.2 * shocked : 0;
  const jitterY = shocked > 0.2 ? Math.cos(frame * 2.3) * 1.8 * shocked : 0;

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scaleX}, ${scaleY}) rotate(${rotation})`}
    >
      <defs>
        <radialGradient id="budiBlueGrad" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="52%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </radialGradient>
        <linearGradient id="budiCapGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>

      {/* Garis Kejut (Shock Lines) saat Kaget */}
      {shocked > 0.05 && (
        <g opacity={shocked}>
          <line
            x1="-126"
            y1="-62"
            x2="-152"
            y2="-82"
            stroke="#FEF08A"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1="-132"
            y1="-18"
            x2="-162"
            y2="-24"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <line
            x1="126"
            y1="-60"
            x2="152"
            y2="-80"
            stroke="#FEF08A"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1="132"
            y1="-16"
            x2="162"
            y2="-22"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <line
            x1="0"
            y1="-148"
            x2="0"
            y2="-176"
            stroke="#FEF08A"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Tubuh Bola Biru Budi (Orisinal, tanpa bendera) */}
      <circle
        cx="0"
        cy="0"
        r="102"
        fill="url(#budiBlueGrad)"
        stroke="#0F172A"
        strokeWidth="6.5"
      />

      {/* Kilau Atas Bola */}
      <ellipse
        cx="-34"
        cy="-52"
        rx="30"
        ry="15"
        transform="rotate(-24, -34, -52)"
        fill="#FFFFFF"
        opacity="0.28"
      />
      {/* Bayangan Bawah Bola */}
      <path
        d="M -84 54 A 100 100 0 0 0 84 54 A 96 70 0 0 1 -84 54 Z"
        fill="#1E3A8A"
        opacity="0.32"
      />

      {/* Pipi Kemerahan Ringan */}
      <ellipse cx="-62" cy="18" rx="14" ry="8" fill="#93C5FD" opacity="0.45" />
      <ellipse cx="62" cy="18" rx="14" ry="8" fill="#93C5FD" opacity="0.45" />

      {/* Mata Putih Besar Ekspresif */}
      <g transform={`translate(${jitterX}, ${jitterY})`}>
        {/* Mata Kiri */}
        <g transform={`translate(-34, -12) scale(${eyeScale})`}>
          <ellipse
            cx="0"
            cy="0"
            rx="26"
            ry="30"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="4.8"
          />
          <g transform={`translate(${eyeLookX}, ${eyeLookY}) scale(${pupilScale})`}>
            <circle cx="0" cy="2" r="11" fill="#0F172A" />
            <circle cx="-4" cy="-3" r="4" fill="#FFFFFF" />
          </g>
        </g>

        {/* Mata Kanan */}
        <g transform={`translate(34, -12) scale(${eyeScale})`}>
          <ellipse
            cx="0"
            cy="0"
            rx="26"
            ry="30"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="4.8"
          />
          <g transform={`translate(${eyeLookX}, ${eyeLookY}) scale(${pupilScale})`}>
            <circle cx="0" cy="2" r="11" fill="#0F172A" />
            <circle cx="-4" cy="-3" r="4" fill="#FFFFFF" />
          </g>
        </g>
      </g>

      {/* Mulut Kecil Ekspresif */}
      {shocked > 0.35 ? (
        <g transform={`translate(${jitterX * 0.5}, 42)`}>
          <ellipse
            cx="0"
            cy="0"
            rx={15 + shocked * 4}
            ry={18 + shocked * 7}
            fill="#7F1D1D"
            stroke="#0F172A"
            strokeWidth="4.8"
          />
          <ellipse cx="0" cy="11" rx="9" ry="6" fill="#F87171" />
        </g>
      ) : mouthOpen > 0.08 ? (
        <g transform="translate(0, 38)">
          <ellipse
            cx="0"
            cy="0"
            rx={12 + mouthOpen * 6}
            ry={5 + mouthOpen * 12}
            fill="#7F1D1D"
            stroke="#0F172A"
            strokeWidth="4.2"
          />
          {mouthOpen > 0.45 && (
            <ellipse cx="0" cy={5 + mouthOpen * 3} rx="7" ry="4" fill="#FCA5A5" />
          )}
        </g>
      ) : (
        <path
          d="M -15 36 Q 0 47 15 36"
          fill="none"
          stroke="#0F172A"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}

      {/* Tetes Keringat Kaget */}
      {sweatProgress > 0.01 && (
        <g
          transform={`translate(76, ${-42 + sweatProgress * 32}) scale(${interpolate(
            sweatProgress,
            [0, 0.25, 1],
            [0.3, 1.05, 1],
            clampOpts
          )})`}
          opacity={interpolate(sweatProgress, [0, 0.15, 1], [0, 1, 1], clampOpts)}
        >
          <path
            d="M 0 -22 C 13 -2 17 12 0 19 C -17 12 -13 -2 0 -22 Z"
            fill="#38BDF8"
            stroke="#0369A1"
            strokeWidth="3.5"
          />
          <ellipse cx="-4" cy="2" rx="3" ry="6" fill="#E0F2FE" opacity="0.85" />
        </g>
      )}

      {/* Topi Merah Budi */}
      <g
        transform={`translate(0, ${-84 - hatLift}) rotate(${
          4 + hatLift * 0.22
        })`}
      >
        {/* Visor Topi mengarah ke kanan */}
        <path
          d="M 16 -4 Q 90 -8 106 10 Q 70 22 10 10 Z"
          fill="#991B1B"
          stroke="#0F172A"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Kubah Topi */}
        <path
          d="M -68 6 C -64 -44 64 -44 68 6 Q 0 18 -68 6 Z"
          fill="url(#budiCapGrad)"
          stroke="#0F172A"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        {/* Garis Jahitan Topi */}
        <path
          d="M -6 -32 Q -10 -12 -10 10"
          fill="none"
          stroke="#991B1B"
          strokeWidth="3"
          opacity="0.55"
        />
        <path
          d="M 14 -31 Q 22 -12 24 10"
          fill="none"
          stroke="#991B1B"
          strokeWidth="3"
          opacity="0.55"
        />
        {/* Kancing Atas Topi */}
        <circle
          cx="0"
          cy="-34"
          r="7"
          fill="#FEE2E2"
          stroke="#0F172A"
          strokeWidth="3.5"
        />
        {/* Emblem Putih Sederhana di Depan Topi */}
        <ellipse cx="14" cy="-10" rx="13" ry="9" fill="#FEF2F2" opacity="0.85" />
      </g>
    </g>
  );
};

interface FlowerMotifProps {
  cx: number;
  cy: number;
  petalColor: string;
  centerColor: string;
  scale?: number;
}

const FlowerMotif: React.FC<FlowerMotifProps> = ({
  cx,
  cy,
  petalColor,
  centerColor,
  scale = 1,
}) => (
  <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
    {[0, 72, 144, 216, 288].map((deg) => (
      <circle
        key={deg}
        cx={Math.cos((deg * Math.PI) / 180) * 7.5}
        cy={Math.sin((deg * Math.PI) / 180) * 7.5}
        r="5.2"
        fill={petalColor}
      />
    ))}
    <circle cx="0" cy="0" r="4.2" fill={centerColor} />
  </g>
);

interface EmakBallProps {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  eyeLookX: number;
  eyeLookY: number;
  browRaise: number;
  smirkAmount: number;
  mouthOpen: number;
  pointProgress: number;
  frame: number;
}

const EmakBall: React.FC<EmakBallProps> = ({
  x,
  y,
  scaleX,
  scaleY,
  rotation,
  eyeLookX,
  eyeLookY,
  browRaise,
  smirkAmount,
  mouthOpen,
  pointProgress,
  frame,
}) => {
  const handWave = Math.sin(frame * 0.22) * 5;

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scaleX}, ${scaleY}) rotate(${rotation})`}
    >
      <defs>
        <radialGradient id="emakPinkGrad" cx="38%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="55%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </radialGradient>
        <linearGradient id="hijabPurpleGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="55%" stopColor="#7E22CE" />
          <stop offset="100%" stopColor="#581C87" />
        </linearGradient>
        <linearGradient id="dasterGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDF2F8" />
          <stop offset="100%" stopColor="#FBCFE8" />
        </linearGradient>
        <clipPath id="emakBodyClip">
          <circle cx="0" cy="0" r="102" />
        </clipPath>
      </defs>

      {/* Tangan Kartun Menunjuk ke Kiri (arah PASAR) */}
      {pointProgress > 0.02 && (
        <g
          transform={`translate(${-112 - pointProgress * 22 + handWave * pointProgress}, ${
            6 - pointProgress * 12
          }) scale(${pointProgress}) rotate(${-8 + handWave * 0.6})`}
          opacity={pointProgress}
        >
          {/* Pergelangan & Telapak */}
          <rect
            x="-12"
            y="-14"
            width="38"
            height="30"
            rx="14"
            fill="#FBCFE8"
            stroke="#0F172A"
            strokeWidth="4.5"
          />
          {/* Jari Telunjuk ke Kiri */}
          <rect
            x="-52"
            y="-14"
            width="46"
            height="14"
            rx="7"
            fill="#FBCFE8"
            stroke="#0F172A"
            strokeWidth="4.5"
          />
          {/* Ibu Jari Atas */}
          <rect
            x="-10"
            y="-24"
            width="16"
            height="16"
            rx="7"
            fill="#FBCFE8"
            stroke="#0F172A"
            strokeWidth="4"
          />
          {/* Jari Lainnya Melipat */}
          <line
            x1="-8"
            y1="4"
            x2="8"
            y2="4"
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line
            x1="-6"
            y1="11"
            x2="8"
            y2="11"
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Dasar Bola Pink Emak */}
      <circle
        cx="0"
        cy="0"
        r="102"
        fill="url(#emakPinkGrad)"
        stroke="#0F172A"
        strokeWidth="6.5"
      />

      {/* Bagian Dalam Ter-clip ke Bola: Pola Daster Bunga Sederhana di Bagian Bawah + Kerudung Ungu */}
      <g clipPath="url(#emakBodyClip)">
        {/* Kain Daster di Bagian Bawah Bola */}
        <path
          d="M -108 38 Q 0 56 108 38 L 108 112 L -108 112 Z"
          fill="url(#dasterGrad)"
          stroke="#9D174D"
          strokeWidth="4"
        />

        {/* Motif Bunga-Bunga Sederhana pada Daster */}
        <FlowerMotif
          cx={-58}
          cy={64}
          petalColor="#EC4899"
          centerColor="#FACC15"
          scale={0.95}
        />
        <FlowerMotif
          cx={0}
          cy={76}
          petalColor="#A855F7"
          centerColor="#FDE047"
          scale={1.08}
        />
        <FlowerMotif
          cx={58}
          cy={64}
          petalColor="#EC4899"
          centerColor="#FACC15"
          scale={0.95}
        />
        <FlowerMotif
          cx={-30}
          cy={94}
          petalColor="#F43F5E"
          centerColor="#FEF08A"
          scale={0.85}
        />
        <FlowerMotif
          cx={34}
          cy={94}
          petalColor="#9333EA"
          centerColor="#FEF08A"
          scale={0.85}
        />

        {/* Aksen Renda Leher Daster */}
        <path
          d="M -88 42 Q 0 60 88 42"
          fill="none"
          stroke="#F472B6"
          strokeWidth="4"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />

        {/* Kerudung Ungu Membingkai Atas & Samping Wajah */}
        <path
          d="M -112 -112 L 112 -112 L 112 46 C 84 44 74 8 72 -18 C 68 -54 38 -66 0 -66 C -38 -66 -68 -54 -72 -18 C -74 8 -84 44 -112 46 Z"
          fill="url(#hijabPurpleGrad)"
          stroke="#0F172A"
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* Lipatan Kain Kerudung di Kiri & Kanan */}
        <path
          d="M -90 -36 Q -76 2 -86 42"
          fill="none"
          stroke="#C084FC"
          strokeWidth="3.5"
          opacity="0.55"
        />
        <path
          d="M 90 -36 Q 76 2 86 42"
          fill="none"
          stroke="#581C87"
          strokeWidth="3.5"
          opacity="0.45"
        />

        {/* Bros Kecil di Bawah Dagu / Kerudung */}
        <path
          d="M -68 38 Q 0 62 68 38"
          fill="none"
          stroke="#6B21A8"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle
          cx="0"
          cy="49"
          r="7.5"
          fill="#FDE047"
          stroke="#581C87"
          strokeWidth="3"
        />
      </g>

      {/* Outline Luar Bola agar Tetap Tajam */}
      <circle
        cx="0"
        cy="0"
        r="102"
        fill="none"
        stroke="#0F172A"
        strokeWidth="6.5"
      />

      {/* Lipatan Puncak Kerudung Ungu Sedikit Menonjol di Atas */}
      <path
        d="M -52 -90 Q 0 -114 52 -90"
        fill="#9333EA"
        stroke="#0F172A"
        strokeWidth="5.5"
        strokeLinecap="round"
      />

      {/* Rona Pipi Emak */}
      <ellipse cx="-48" cy="10" rx="12" ry="7" fill="#EC4899" opacity="0.45" />
      <ellipse cx="48" cy="10" rx="12" ry="7" fill="#EC4899" opacity="0.45" />

      {/* Mata Ekspresif Emak */}
      <g transform="translate(-28, -14)">
        <ellipse
          cx="0"
          cy="0"
          rx="21"
          ry="24"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="4.5"
        />
        <g transform={`translate(${eyeLookX}, ${eyeLookY})`}>
          <circle cx="0" cy="2" r="9.5" fill="#0F172A" />
          <circle cx="-3.5" cy="-2.5" r="3.5" fill="#FFFFFF" />
        </g>
        {/* Bulu Mata Lucu */}
        <line
          x1="-19"
          y1="-12"
          x2="-27"
          y2="-18"
          stroke="#0F172A"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Kelopak Bawah Licik saat Smirk */}
        {smirkAmount > 0.1 && (
          <path
            d={`M -21 ${17 - smirkAmount * 8} Q 0 ${11 - smirkAmount * 8} 21 ${
              17 - smirkAmount * 8
            } L 21 26 L -21 26 Z`}
            fill="#F472B6"
          />
        )}
      </g>

      <g transform="translate(28, -14)">
        <ellipse
          cx="0"
          cy="0"
          rx="21"
          ry="24"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="4.5"
        />
        <g transform={`translate(${eyeLookX}, ${eyeLookY})`}>
          <circle cx="0" cy="2" r="9.5" fill="#0F172A" />
          <circle cx="-3.5" cy="-2.5" r="3.5" fill="#FFFFFF" />
        </g>
        <line
          x1="19"
          y1="-12"
          x2="27"
          y2="-18"
          stroke="#0F172A"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {smirkAmount > 0.1 && (
          <path
            d={`M -21 ${17 - smirkAmount * 8} Q 0 ${11 - smirkAmount * 8} 21 ${
              17 - smirkAmount * 8
            } L 21 26 L -21 26 Z`}
            fill="#F472B6"
          />
        )}
      </g>

      {/* Alis Ekspresif (Naik Asimetris saat Smirk / Bicara) */}
      <path
        d={`M -48 ${-40 - browRaise * 7} Q -28 ${-50 - browRaise * 10} -10 ${
          -41 - browRaise * 4
        }`}
        fill="none"
        stroke="#0F172A"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d={`M 10 ${-41 - browRaise * 5} Q 28 ${-52 - browRaise * 16} 48 ${
          -40 - browRaise * 11
        }`}
        fill="none"
        stroke="#0F172A"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Mulut / Senyum Licik Emak */}
      {mouthOpen > 0.1 ? (
        <g transform="translate(2, 24)">
          <path
            d={`M -18 -2 Q 2 ${-6 + smirkAmount * 4} 22 ${-8 * smirkAmount} Q 18 ${
              12 + mouthOpen * 12
            } 0 ${14 + mouthOpen * 12} Q -18 ${12 + mouthOpen * 9} -18 -2 Z`}
            fill="#831843"
            stroke="#0F172A"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <ellipse cx="0" cy={7 + mouthOpen * 6} rx="8" ry="4" fill="#F9A8D4" />
        </g>
      ) : (
        <path
          d={`M -18 ${22 + smirkAmount * 4} Q 2 ${32 + smirkAmount * 4} 22 ${
            20 - smirkAmount * 8
          }`}
          fill="none"
          stroke="#0F172A"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
    </g>
  );
};

const FloatingCoffeeIcon: React.FC<{
  x: number;
  y: number;
  progress: number;
  frame: number;
}> = ({ x, y, progress, frame }) => {
  if (progress <= 0.01) return null;
  const bob = Math.sin(frame * 0.14) * 7;
  const steamWave = Math.sin(frame * 0.18) * 4;

  return (
    <g
      transform={`translate(${x}, ${y + bob}) scale(${progress})`}
      opacity={progress}
    >
      {/* Gelembung Pikiran */}
      <circle cx="-38" cy="52" r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
      <circle cx="-24" cy="36" r="11" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3.2" />
      <circle
        cx="6"
        cy="-6"
        r="52"
        fill="#FFFBEB"
        stroke="#0F172A"
        strokeWidth="4.5"
      />

      {/* Uap Kopi Hangat */}
      <path
        d={`M -6 -22 Q ${-12 + steamWave} -32 -6 -42`}
        fill="none"
        stroke="#B45309"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d={`M 8 -24 Q ${14 - steamWave} -35 8 -46`}
        fill="none"
        stroke="#B45309"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d={`M 21 -21 Q ${26 + steamWave} -31 20 -40`}
        fill="none"
        stroke="#B45309"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Pegangan Cangkir */}
      <path
        d="M 28 -10 C 44 -10 44 14 26 14"
        fill="none"
        stroke="#92400E"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Badan Cangkir */}
      <path
        d="M -18 -16 L 30 -16 L 24 18 C 22 26 -10 26 -12 18 Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Isi Kopi */}
      <ellipse cx="6" cy="-15" rx="22" ry="6" fill="#6F4E37" stroke="#0F172A" strokeWidth="3" />
      {/* Piring Kecil */}
      <ellipse
        cx="6"
        cy="24"
        rx="30"
        ry="7"
        fill="#FDE68A"
        stroke="#0F172A"
        strokeWidth="3.5"
      />
    </g>
  );
};

const BrownWallet: React.FC<{
  x: number;
  y: number;
  rotation: number;
  scale: number;
  opacity: number;
}> = ({ x, y, rotation, scale, opacity }) => {
  if (opacity <= 0.01) return null;

  return (
    <g
      transform={`translate(${x}, ${y}) rotate(${rotation}) scale(${scale})`}
      opacity={opacity}
    >
      {/* Lembaran Uang Hijau Menyembul Lucu */}
      <rect
        x="-26"
        y="-34"
        width="54"
        height="26"
        rx="4"
        fill="#22C55E"
        stroke="#14532D"
        strokeWidth="3.5"
        transform="rotate(-8)"
      />
      <circle cx="-2" cy="-21" r="6" fill="#86EFAC" />
      <rect
        x="-14"
        y="-38"
        width="52"
        height="24"
        rx="4"
        fill="#4ADE80"
        stroke="#14532D"
        strokeWidth="3.5"
        transform="rotate(6)"
      />

      {/* Badan Dompet Kulit Cokelat */}
      <rect
        x="-42"
        y="-24"
        width="84"
        height="54"
        rx="11"
        fill="#8B4513"
        stroke="#3E1E08"
        strokeWidth="4.5"
      />
      {/* Garis Jahitan Dompet */}
      <rect
        x="-34"
        y="-16"
        width="68"
        height="38"
        rx="7"
        fill="none"
        stroke="#D99B66"
        strokeWidth="2.5"
        strokeDasharray="6 5"
      />
      {/* Lidah Pengunci Dompet */}
      <path
        d="M 12 -8 L 44 -8 L 44 14 L 12 14 C 4 14 4 -8 12 -8 Z"
        fill="#A0522D"
        stroke="#3E1E08"
        strokeWidth="4"
      />
      {/* Kancing Emas */}
      <circle cx="17" cy="3" r="5" fill="#FACC15" stroke="#713F12" strokeWidth="2.5" />
    </g>
  );
};

interface NameBadgeProps {
  label: string;
  x: number;
  y: number;
  bgColor: string;
  borderColor: string;
  progress: number;
}

const NameBadge: React.FC<NameBadgeProps> = ({
  label,
  x,
  y,
  bgColor,
  borderColor,
  progress,
}) => {
  if (progress <= 0.01) return null;
  const scale = interpolate(progress, [0, 1], [0.5, 1], clampOpts);

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      opacity={progress}
    >
      <rect
        x="-64"
        y="-23"
        width="128"
        height="46"
        rx="23"
        fill={bgColor}
        stroke={borderColor}
        strokeWidth="4"
      />
      <text
        x="0"
        y="10"
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontSize="29"
        fontWeight="900"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="4.5"
        paintOrder="stroke fill"
        letterSpacing="2"
      >
        {label}
      </text>
    </g>
  );
};

export const BudiEmakBola: React.FC = () => {
  const frame = useCurrentFrame();

  // Kunci pose animasi di frame 285-300 untuk akhir freeze lucu
  const f = Math.min(frame, FREEZE_FRAME);

  // Parallax kamera halus mengikuti fokus pembicara
  const camX =
    f < 24
      ? 0
      : f < 148
        ? interpolate(f, [24, 46, 143, 148], [0, 14, 14, 10], {
            ...clampOpts,
            easing: Easing.inOut(Easing.cubic),
          })
        : f < 241
          ? interpolate(f, [148, 170, 241], [10, -15, -15], {
              ...clampOpts,
              easing: Easing.inOut(Easing.cubic),
            })
          : interpolate(f, [241, 272, 285], [-15, -6, -8], {
              ...clampOpts,
              easing: Easing.out(Easing.cubic),
            });

  // =========================================================
  // 1. INTRO (Frame 0 - 24): Menggelinding masuk dari bawah
  // =========================================================
  const emakIntroProgress = interpolate(f, [0, 21], [0, 1], {
    ...clampOpts,
    easing: Easing.out(Easing.cubic),
  });
  const budiIntroProgress = interpolate(f, [3, 24], [0, 1], {
    ...clampOpts,
    easing: Easing.out(Easing.cubic),
  });

  const emakIntroBounce = spring({
    frame: Math.max(0, f - 14),
    fps: FPS,
    config: { damping: 9, stiffness: 180, mass: 0.7 },
  });
  const budiIntroBounce = spring({
    frame: Math.max(0, f - 17),
    fps: FPS,
    config: { damping: 9, stiffness: 180, mass: 0.7 },
  });

  const emakIntroY =
    interpolate(emakIntroProgress, [0, 1], [1390, 845], clampOpts) -
    Math.sin(emakIntroProgress * Math.PI) * 55;
  const budiIntroY =
    interpolate(budiIntroProgress, [0, 1], [1390, 845], clampOpts) -
    Math.sin(budiIntroProgress * Math.PI) * 55;

  const emakIntroRot = interpolate(emakIntroProgress, [0, 1], [-360, 0], clampOpts);
  const budiIntroRot = interpolate(budiIntroProgress, [0, 1], [360, 0], clampOpts);

  // Squash-stretch saat mendarat
  const emakLandSquash =
    f >= 14 && f <= 30 ? (1 - emakIntroBounce) * 0.16 : 0;
  const budiLandSquash =
    f >= 17 && f <= 33 ? (1 - budiIntroBounce) * 0.16 : 0;

  // Label nama BUDI & EMAK muncul menjelang frame 24, memudar saat punchline Emak kabur
  const labelPopIn = spring({
    frame: Math.max(0, f - 17),
    fps: FPS,
    config: { damping: 14, stiffness: 200 },
  });
  const labelFadeOut = interpolate(f, [242, 254], [1, 0], clampOpts);
  const labelOpacity = Math.min(1, labelPopIn) * labelFadeOut;

  // =========================================================
  // 2. BUDI BICARA (Frame 24 - 143) & REAKSI KAGET (241 - 300)
  // =========================================================
  const budiTalking = f >= 24 && f <= 143;
  const budiMouthRaw = budiTalking
    ? Math.max(
        0,
        0.52 +
          0.32 * Math.sin((f - 24) * 0.58) +
          0.22 * Math.sin((f - 24) * 1.13)
      )
    : 0;
  const budiTalkFade =
    interpolate(f, [24, 28], [0, 1], clampOpts) *
    interpolate(f, [139, 144], [1, 0], clampOpts);
  const budiMouthOpen = budiMouthRaw * budiTalkFade;

  const budiTalkBounce = budiTalking
    ? Math.abs(Math.sin((f - 24) * 0.34)) * 6 * budiTalkFade
    : 0;

  // Ikon cangkir kopi melayang saat Budi bicara (28 - 148)
  const coffeePop =
    interpolate(f, [28, 38], [0, 1], {
      ...clampOpts,
      easing: Easing.out(Easing.back(1.5)),
    }) * interpolate(f, [140, 150], [1, 0], clampOpts);

  // Kaget Budi (mulai frame 245 setelah dompet lepas)
  const budiShock = interpolate(f, [245, 255], [0, 1], {
    ...clampOpts,
    easing: Easing.out(Easing.cubic),
  });
  const budiJump =
    f >= 245 && f <= 264
      ? Math.sin(interpolate(f, [245, 264], [0, Math.PI], clampOpts)) * 46
      : 0;
  const budiHatLift =
    f >= 245 && f <= 268
      ? Math.sin(interpolate(f, [245, 268], [0, Math.PI], clampOpts)) * 34
      : budiShock * 6;
  const budiSweat = interpolate(f, [252, 280], [0, 1], {
    ...clampOpts,
    easing: Easing.out(Easing.quad),
  });

  // Arah lirikan mata Budi
  const budiEyeLookX =
    f < 24
      ? 0
      : f < 146
        ? interpolate(f, [24, 34, 140, 146], [0, 9, 9, 4], clampOpts)
        : f < 241
          ? interpolate(f, [146, 162, 241], [4, -8, -8], clampOpts)
          : interpolate(f, [241, 252, 285], [-8, -10, -11], clampOpts);
  const budiEyeLookY =
    f < 146
      ? interpolate(f, [24, 36, 140, 146], [0, -6, -6, 0], clampOpts)
      : interpolate(f, [241, 258, 285], [0, -7, -4], clampOpts);

  const budiEyeScale = 1 + budiShock * 0.36;
  const budiPupilScale = 1 - budiShock * 0.44;

  // Posisi & transformasi final Budi
  const budiBaseX = 515 - camX * 1.05;
  const budiY = (f < 24 ? budiIntroY : 845) - budiTalkBounce - budiJump;
  const budiScaleX =
    1 +
    budiLandSquash -
    (budiTalking ? Math.sin((f - 24) * 0.34) * 0.025 * budiTalkFade : 0) -
    (budiJump > 6 ? 0.08 : 0);
  const budiScaleY =
    1 -
    budiLandSquash +
    (budiTalking ? Math.sin((f - 24) * 0.34) * 0.025 * budiTalkFade : 0) +
    (budiJump > 6 ? 0.1 : 0);
  const budiRotation =
    f < 24
      ? budiIntroRot
      : budiTalking
        ? Math.sin((f - 24) * 0.2) * 3.5 * budiTalkFade
        : budiShock * 5;

  // =========================================================
  // 3. EMAK BICARA (Frame 156 - 241) & KABUR KE KIRI (260 - 285)
  // =========================================================
  const emakTalking = f >= 156 && f <= 241;
  const emakMouthRaw = emakTalking
    ? Math.max(
        0,
        0.5 +
          0.34 * Math.sin((f - 156) * 0.62) +
          0.2 * Math.sin((f - 156) * 1.18)
      )
    : 0;
  const emakTalkFade =
    interpolate(f, [156, 160], [0, 1], clampOpts) *
    interpolate(f, [237, 242], [1, 0], clampOpts);
  const emakMouthOpen = emakMouthRaw * emakTalkFade;
  const emakTalkBounce = emakTalking
    ? Math.abs(Math.sin((f - 156) * 0.38)) * 5.5 * emakTalkFade
    : 0;

  // Alis naik & senyum licik mulai dari antisipasi frame 148
  const emakBrowRaise = interpolate(f, [148, 162, 241, 285], [0, 1, 1, 0.85], {
    ...clampOpts,
    easing: Easing.out(Easing.cubic),
  });
  const emakSmirk = interpolate(f, [150, 164, 285], [0, 1, 1], {
    ...clampOpts,
    easing: Easing.out(Easing.cubic),
  });

  // Emak menunjuk ke kiri selama berbicara (158 - 241)
  const emakPoint =
    interpolate(f, [158, 168], [0, 1], {
      ...clampOpts,
      easing: Easing.out(Easing.back(1.6)),
    }) * interpolate(f, [236, 245], [1, 0], clampOpts);

  // Emak menangkap dompet (frame 261) lalu menggelinding senang ke cabang jalan kiri (PASAR)
  const emakCatchBounce =
    f >= 259 && f <= 267
      ? Math.sin(interpolate(f, [259, 267], [0, Math.PI], clampOpts)) * 12
      : 0;
  const emakRollAway = interpolate(f, [262, 285], [0, 1], {
    ...clampOpts,
    easing: Easing.inOut(Easing.cubic),
  });

  const emakBaseX =
    interpolate(emakRollAway, [0, 1], [205, 156], clampOpts) - camX * 1.05;
  const emakRollHop =
    emakRollAway > 0 && emakRollAway < 1
      ? Math.abs(Math.sin(emakRollAway * Math.PI * 3)) * 16
      : 0;
  const emakY =
    (f < 24
      ? emakIntroY
      : interpolate(emakRollAway, [0, 1], [845, 600], clampOpts)) -
    emakTalkBounce -
    emakCatchBounce -
    emakRollHop;

  const emakPerspectiveScale = interpolate(emakRollAway, [0, 1], [1, 0.56], clampOpts);
  const emakScaleX =
    emakPerspectiveScale *
    (1 +
      emakLandSquash +
      (emakCatchBounce > 2 ? 0.07 : 0) -
      (emakTalking ? Math.sin((f - 156) * 0.38) * 0.02 * emakTalkFade : 0));
  const emakScaleY =
    emakPerspectiveScale *
    (1 -
      emakLandSquash -
      (emakCatchBounce > 2 ? 0.06 : 0) +
      (emakTalking ? Math.sin((f - 156) * 0.38) * 0.02 * emakTalkFade : 0));

  const emakRotation =
    f < 24
      ? emakIntroRot
      : emakRollAway > 0
        ? interpolate(emakRollAway, [0, 1], [0, -360], clampOpts)
        : emakTalking
          ? Math.sin((f - 156) * 0.22) * 3 * emakTalkFade
          : 0;

  const emakEyeLookX =
    f < 24
      ? 0
      : f < 150
        ? interpolate(f, [24, 38], [0, 6], clampOpts)
        : f < 262
          ? 7
          : 6;
  const emakEyeLookY = f >= 156 ? -2 : 0;

  // =========================================================
  // 4. DOMPET COKELAT TERBANG (Frame 241 - 262, lalu ikut Emak)
  // =========================================================
  const walletFly = interpolate(f, [241, 261], [0, 1], {
    ...clampOpts,
    easing: Easing.inOut(Easing.quad),
  });
  const walletVisible = f >= 241;
  const walletOpacity = walletVisible
    ? interpolate(f, [241, 244], [0, 1], clampOpts)
    : 0;

  const walletStartX = budiBaseX - 38;
  const walletStartY = 825;
  const walletLandX = 205 - camX * 1.05 + 56;
  const walletLandY = 830;

  const walletX =
    f <= 261
      ? interpolate(walletFly, [0, 1], [walletStartX, walletLandX], clampOpts)
      : emakBaseX + 54 * emakPerspectiveScale;
  const walletY =
    f <= 261
      ? interpolate(walletFly, [0, 1], [walletStartY, walletLandY], clampOpts) -
        Math.sin(walletFly * Math.PI) * 235
      : emakY + 14 * emakPerspectiveScale;
  const walletRot =
    f <= 261
      ? interpolate(walletFly, [0, 1], [-12, -395], clampOpts)
      : -18;
  const walletScale =
    f <= 261
      ? interpolate(walletFly, [0, 0.5, 1], [0.78, 1.18, 0.92], clampOpts)
      : 0.88 * emakPerspectiveScale;

  // Kepulan debu lucu di belakang Emak saat menggelinding ke kiri
  const dustOpacity =
    f >= 263
      ? interpolate(f, [263, 268, 283, 285], [0, 0.85, 0.55, 0.55], clampOpts)
      : 0;

  // =========================================================
  // 5. CAPTION BAWAH BESAR (Tanpa emoji, teks saja)
  // =========================================================
  let captionText = "";
  let captionAccent = "#3B82F6";
  let captionOpacity = 0;
  let captionFontSize = 37;
  let captionScale = 1;

  if (frame >= 24 && frame <= 149) {
    captionText =
      "Mak, kiri pasar, kanan warung kopi. Budi pilih kanan ya?";
    captionAccent = "#3B82F6";
    captionFontSize = 36;
    captionOpacity =
      interpolate(frame, [24, 29], [0, 1], clampOpts) *
      interpolate(frame, [144, 149], [1, 0], clampOpts);
  } else if (frame >= 156 && frame <= 241) {
    captionText = "Boleh! Tapi dompetmu ikut Emak ke kiri!";
    captionAccent = "#C026D3";
    captionFontSize = 38;
    captionOpacity =
      interpolate(frame, [156, 161], [0, 1], clampOpts) *
      interpolate(frame, [238, 241], [1, 0], clampOpts);
  } else if (frame >= 242) {
    captionText = "DOMPETNYA IKUT EMAK!";
    captionAccent = "#EF4444";
    captionFontSize = 46;
    captionOpacity = interpolate(frame, [242, 246], [0, 1], clampOpts);
    const punchPop = spring({
      frame: Math.max(0, Math.min(frame, FREEZE_FRAME) - 242),
      fps: FPS,
      config: { damping: 10, stiffness: 260, mass: 0.6 },
    });
    captionScale = interpolate(punchPop, [0, 1], [0.82, 1], clampOpts);
  }

  // Efek freeze comic frame ringan di 15 frame terakhir (285 - 300)
  const freezePop = interpolate(frame, [FREEZE_FRAME, FREEZE_FRAME + 4], [0, 1], {
    ...clampOpts,
    easing: Easing.out(Easing.cubic),
  });

  const sceneScale = 1 + freezePop * 0.022;

  return (
    <AbsoluteFill style={{ backgroundColor: "#48B5F0", overflow: "hidden" }}>
      {/* Audio */}
      <Sequence from={24}>
        <Audio src={staticFile("budi.mp3")} />
      </Sequence>
      <Sequence from={156}>
        <Audio src={staticFile("emak.mp3")} />
      </Sequence>

      {/* Dunia Visual Utama */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${sceneScale})`,
          transformOrigin: "50% 60%",
        }}
      >
        <BackgroundScene frame={f} camX={camX} />

        {/* Layer Karakter, Bayangan, Properti & Label Nama */}
        <svg
          width="720"
          height="1280"
          viewBox="0 0 720 1280"
          style={{ position: "absolute", inset: 0 }}
        >
          {/* Bayangan Aspal Emak */}
          <ellipse
            cx={emakBaseX}
            cy={
              f < 24
                ? 946
                : interpolate(emakRollAway, [0, 1], [946, 656], clampOpts)
            }
            rx={88 * emakPerspectiveScale}
            ry={20 * emakPerspectiveScale}
            fill="rgba(15, 23, 42, 0.32)"
            opacity={interpolate(emakY, [900, 1200], [1, 0.1], clampOpts)}
          />

          {/* Bayangan Aspal Budi */}
          <ellipse
            cx={budiBaseX}
            cy={946}
            rx={88 - budiJump * 0.35}
            ry={20 - budiJump * 0.08}
            fill="rgba(15, 23, 42, 0.32)"
            opacity={interpolate(budiY, [900, 1200], [1, 0.1], clampOpts)}
          />

          {/* Kepulan Debu saat Emak Menggelinding ke Kiri */}
          {dustOpacity > 0.01 && (
            <g opacity={dustOpacity}>
              <circle
                cx={emakBaseX + 58}
                cy={emakY + 52}
                r={18}
                fill="#E2E8F0"
              />
              <circle
                cx={emakBaseX + 82}
                cy={emakY + 64}
                r={14}
                fill="#F1F5F9"
              />
              <circle
                cx={emakBaseX + 102}
                cy={emakY + 76}
                r={10}
                fill="#FFFFFF"
              />
            </g>
          )}

          {/* Garis Lintasan Gerak Dompet saat Terbang */}
          {f >= 242 && f <= 263 && (
            <path
              d={`M ${walletStartX} ${walletStartY - 10} Q ${(walletStartX + walletLandX) / 2} 595 ${walletX} ${walletY}`}
              fill="none"
              stroke="#FEF08A"
              strokeWidth="6"
              strokeDasharray="14 14"
              strokeLinecap="round"
              opacity={interpolate(f, [242, 248, 258, 263], [0, 0.85, 0.85, 0], clampOpts)}
            />
          )}

          {/* Karakter Emak (di Kiri) */}
          <EmakBall
            x={emakBaseX}
            y={emakY}
            scaleX={emakScaleX}
            scaleY={emakScaleY}
            rotation={emakRotation}
            eyeLookX={emakEyeLookX}
            eyeLookY={emakEyeLookY}
            browRaise={emakBrowRaise}
            smirkAmount={emakSmirk}
            mouthOpen={emakMouthOpen}
            pointProgress={emakPoint}
            frame={f}
          />

          {/* Karakter Budi (di Kanan) */}
          <BudiBall
            x={budiBaseX}
            y={budiY}
            scaleX={budiScaleX}
            scaleY={budiScaleY}
            rotation={budiRotation}
            eyeLookX={budiEyeLookX}
            eyeLookY={budiEyeLookY}
            eyeScale={budiEyeScale}
            pupilScale={budiPupilScale}
            mouthOpen={budiMouthOpen}
            shocked={budiShock}
            hatLift={budiHatLift}
            sweatProgress={budiSweat}
            frame={f}
          />

          {/* Ikon Cangkir Kopi Melayang saat Budi Bicara */}
          <FloatingCoffeeIcon
            x={budiBaseX + 76}
            y={658}
            progress={coffeePop}
            frame={f}
          />

          {/* Dompet Cokelat Terbang dari Budi ke Emak lalu Ikut Emak */}
          <BrownWallet
            x={walletX}
            y={walletY}
            rotation={walletRot}
            scale={walletScale}
            opacity={walletOpacity}
          />

          {/* Label Nama EMAK & BUDI */}
          <NameBadge
            label="EMAK"
            x={emakBaseX}
            y={984}
            bgColor="#9333EA"
            borderColor="#0F172A"
            progress={labelOpacity}
          />
          <NameBadge
            label="BUDI"
            x={budiBaseX}
            y={984}
            bgColor="#2563EB"
            borderColor="#0F172A"
            progress={labelOpacity}
          />
        </svg>
      </div>

      {/* Bingkai Freeze Komedi Halus di Akhir (Frame 285 - 300) */}
      {freezePop > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            boxShadow: `inset 0 0 0 ${Math.round(freezePop * 10)}px rgba(254, 240, 138, 0.85)`,
            background:
              "radial-gradient(circle at 50% 52%, rgba(0,0,0,0) 58%, rgba(15,23,42,0.22) 100%)",
            opacity: freezePop,
          }}
        />
      )}

      {/* Kotak Caption Semi-Transparan Bawah */}
      {captionOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 26,
            right: 26,
            bottom: 34,
            display: "flex",
            justifyContent: "center",
            opacity: captionOpacity,
            transform: `scale(${captionScale})`,
            transformOrigin: "50% 100%",
          }}
        >
          <div
            style={{
              width: "100%",
              minHeight: 162,
              backgroundColor: "rgba(15, 23, 42, 0.82)",
              borderRadius: 28,
              border: `4px solid ${captionAccent}`,
              boxShadow: "0 12px 28px rgba(0, 0, 0, 0.42)",
              padding: "22px 28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: captionFontSize,
                fontWeight: 900,
                lineHeight: 1.24,
                color: "#FFFFFF",
                WebkitTextStroke: "2.5px #000000",
                paintOrder: "stroke fill",
                textShadow:
                  "-3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000, 0 5px 10px rgba(0,0,0,0.75)",
                letterSpacing: "0.4px",
              }}
            >
              {captionText}
            </div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
