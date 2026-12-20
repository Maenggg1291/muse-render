import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep18 — The Skaters on Blackwater Pond Who Circle After Midnight.
// Night File 2.5D layered parallax fog/forest, night-blue palette + lantern amber #ffb84d.

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pulse = (f: number, s: number) =>
  0.92 + 0.055 * Math.sin(f * 0.08 + s) + 0.025 * Math.sin(f * 0.15 + s * 2.1);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

type Cam = { x: number; y: number; z: number };
// Distinct pan/zoom direction per beat
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-24, 22, 10, -8, 1.0, 1.06],
  pond: [32, -30, -8, 10, 1.01, 1.09],
  shore: [-22, 24, 14, -12, 1.02, 1.08],
  skaters: [20, -24, -6, 8, 1.03, 1.11],
  ice: [-28, 26, 12, -14, 1.02, 1.1],
  cabin: [16, -18, -10, 12, 1.0, 1.07],
  ring: [-16, 14, 8, -10, 1.03, 1.12],
  lantern: [14, -12, 16, -18, 1.01, 1.09],
  tracks: [-26, 28, -8, 10, 1.02, 1.08],
  thaw: [24, -22, 10, -12, 1.0, 1.08],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.pond;
  const e = 0.35 * clamp01(frame / Math.max(1, dur)) + 0.65 * smooth(frame / Math.max(1, dur));
  return {
    x: c[0] + (c[1] - c[0]) * e,
    y: c[2] + (c[3] - c[2]) * e,
    z: c[4] + (c[5] - c[4]) * e,
  };
};

const Layer: React.FC<{
  cam: Cam;
  depth: number;
  filter?: string;
  opacity?: number;
  children: React.ReactNode;
}> = ({ cam, depth, filter, opacity, children }) => (
  <g
    transform={`translate(${960 - cam.x * depth} ${540 - cam.y * depth}) scale(${Math.max(
      0.5,
      1 + (cam.z - 1) * depth
    )}) translate(-960 -540)`}
    filter={filter}
    opacity={opacity}
  >
    {children}
  </g>
);

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#040914" />
      <stop offset="58%" stopColor="#0c1b31" />
      <stop offset="100%" stopColor="#192e47" />
    </linearGradient>
    <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1d2c40" />
      <stop offset="56%" stopColor="#465b73" />
      <stop offset="100%" stopColor="#8594a6" />
    </linearGradient>
    <linearGradient id="thawSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#162231" />
      <stop offset="60%" stopColor="#32465b" />
      <stop offset="100%" stopColor="#5d7287" />
    </linearGradient>
    <linearGradient id="blackIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0a1626" />
      <stop offset="48%" stopColor="#12243b" />
      <stop offset="100%" stopColor="#07111e" />
    </linearGradient>
    <linearGradient id="dawnIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#20344b" />
      <stop offset="52%" stopColor="#2f4761" />
      <stop offset="100%" stopColor="#17273a" />
    </linearGradient>
    <linearGradient id="meltWater" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0b1826" />
      <stop offset="55%" stopColor="#16293d" />
      <stop offset="100%" stopColor="#08121c" />
    </linearGradient>
    <linearGradient id="snowBank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#b8cae0" />
      <stop offset="100%" stopColor="#657b94" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ebe1ca" />
      <stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.88" />
      <stop offset="42%" stopColor="#ff9a2e" stopOpacity="0.34" />
      <stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="coldGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#a7d2ff" stopOpacity="0.7" />
      <stop offset="50%" stopColor="#6aa2e0" stopOpacity="0.25" />
      <stop offset="100%" stopColor="#6aa2e0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8eef7" stopOpacity="0.52" />
      <stop offset="100%" stopColor="#e8eef7" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="amberBeam" x1="0" y1="0" x2="1" y2="0.25">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.55" />
      <stop offset="55%" stopColor="#ff9e33" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#ff9e33" stopOpacity="0" />
    </linearGradient>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6" />
    </filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="14" />
    </filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="28" />
    </filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 18, n = 135, op = 0.82 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({
    x: rnd() * 2140 - 110,
    y: rnd() * 540 - 40,
    r: 0.8 + rnd() * 1.9,
    o: 0.25 + rnd() * 0.75,
  }));
  return (
    <g opacity={op}>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />
      ))}
    </g>
  );
};

const Moon: React.FC<{ x?: number; y?: number; r?: number; op?: number }> = ({
  x = 1520,
  y = 165,
  r = 58,
  op = 1,
}) => (
  <g opacity={op}>
    <circle cx={x} cy={y} r={r * 2.7} fill="url(#moonGlow)" />
    <circle cx={x} cy={y} r={r} fill="#e6ecf4" />
    <circle cx={x - r * 0.32} cy={y - r * 0.16} r={r * 0.16} fill="#c4cfde" opacity="0.68" />
    <circle cx={x + r * 0.26} cy={y + r * 0.3} r={r * 0.12} fill="#c4cfde" opacity="0.58" />
  </g>
);

const Sky: React.FC<{ mode?: "night" | "dawn" | "thaw" }> = ({ mode = "night" }) => (
  <g>
    <rect
      x="-260"
      y="-160"
      width="2440"
      height="1400"
      fill={mode === "dawn" ? "url(#dawnSky)" : mode === "thaw" ? "url(#thawSky)" : "url(#sky)"}
    />
    {mode === "night" && <Stars />}
  </g>
);

const SpruceBand: React.FC<{ seed: number; baseY: number; h: number; color: string; op?: number }> = ({
  seed,
  baseY,
  h,
  color,
  op = 1,
}) => {
  const rnd = mulberry32(seed);
  const trees: React.ReactNode[] = [];
  let x = -180;
  let i = 0;
  while (x < 2140) {
    const th = h * (0.62 + rnd() * 0.6);
    const tw = th * (0.36 + rnd() * 0.14);
    const cx = x + tw / 2;
    trees.push(
      <g key={i} fill={color}>
        <polygon points={`${cx},${baseY - th} ${cx - tw / 2},${baseY - th * 0.34} ${cx + tw / 2},${baseY - th * 0.34}`} />
        <polygon points={`${cx},${baseY - th * 0.8} ${cx - tw * 0.62},${baseY - th * 0.1} ${cx + tw * 0.62},${baseY - th * 0.1}`} />
        <polygon points={`${cx},${baseY - th * 0.56} ${cx - tw * 0.72},${baseY} ${cx + tw * 0.72},${baseY}`} />
      </g>
    );
    x += tw * (0.5 + rnd() * 0.34);
    i++;
  }
  return (
    <g opacity={op}>
      <rect x="-240" y={baseY - 4} width="2420" height="420" fill={color} />
      {trees}
    </g>
  );
};

const BirchClump: React.FC<{ x: number; y: number; s?: number; op?: number }> = ({ x, y, s = 1, op = 0.88 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
    {[-38, -6, 30].map((ox, i) => (
      <g key={i}>
        <path
          d={`M${ox},0 Q${ox + (i - 1) * 14},-190 ${ox + (i - 1) * 26},-390`}
          stroke="#c8d4e2"
          strokeWidth={13 - i * 1.5}
          fill="none"
          strokeLinecap="round"
        />
        {[-60, -135, -215, -295].map((by, j) => (
          <line
            key={j}
            x1={ox + (i - 1) * j * 4 - 5}
            y1={by}
            x2={ox + (i - 1) * j * 4 + 6}
            y2={by - 3}
            stroke="#2a3542"
            strokeWidth="3"
          />
        ))}
      </g>
    ))}
  </g>
);

const Fog: React.FC<{ frame: number; y?: number; op?: number; speed?: number; tint?: string; seed?: number }> = ({
  frame,
  y = 760,
  op = 0.48,
  speed = 0.55,
  tint = "#b8cade",
  seed = 41,
}) => {
  const rnd = mulberry32(seed);
  const blobs = Array.from({ length: 16 }, () => ({
    bx: rnd() * 2400 - 300,
    by: y + (rnd() - 0.5) * 150,
    rx: 240 + rnd() * 380,
    ry: 32 + rnd() * 54,
    ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur28)" opacity={op}>
      {blobs.map((b, i) => {
        const drift = ((frame * speed * (0.7 + (i % 5) * 0.14) + b.ph * 120) % 2800) - 500;
        return (
          <ellipse
            key={i}
            cx={b.bx + drift * 0.25}
            cy={b.by + Math.sin(frame * 0.01 + b.ph) * 12}
            rx={b.rx}
            ry={b.ry}
            fill={tint}
          />
        );
      })}
    </g>
  );
};

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 108 }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 9 }, (_, i) => ({
    x: i % 2 === 0 ? -70 + rnd() * 310 : 1670 + rnd() * 310,
    y: rnd() * 960,
    len: 260 + rnd() * 410,
    ang: i % 2 === 0 ? 16 + rnd() * 30 : 134 + rnd() * 30,
    ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.54">
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.016 + b.ph) * 9;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len;
        const y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 13 }, (_, j) => {
          const t = j / 12;
          const nx = b.x + (x2 - b.x) * t;
          const ny = b.y + (y2 - b.y) * t;
          const nl = 54 * (1 - t * 0.55);
          return (
            <line
              key={j}
              x1={nx}
              y1={ny}
              x2={nx + (b.x < 960 ? nl * 0.55 : -nl * 0.55)}
              y2={ny + nl}
              stroke="#050e19"
              strokeWidth="7"
              strokeLinecap="round"
            />
          );
        });
        return (
          <g key={i}>
            <line x1={b.x} y1={b.y} x2={x2} y2={y2} stroke="#040b14" strokeWidth="17" strokeLinecap="round" />
            {needles}
          </g>
        );
      })}
    </g>
  );
};

const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({
  frame,
  n = 140,
  op = 0.78,
  speed = 2.1,
}) => {
  const rnd = mulberry32(1826);
  const flakes = Array.from({ length: n }, () => ({
    x: rnd() * 2200 - 140,
    y: rnd() * 1200,
    r: 1.4 + rnd() * 3.8,
    ph: rnd() * 6.28,
    v: 0.6 + rnd() * 0.9,
  }));
  return (
    <g opacity={op}>
      {flakes.map((f, i) => {
        const y = ((f.y + frame * speed * f.v) % 1240) - 80;
        const x = f.x + Math.sin(frame * 0.02 + f.ph) * 24 + ((frame * 0.32 * f.v) % 180);
        return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.42 + (i % 5) * 0.11} />;
      })}
    </g>
  );
};

const Lantern: React.FC<{
  x: number;
  y: number;
  s?: number;
  frame: number;
  dim?: number;
  frosted?: boolean;
}> = ({ x, y, s = 1, frame, dim = 1, frosted = false }) => {
  const p = pulse(frame, x * 0.01) * dim;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="0" r={frosted ? 105 : 165} fill={frosted ? "url(#coldGlow)" : "url(#amberGlow)"} opacity={(frosted ? 0.5 : 0.88) * p} />
      <path d="M-32,-58 Q0,-92 32,-58" fill="none" stroke="#1e150f" strokeWidth="7" />
      <rect x="-38" y="-58" width="76" height="14" rx="5" fill="#2a1f14" />
      <rect x="-32" y="-44" width="64" height="86" rx="9" fill={frosted ? "#5d7b9c" : "#ffb84d"} opacity={frosted ? 0.68 : 0.92 * p} />
      {frosted ? (
        <ellipse cx="0" cy="18" rx="8" ry="13" fill="#82c2ff" opacity={0.85 * pulse(frame, 9)} />
      ) : (
        <ellipse cx="0" cy="2" rx="15" ry="30" fill="#fff2c8" opacity={0.96 * p} />
      )}
      <rect x="-32" y="-44" width="64" height="86" rx="9" fill="none" stroke="#241a12" strokeWidth="7" />
      <line x1="-11" y1="-44" x2="-11" y2="42" stroke="#241a12" strokeWidth="5" />
      <line x1="11" y1="-44" x2="11" y2="42" stroke="#241a12" strokeWidth="5" />
      <rect x="-40" y="42" width="80" height="15" rx="5" fill="#2a1f14" />
    </g>
  );
};

// Cedar pulley post with iron arm, hemp rope, waist-high brass cleat, and hanging storm lantern
const CedarLanternPost: React.FC<{
  x: number;
  y: number;
  s?: number;
  frame: number;
  lanternDrop?: number; // 0 = top arm, 1 = lowered to waist
  dim?: number;
  frosted?: boolean;
  beam?: number;
}> = ({ x, y, s = 1, frame, lanternDrop = 0, dim = 1, frosted = false, beam = 0 }) => {
  const lanternY = -365 + lanternDrop * 225;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* snow pile at base */}
      <ellipse cx="0" cy="6" rx="54" ry="15" fill="#c7d8ea" opacity="0.88" />
      {/* main cedar timber post */}
      <rect x="-15" y="-440" width="30" height="448" rx="4" fill="#2c2119" stroke="#17100c" strokeWidth="4" />
      <line x1="-5" y1="-430" x2="-5" y2="0" stroke="#3c2d22" strokeWidth="4" opacity="0.55" />
      {/* iron pulley arm */}
      <path d="M12,-420 L118,-420 L118,-404 L12,-404 Z" fill="#1b2028" />
      <path d="M12,-358 L78,-412" stroke="#1b2028" strokeWidth="9" />
      <circle cx="102" cy="-406" r="11" fill="#3a4350" stroke="#151920" strokeWidth="4" />
      {/* hemp rope from cleat up to pulley and down to lantern */}
      <line x1="-18" y1="-155" x2="-18" y2="-414" stroke="#b9a37d" strokeWidth="4.5" />
      <line x1="-18" y1="-414" x2="102" y2="-414" stroke="#b9a37d" strokeWidth="4.5" />
      <line x1="102" y1="-406" x2="102" y2={lanternY - 52} stroke="#b9a37d" strokeWidth="4.5" />
      {/* waist-high brass cleat */}
      <rect x="-28" y="-168" width="18" height="36" rx="3" fill="#c89b44" stroke="#4f3a15" strokeWidth="2.5" />
      <line x1="-38" y1="-156" x2="-14" y2="-144" stroke="#c89b44" strokeWidth="6" strokeLinecap="round" />
      {/* warm reflector beam when hoisted */}
      {beam > 0.02 && (
        <polygon
          points={`102,${lanternY - 24} 840,${lanternY - 190} 920,${lanternY + 340} 102,${lanternY + 32}`}
          fill="url(#amberBeam)"
          opacity={beam * pulse(frame, 3)}
        />
      )}
      <Lantern x={102} y={lanternY} s={0.78} frame={frame} dim={dim} frosted={frosted} />
    </g>
  );
};

// Hemlock boundary stake along south bank
const HemlockStake: React.FC<{ x: number; y: number; s?: number; tilt?: number }> = ({
  x,
  y,
  s = 1,
  tilt = 0,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${tilt})`}>
    <ellipse cx="0" cy="4" rx="22" ry="7" fill="#465c75" opacity="0.55" />
    <polygon points="-8,4 -6,-74 0,-84 6,-74 8,4" fill="#3a2b20" stroke="#1a120d" strokeWidth="3" />
    <rect x="-7" y="-66" width="14" height="12" fill="#d9e4f0" opacity="0.82" />
  </g>
);

// Cedar warming cabin on the south shore
const WarmingCabin: React.FC<{ x: number; y: number; s?: number; frame: number; lit?: boolean }> = ({
  x,
  y,
  s = 1,
  frame,
  lit = true,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {lit && <circle cx="0" cy="-160" r="280" fill="url(#amberGlow)" opacity={0.38 * pulse(frame, 2)} />}
    <rect x="-210" y="-230" width="420" height="230" fill="#2d221b" stroke="#16100c" strokeWidth="7" />
    {[0, 1, 2, 3, 4].map((i) => (
      <line key={i} x1="-210" y1={-230 + i * 46} x2="210" y2={-230 + i * 46} stroke="#1d1510" strokeWidth="5" />
    ))}
    <polygon points="-255,-230 0,-365 255,-230" fill="#1e1713" />
    <polygon points="-255,-230 0,-365 255,-230 212,-230 0,-328 -212,-230" fill="#d5e2ef" opacity="0.92" />
    {/* stovepipe chimney */}
    <rect x="115" y="-355" width="26" height="90" fill="#262c34" />
    <path
      d="M128,-360 Q112,-420 144,-470 Q168,-510 150,-560"
      fill="none"
      stroke="#b7c8db"
      strokeWidth="16"
      strokeLinecap="round"
      opacity="0.28"
    />
    {/* door */}
    <rect x="-135" y="-175" width="88" height="175" fill="#1d1612" stroke="#100b08" strokeWidth="6" />
    <circle cx="-62" cy="-86" r="6" fill="#c89b44" />
    {/* warm frosted window */}
    <rect
      x="35"
      y="-172"
      width="115"
      height="102"
      fill={lit ? "#ffb84d" : "#111e2e"}
      opacity={lit ? 0.85 * pulse(frame, 4) : 1}
      stroke="#140f0b"
      strokeWidth="8"
    />
    <line x1="92" y1="-172" x2="92" y2="-70" stroke="#140f0b" strokeWidth="6" />
    <line x1="35" y1="-121" x2="150" y2="-121" stroke="#140f0b" strokeWidth="6" />
  </g>
);

// Silent dark skater silhouette in vintage wool greatcoat, knit cap, and iron clamp blades
const SkaterSilhouette: React.FC<{
  x: number;
  y: number;
  s?: number;
  op?: number;
  flip?: boolean;
  glide?: number;
  raiseArm?: number; // 0 = arm down, 1 = raised gloved hand
}> = ({ x, y, s = 1, op = 0.94, flip = false, glide = 0, raiseArm = 0 }) => {
  const lean = glide * 4;
  const armAngle = -14 - raiseArm * 112;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s}) rotate(${lean})`} opacity={op}>
      {/* faint reflection on black ice */}
      <ellipse cx="0" cy="8" rx="34" ry="8" fill="#03070e" opacity="0.65" />
      <g fill="#050b14">
        {/* knit winter cap & shadowed head */}
        <circle cx="0" cy="-194" r="20" />
        <path d="M-21,-200 Q0,-226 21,-200 L18,-190 Q0,-196 -18,-190 Z" fill="#0d1624" />
        {/* high turned collar & long dark wool greatcoat */}
        <path d="M-20,-176 L20,-176 L34,-34 Q0,-22 -34,-34 Z" />
        {/* rear arm */}
        <path d="M-16,-162 Q-46,-116 -42,-72 L-26,-68 Q-28,-108 -8,-144 Z" />
        {/* front / raising arm */}
        <g transform={`translate(14 -160) rotate(${armAngle})`}>
          <path d="M0,0 Q18,38 14,88 L-2,86 Q2,40 -12,8 Z" />
          {/* gloved hand */}
          <ellipse cx="6" cy="92" rx="9" ry="11" fill="#0b1320" />
        </g>
        {/* legs & skating stride */}
        <path d="M-14,-36 L-24,4 L-10,6 L-2,-34 Z" />
        <path d="M6,-36 L22,2 L34,0 L16,-34 Z" />
      </g>
      {/* iron clamp skate blades glinting faintly in moonlight */}
      <path d="M-32,8 L-4,8 Q4,8 8,2" fill="none" stroke="#9eb6cf" strokeWidth="3.2" opacity="0.82" />
      <path d="M12,6 L42,6 Q48,6 52,0" fill="none" stroke="#9eb6cf" strokeWidth="3.2" opacity="0.82" />
    </g>
  );
};

// Animated ring of 11 dark silent skaters gliding counterclockwise along an ellipse
const SkaterRing: React.FC<{
  frame: number;
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  count?: number;
  speed?: number;
  baseScale?: number;
  op?: number;
}> = ({
  frame,
  cx = 960,
  cy = 770,
  rx = 520,
  ry = 112,
  count = 11,
  speed = 0.0085,
  baseScale = 0.84,
  op = 0.94,
}) => {
  const items = Array.from({ length: count }, (_, i) => {
    // Counterclockwise motion (decreasing angle in screen coordinates moves right at bottom, left at top)
    const ang = (i / count) * Math.PI * 2 - frame * speed;
    const x = cx + Math.cos(ang) * rx;
    const y = cy + Math.sin(ang) * ry;
    const depthFactor = 0.68 + ((Math.sin(ang) + 1) / 2) * 0.44;
    const movingLeft = Math.sin(ang) < 0;
    const glide = Math.sin(frame * 0.06 + i * 1.3);
    return { i, x, y, s: baseScale * depthFactor, flip: movingLeft, glide, op: op * (0.65 + depthFactor * 0.35) };
  }).sort((a, b) => a.y - b.y);

  return (
    <g>
      {items.map((sk) => (
        <SkaterSilhouette
          key={sk.i}
          x={sk.x}
          y={sk.y}
          s={sk.s}
          flip={sk.flip}
          glide={sk.glide}
          op={sk.op}
        />
      ))}
    </g>
  );
};

// Frozen pond ice surface + sunken skate ring + moonlight sheen
const FrozenPondSurface: React.FC<{
  topY?: number;
  ringCx?: number;
  ringCy?: number;
  ringRx?: number;
  ringRy?: number;
  dawn?: boolean;
}> = ({ topY = 630, ringCx = 960, ringCy = 785, ringRx = 540, ringRy = 118, dawn = false }) => (
  <g>
    <rect x="-260" y={topY} width="2440" height={1240 - topY} fill={dawn ? "url(#dawnIce)" : "url(#blackIce)"} />
    {/* moonlit sheen across obsidian ice */}
    <ellipse cx="1450" cy={topY + 130} rx="260" ry="70" fill="#c7d8ec" opacity={dawn ? 0.14 : 0.12} filter="url(#blur14)" />
    <ellipse cx="960" cy={ringCy} rx={ringRx * 1.18} ry={ringRy * 1.25} fill="#050c17" opacity="0.45" />
    {/* deep pale carved skate ring grooves */}
    <ellipse
      cx={ringCx}
      cy={ringCy}
      rx={ringRx}
      ry={ringRy}
      fill="none"
      stroke="#9eb7d2"
      strokeWidth="6"
      opacity={dawn ? 0.62 : 0.44}
    />
    <ellipse
      cx={ringCx}
      cy={ringCy}
      rx={ringRx - 11}
      ry={ringRy - 3}
      fill="none"
      stroke="#dce8f5"
      strokeWidth="2.5"
      opacity={dawn ? 0.55 : 0.38}
      strokeDasharray="46 14 90 10"
    />
    <ellipse
      cx={ringCx}
      cy={ringCy}
      rx={ringRx + 9}
      ry={ringRy + 2.5}
      fill="none"
      stroke="#7a95b3"
      strokeWidth="2.2"
      opacity="0.34"
    />
  </g>
);

// Shared 2.5D layered exterior wrapper: Sky + Moon -> Far Spruce (near-still) -> Mid Spruce -> Sharp Subject -> Fog IN FRONT -> Blurred Foreground Branches (fastest) -> Snowfall
const NightPondBase: React.FC<{
  frame: number;
  dur: number;
  kind: string;
  skyMode?: "night" | "dawn" | "thaw";
  snow?: boolean;
  fogOp?: number;
  children: React.ReactNode;
}> = ({ frame, dur, kind, skyMode = "night", snow = true, fogOp = 0.44, children }) => {
  const cam = getCam(kind, frame, dur);
  return (
    <g>
      <Sky mode={skyMode} />
      {skyMode === "night" && <Moon />}
      {skyMode === "dawn" && <Moon x={380} y={190} r={44} op={0.35} />}
      <Layer cam={cam} depth={0.22}>
        <SpruceBand seed={19} baseY={605} h={285} color={skyMode === "night" ? "#091828" : "#1c2d3e"} op={0.95} />
      </Layer>
      <Layer cam={cam} depth={0.52}>
        <SpruceBand seed={83} baseY={665} h={340} color={skyMode === "night" ? "#07151a" : "#14242b"} />
        <BirchClump x={230} y={668} s={0.82} op={0.55} />
        <BirchClump x={1690} y={662} s={0.86} op={0.55} />
      </Layer>
      <Layer cam={cam} depth={1}>
        {children}
      </Layer>
      {/* Fog crossing IN FRONT of subject */}
      <Fog
        frame={frame}
        y={805}
        op={fogOp}
        speed={0.58}
        tint={skyMode === "dawn" ? "#cad7e6" : "#b2c5db"}
      />
      {/* Blurred foreground branches moving fastest */}
      <Layer cam={cam} depth={1.72}>
        <ForegroundBranches frame={frame} />
      </Layer>
      {snow && <Snowfall frame={frame} n={135} op={0.76} speed={2.1} />}
    </g>
  );
};

// ---------------- 11 DISTINCT EP18 SCENES ----------------

// 1 & 11: casewall — Blackwater Pond Case File
const CasewallScene: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({
  frame,
  dur,
  closing = false,
}) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 295, y: 295, r: -4, label: "BLACKWATER POND", kind: "pond" },
    { x: 635, y: 248, r: 3, label: "THE SKATERS", kind: "skaters" },
    { x: 970, y: 306, r: -2, label: "BLACK ICE", kind: "ice" },
    { x: 1305, y: 252, r: 4, label: "WARMING CABIN", kind: "cabin" },
    { x: 1625, y: 312, r: -3, label: "SHORE LANTERN", kind: "lantern" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#0d131d" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#182332" opacity="0.58" />
      <Layer cam={cam} depth={1}>
        <text
          x="960"
          y="148"
          textAnchor="middle"
          fontFamily="Georgia, serif"
          fontSize="52"
          letterSpacing="6"
          fill="#eae3d2"
        >
          CASE FILE - BLACKWATER POND
        </text>
        <line x1="360" y1="164" x2="1560" y2="164" stroke="#8f322c" strokeWidth="4" />

        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 56}) rotate(${c.r})`}>
            <rect x="-134" y="-118" width="268" height="302" fill="#eae5d8" />
            <rect x="-116" y="-100" width="232" height="218" fill="#0a182b" />
            {c.kind === "pond" && (
              <g>
                <rect x="-116" y="-100" width="232" height="110" fill="#0d1e36" />
                <circle cx="62" cy="-64" r="16" fill="#e5edf7" />
                <polygon points="-116,12 -74,-34 -34,12 18,-42 64,12 116,-24 116,12" fill="#07131a" />
                <ellipse cx="0" cy="64" rx="84" ry="26" fill="none" stroke="#9eb7d2" strokeWidth="3.5" opacity="0.8" />
              </g>
            )}
            {c.kind === "skaters" && (
              <g>
                <ellipse cx="0" cy="66" rx="88" ry="26" fill="none" stroke="#7e9bb8" strokeWidth="2.5" opacity="0.55" />
                <SkaterSilhouette x={-56} y={76} s={0.38} op={0.95} />
                <SkaterSilhouette x={0} y={62} s={0.44} op={0.98} />
                <SkaterSilhouette x={58} y={78} s={0.38} flip op={0.95} />
              </g>
            )}
            {c.kind === "ice" && (
              <g>
                <rect x="-116" y="-100" width="232" height="218" fill="#0a1829" />
                <path d="M-98,84 Q-10,16 98,-64" stroke="#b9d1ea" strokeWidth="3" fill="none" opacity="0.85" />
                <path d="M-86,98 Q0,30 104,-48" stroke="#85a2c0" strokeWidth="2" fill="none" opacity="0.65" />
                <path d="M-12,18 L-68,-34 M-12,18 L48,54 M22,-10 L-22,-72" stroke="#dce9f7" strokeWidth="2.2" opacity="0.7" />
              </g>
            )}
            {c.kind === "cabin" && (
              <g transform="translate(0 86) scale(0.36)">
                <WarmingCabin x={0} y={0} frame={frame} lit />
              </g>
            )}
            {c.kind === "lantern" && (
              <g>
                <rect x="-12" y="-92" width="16" height="206" fill="#2c2119" />
                <rect x="-4" y="-82" width="52" height="8" fill="#1a1f27" />
                <Lantern x={34} y={-24} s={0.54} frame={frame} />
              </g>
            )}
            <text
              x="0"
              y="156"
              textAnchor="middle"
              fontFamily="Georgia, serif"
              fontSize="23"
              letterSpacing="2"
              fill="#2f2c27"
            >
              {c.label}
            </text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" />
            <circle cx="-4" cy="-122" r="4" fill="#ebaba5" />
          </g>
        ))}

        {/* red evidence string */}
        <polyline
          points="295,233 635,186 970,244 1305,190 1625,250"
          fill="none"
          stroke="#b03a32"
          strokeWidth="4"
          opacity="0.86"
        />
        <polyline
          points="295,233 970,244 1625,250"
          fill="none"
          stroke="#b03a32"
          strokeWidth="2.8"
          opacity="0.52"
        />

        {/* Martin Halstead's three rules card */}
        <g transform="translate(615 748) rotate(-1.8)">
          <rect x="-395" y="-122" width="790" height="244" fill="url(#paper)" stroke="#8c7755" strokeWidth="4" />
          <text x="0" y="-72" textAnchor="middle" fontFamily="Georgia, serif" fontSize="31" fill="#473824">
            BLACKWATER POND RULES — M. HALSTEAD
          </text>
          <text x="0" y="-18" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#52432e">
            1. Never step onto the ice after midnight.
          </text>
          <text x="0" y="30" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#52432e">
            2. Never wave back to anyone in the ring.
          </text>
          <text x="0" y="78" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#52432e">
            3. Never let the south bank lantern go dark before dawn.
          </text>
        </g>

        {/* warning stamp */}
        <g transform={`translate(1415 748) rotate(${closing ? -7 : -5})`}>
          <rect x="-335" y="-64" width="670" height="128" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.92" />
          <text
            x="0"
            y="16"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="39"
            letterSpacing="3"
            fill="#cc5148"
          >
            {closing ? "DO NOT WAVE BACK" : "AFTER MIDNIGHT"}
          </text>
        </g>

        <Lantern x={165} y={885} s={0.92} frame={frame} />
        <Lantern x={1755} y={885} s={0.92} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.24} speed={0.42} />
    </g>
  );
};

// 2: pond — Wide establishing view of Blackwater Pond and sunken skate ring
const PondScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <NightPondBase frame={frame} dur={dur} kind="pond" fogOp={0.42}>
    <FrozenPondSurface topY={645} ringCx={960} ringCy={810} ringRx={540} ringRy={112} />
    {/* snowy curving shorebanks on left & right */}
    <path d="M-240,655 Q190,690 420,1080 L-240,1080 Z" fill="url(#snowBank)" opacity="0.9" />
    <path d="M2160,655 Q1720,695 1490,1080 L2160,1080 Z" fill="url(#snowBank)" opacity="0.9" />
    {/* distant warming cabin & shore lantern on far south bank */}
    <WarmingCabin x={300} y={715} s={0.48} frame={frame} lit />
    <CedarLanternPost x={470} y={765} s={0.54} frame={frame} beam={0.32} />
    {/* split log bench on right snow slope */}
    <g transform="translate(1580 865)">
      <rect x="-85" y="-12" width="170" height="22" rx="6" fill="#3a2a1e" />
      <rect x="-65" y="10" width="20" height="28" fill="#251a12" />
      <rect x="45" y="10" width="20" height="28" fill="#251a12" />
      <path d="M-85,-12 Q0,-22 85,-12 L85,-4 Q0,-12 -85,-4 Z" fill="#d8e4f0" opacity="0.85" />
    </g>
  </NightPondBase>
);

// 3: shore — South bank with 6 hemlock stakes, split-log bench, cedar pulley post & lit lantern
const ShoreScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <NightPondBase frame={frame} dur={dur} kind="shore" fogOp={0.38}>
    <FrozenPondSurface topY={640} ringCx={1280} ringCy={770} ringRx={480} ringRy={96} />
    {/* foreground south snowbank curving diagonally */}
    <path d="M-240,785 Q520,760 1120,890 Q1580,985 2160,940 L2160,1200 L-240,1200 Z" fill="url(#snowBank)" />
    {/* six hemlock boundary stakes along the bank line */}
    {[
      { x: 240, y: 808, s: 0.9, tilt: -3 },
      { x: 510, y: 818, s: 0.96, tilt: 2 },
      { x: 785, y: 852, s: 1.02, tilt: -1 },
      { x: 1065, y: 902, s: 1.06, tilt: 3 },
      { x: 1365, y: 952, s: 1.12, tilt: -2 },
      { x: 1680, y: 975, s: 1.16, tilt: 2 },
    ].map((st, i) => (
      <HemlockStake key={i} x={st.x} y={st.y} s={st.s} tilt={st.tilt} />
    ))}
    {/* cedar warming cabin tucked on left bank */}
    <WarmingCabin x={235} y={845} s={0.86} frame={frame} lit />
    {/* center cedar pulley post with glowing amber storm lantern */}
    <CedarLanternPost x={855} y={918} s={1.15} frame={frame} beam={0.52} />
    {/* split-log bench + kerosene tin beside cabin */}
    <g transform="translate(565 955)">
      <rect x="-110" y="-14" width="220" height="28" rx="7" fill="#3b2b1e" stroke="#1b120c" strokeWidth="4" />
      <rect x="-82" y="14" width="26" height="36" fill="#231810" />
      <rect x="56" y="14" width="26" height="36" fill="#231810" />
      {/* kerosene tin */}
      <rect x="132" y="-34" width="44" height="58" rx="5" fill="#7c3329" stroke="#2c120e" strokeWidth="4" />
      <rect x="146" y="-44" width="16" height="12" fill="#c79e4a" />
    </g>
  </NightPondBase>
);

// 4: skaters — Eleven silent dark silhouettes circling counterclockwise along the frozen ring
const SkatersScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <NightPondBase frame={frame} dur={dur} kind="skaters" fogOp={0.52}>
    <FrozenPondSurface topY={625} ringCx={960} ringCy={795} ringRx={575} ringRy={122} />
    {/* animated counterclockwise ring of 11 skaters */}
    <SkaterRing frame={frame} cx={960} cy={795} rx={575} ry={122} count={11} speed={0.0085} baseScale={0.92} />
    {/* south shore foreground edge & glowing amber post lantern */}
    <path d="M-240,955 Q460,920 1120,985 Q1640,1025 2160,975 L2160,1200 L-240,1200 Z" fill="url(#snowBank)" />
    <HemlockStake x={340} y={972} s={1.1} />
    <HemlockStake x={680} y={985} s={1.12} />
    <HemlockStake x={1480} y={1020} s={1.14} />
    <CedarLanternPost x={215} y={990} s={0.95} frame={frame} beam={0.35} />
  </NightPondBase>
);

// 5: ice — Close-up dark obsidian black ice, spiderweb pressure cracks, deep twin grooves, silent glide
const IceScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("ice", frame, dur);
  const passX = ((frame * 2.4) % 2400) - 240;
  const passX2 = (((frame * 2.4) + 860) % 2400) - 240;
  return (
    <g>
      <Sky />
      <Moon x={1560} y={145} r={52} />
      <Layer cam={cam} depth={0.22}>
        <SpruceBand seed={27} baseY={435} h={240} color="#091828" />
      </Layer>
      <Layer cam={cam} depth={0.5}>
        <SpruceBand seed={64} baseY={480} h={270} color="#06141a" />
      </Layer>
      <Layer cam={cam} depth={1}>
        <rect x="-260" y="455" width="2440" height="780" fill="url(#blackIce)" />
        {/* deep moonlit underwater depth bands */}
        <ellipse cx="960" cy="790" rx="880" ry="260" fill="#040b15" opacity="0.52" />
        {/* deep curving twin skate grooves */}
        {[-32, -16, 0, 18, 36].map((dy, i) => (
          <path
            key={i}
            d={`M-220,${780 + dy} Q960,${610 + dy * 0.9} 2140,${830 + dy}`}
            fill="none"
            stroke={i % 2 === 0 ? "#c8ddf2" : "#7e9bb8"}
            strokeWidth={i === 2 ? 5.5 : 2.6}
            opacity={0.48 + (i === 2 ? 0.28 : 0)}
          />
        ))}
        {/* white spiderweb pressure cracks radiating inside the black ice */}
        <g stroke="#d9e8f7" fill="none" opacity="0.72" strokeLinecap="round">
          <path d="M960,820 L740,710 L510,670 M740,710 L650,835 L420,910" strokeWidth="4" />
          <path d="M960,820 L1210,735 L1490,685 M1210,735 L1340,860 L1580,925" strokeWidth="3.8" />
          <path d="M960,820 L920,985 L760,1080 M960,820 L1085,965 L1250,1075" strokeWidth="3.2" />
          <path d="M960,820 L860,645 L790,560 M960,820 L1055,650 L1145,550" strokeWidth="2.4" opacity="0.55" />
          <circle cx="960" cy="820" r="14" fill="#e6f0fa" opacity="0.35" />
        </g>
        {/* silent dark skaters gliding across midground with glinting iron clamp blades */}
        <SkaterSilhouette x={passX} y={675} s={1.15} op={0.92} glide={Math.sin(frame * 0.05)} />
        <SkaterSilhouette x={passX2} y={640} s={0.95} op={0.82} glide={Math.cos(frame * 0.05)} />
      </Layer>
      <Fog frame={frame} y={690} op={0.42} speed={0.62} />
      <Layer cam={cam} depth={1.72}>
        <ForegroundBranches frame={frame} seed={144} />
      </Layer>
      <Snowfall frame={frame} n={110} op={0.68} speed={1.9} />
    </g>
  );
};

// 6: cabin — Cedar warming cabin interior with leather ledger, rules, spare lantern, and pond window
const CabinScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("cabin", frame, dur);
  return (
    <g>
      {/* exterior view through frost-rimmed cabin window */}
      <Sky />
      <Moon x={1320} y={190} r={42} />
      <Layer cam={cam} depth={0.35}>
        <SpruceBand seed={45} baseY={430} h={210} color="#081624" />
      </Layer>
      <Layer cam={cam} depth={0.65}>
        <FrozenPondSurface topY={420} ringCx={960} ringCy={515} ringRx={360} ringRy={64} />
        <SkaterRing frame={frame} cx={960} cy={515} rx={340} ry={58} count={11} speed={0.008} baseScale={0.44} op={0.85} />
      </Layer>
      <Fog frame={frame} y={530} op={0.34} speed={0.45} />

      {/* cedar cabin interior wall cutout framing window */}
      <Layer cam={cam} depth={1}>
        <path
          d="M-240,-140 L2160,-140 L2160,1200 L-240,1200 Z M510,120 L1410,120 L1410,560 L510,560 Z"
          fill="#1b140f"
          fillRule="evenodd"
        />
        {/* horizontal cedar planks */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <line key={i} x1="-220" y1={i * 115} x2="2140" y2={i * 115} stroke="#110c09" strokeWidth="6" opacity="0.65" />
        ))}
        {/* window sash & frost corners */}
        <rect x="510" y="120" width="900" height="440" fill="none" stroke="#2c2119" strokeWidth="22" />
        <line x1="960" y1="120" x2="960" y2="560" stroke="#2c2119" strokeWidth="14" />
        <line x1="510" y1="340" x2="1410" y2="340" stroke="#2c2119" strokeWidth="14" />
        <g fill="#d9e7f5" opacity="0.34" filter="url(#blur14)">
          <ellipse cx="565" cy="175" rx="95" ry="52" />
          <ellipse cx="1355" cy="180" rx="100" ry="54" />
          <ellipse cx="575" cy="510" rx="115" ry="52" />
          <ellipse cx="1345" cy="510" rx="120" ry="52" />
        </g>

        {/* Martin's real brass skate key hanging on a wall nail right of window */}
        <g transform="translate(1575 305)">
          <circle cx="0" cy="0" r="8" fill="#6b737e" />
          <circle cx="0" cy="30" r="22" fill="none" stroke="#d4a64a" strokeWidth="9" />
          <rect x="-6" y="52" width="12" height="58" rx="3" fill="#d4a64a" />
          <rect x="6" y="84" width="18" height="10" fill="#d4a64a" />
          <rect x="6" y="100" width="14" height="8" fill="#d4a64a" />
        </g>

        {/* rough pine table in foreground */}
        <rect x="-240" y="655" width="2440" height="540" fill="#2d2016" stroke="#18100a" strokeWidth="10" />
        <circle cx="960" cy="760" r="640" fill="url(#amberGlow)" opacity={0.44 * pulse(frame, 3)} />

        {/* open weathered leather caretaker ledger */}
        <g transform="translate(960 855) rotate(-1.2)">
          <rect x="-470" y="-175" width="940" height="350" rx="10" fill="#3a2318" stroke="#1c100a" strokeWidth="8" />
          <rect x="-445" y="-158" width="438" height="316" fill="url(#paper)" />
          <rect x="7" y="-158" width="438" height="316" fill="#dfd2b4" />
          <line x1="0" y1="-165" x2="0" y2="165" stroke="#57422a" strokeWidth="6" />
          {/* left page: Dec 26 1987 entry */}
          <text x="-226" y="-108" textAnchor="middle" fontFamily="Georgia, serif" fontSize="26" fill="#473723">
            DEC 26, 1987 — BLACKWATER
          </text>
          <line x1="-410" y1="-90" x2="-42" y2="-90" stroke="#8a302b" strokeWidth="3" />
          <text x="-226" y="-44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#52412c">
            Thomas Hale — midnight frost
          </text>
          <text x="-226" y="-2" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#52412c">
            Found boots by hemlock stakes.
          </text>
          <text x="-226" y="40" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#52412c">
            Shore lantern cold in snow.
          </text>
          <text x="-226" y="106" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontStyle="italic" fill="#8a302b">
            They circle to keep an old count.
          </text>
          {/* right page: Three Rules */}
          <text x="226" y="-108" textAnchor="middle" fontFamily="Georgia, serif" fontSize="26" fill="#473723">
            THREE RULES — M. HALSTEAD
          </text>
          <line x1="42" y1="-90" x2="410" y2="-90" stroke="#8a302b" strokeWidth="3" />
          <text x="226" y="-44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#52412c">
            1. No ice after midnight.
          </text>
          <text x="226" y="-2" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#52412c">
            2. Never wave back.
          </text>
          <text x="226" y="40" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#52412c">
            3. Keep shore lantern lit.
          </text>
          <text x="226" y="106" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fontStyle="italic" fill="#8a302b">
            No voice. No lifted hand. No dark shore.
          </text>
        </g>

        {/* spare brass lantern burning on left side of pine table */}
        <Lantern x={320} y={765} s={1.15} frame={frame} />
      </Layer>
    </g>
  );
};

// 7: ring — Widened ring halts; tall skater steps to shore edge raising gloved hand; brass key on ice; frosted dimming post lantern
const RingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const t = smooth(frame / Math.max(1, dur));
  const armLift = clamp01((t - 0.18) / 0.62);
  const frostDim = Math.max(0.28, 1 - t * 0.65);
  return (
    <NightPondBase frame={frame} dur={dur} kind="ring" fogOp={0.56}>
      <FrozenPondSurface topY={620} ringCx={960} ringCy={790} ringRx={650} ringRy={136} />
      {/* ten halted skaters in a watching crescent across the pond */}
      {[-540, -420, -300, -180, -70, 95, 220, 355, 480, 600].map((ox, i) => {
        const y = 715 + Math.cos((ox / 620) * 1.4) * 58;
        return <SkaterSilhouette key={i} x={960 + ox} y={y} s={0.62 + (i % 3) * 0.04} op={0.86} />;
      })}

      {/* tall skater stopped two feet past the south shore hemlock line, slowly raising gloved hand */}
      <SkaterSilhouette x={845} y={880} s={1.48} op={0.98} raiseArm={armLift} />

      {/* glinting decoy brass skate key dropped on the black ice two feet from shore */}
      <g transform="translate(970 912) rotate(22)">
        <circle cx="0" cy="0" r="24" fill="url(#amberGlow)" opacity={0.45 * pulse(frame, 7)} />
        <circle cx="-12" cy="0" r="9" fill="none" stroke="#d9ae52" strokeWidth="4.5" />
        <line x1="-3" y1="0" x2="26" y2="0" stroke="#d9ae52" strokeWidth="4.5" />
        <line x1="16" y1="0" x2="16" y2="9" stroke="#d9ae52" strokeWidth="4" />
        <line x1="23" y1="0" x2="23" y2="7" stroke="#d9ae52" strokeWidth="4" />
      </g>

      {/* south snowbank foreground + hemlock stakes */}
      <path d="M-240,945 Q520,908 1180,968 Q1660,1010 2160,960 L2160,1200 L-240,1200 Z" fill="url(#snowBank)" />
      <HemlockStake x={560} y={962} s={1.22} />
      <HemlockStake x={925} y={975} s={1.24} />
      <HemlockStake x={1285} y={995} s={1.22} />

      {/* dimming, frost-choked cedar post lantern on right shore */}
      <CedarLanternPost x={1445} y={998} s={1.28} frame={frame} dim={frostDim} frosted={t > 0.38} />
      {/* creeping ribbon of freezing mist curling up the cedar post */}
      <g filter="url(#blur14)" opacity={0.35 + t * 0.3}>
        <ellipse cx="1510" cy="690" rx="140" ry="185" fill="#c7dcf2" />
      </g>
    </NightPondBase>
  );
};

// 8: lantern — Climax payoff: fresh amber lantern hoisted smoothly up cedar pulley post, throwing warm beam across boundary
const LanternScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const t = smooth(frame / Math.max(1, dur));
  // Lantern rises from lowered waist shelter (0.95) straight to the top arm (0)
  const drop = Math.max(0, 0.95 * (1 - clamp01((t - 0.12) / 0.68)));
  const beamStrength = clamp01((t - 0.55) / 0.35) * 0.95;
  const skaterRetreat = clamp01((t - 0.68) / 0.32);

  return (
    <NightPondBase frame={frame} dur={dur} kind="lantern" fogOp={0.46 - beamStrength * 0.14}>
      <FrozenPondSurface topY={615} ringCx={1280} ringCy={785} ringRx={520} ringRy={112} />
      {/* tall skater & crescent pausing then receding back toward the fog as bright amber beam hits */}
      <SkaterSilhouette
        x={1240 + skaterRetreat * 190}
        y={845 - skaterRetreat * 55}
        s={1.24 - skaterRetreat * 0.28}
        op={0.94 - skaterRetreat * 0.35}
        raiseArm={Math.max(0, 1 - skaterRetreat * 1.6)}
      />
      {[1420, 1550, 1680].map((sx, i) => (
        <SkaterSilhouette
          key={i}
          x={sx + skaterRetreat * 110}
          y={745 - skaterRetreat * 25}
          s={0.68 - skaterRetreat * 0.1}
          op={0.78 - skaterRetreat * 0.3}
        />
      ))}

      {/* south snowbank foreground + hemlock stakes */}
      <path d="M-240,885 Q420,860 960,945 Q1520,1025 2160,985 L2160,1200 L-240,1200 Z" fill="url(#snowBank)" />
      <HemlockStake x={685} y={945} s={1.26} />
      <HemlockStake x={985} y={980} s={1.28} />

      {/* hero tall cedar pulley post with rising bright amber lantern & full reflector beam */}
      <CedarLanternPost
        x={445}
        y={1045}
        s={1.82}
        frame={frame}
        lanternDrop={drop}
        dim={1}
        frosted={false}
        beam={beamStrength}
      />
    </NightPondBase>
  );
};

// 9: tracks — Pale grey dawn over Blackwater Pond: untouched shore snow, deep ring + single curved track to post
const TracksScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <NightPondBase frame={frame} dur={dur} kind="tracks" skyMode="dawn" snow={false} fogOp={0.3}>
    <FrozenPondSurface topY={605} ringCx={990} ringCy={775} ringRx={560} ringRy={120} dawn />
    {/* single narrow skate track curving out from ring straight to two feet from south bank post, then curving back */}
    <path
      d="M840,892 Q780,928 845,950 Q915,965 955,895"
      fill="none"
      stroke="#e6f0fa"
      strokeWidth="4.2"
      opacity="0.88"
    />
    <path
      d="M846,892 Q788,926 850,946 Q910,960 949,895"
      fill="none"
      stroke="#9eb7d2"
      strokeWidth="2.2"
      opacity="0.7"
    />
    {/* tiny melted water crescent where the fake brass skate key had lain */}
    <path d="M842,952 Q860,964 878,950 Q860,956 842,952 Z" fill="#0d1c2e" stroke="#a6c2de" strokeWidth="2" />

    {/* completely untouched smooth overnight snow along south bank */}
    <path d="M-240,958 Q480,938 1100,985 Q1620,1018 2160,972 L2160,1200 L-240,1200 Z" fill="#c7d5e4" />
    <HemlockStake x={580} y={985} s={1.15} />
    <HemlockStake x={885} y={1000} s={1.18} />
    <HemlockStake x={1195} y={1015} s={1.15} />
    {/* steady burning shore lantern at dawn */}
    <CedarLanternPost x={410} y={1015} s={1.18} frame={frame} dim={0.85} beam={0.22} />
    <WarmingCabin x={1650} y={940} s={0.78} frame={frame} lit />
  </NightPondBase>
);

// 10: thaw — Late March spring thaw: fracturing grey honeycomb ice plates, sinking ring, antique rusted skate on silt rim
const ThawScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const drift = Math.sin(frame * 0.015) * 14;
  return (
    <NightPondBase frame={frame} dur={dur} kind="thaw" skyMode="thaw" snow={false} fogOp={0.38}>
      {/* dark cold spring meltwater */}
      <rect x="-260" y="610" width="2440" height="630" fill="url(#meltWater)" />
      {/* gentle water ripples */}
      {[680, 745, 815, 895].map((wy, i) => (
        <line
          key={i}
          x1={120 + i * 90 + drift * (i % 2 ? 1 : -1)}
          y1={wy}
          x2={1760 - i * 110 + drift * (i % 2 ? 1 : -1)}
          y2={wy}
          stroke="#466380"
          strokeWidth="2.5"
          opacity="0.28"
        />
      ))}

      {/* drifting fracturing honeycomb-grey winter ice plates */}
      <g transform={`translate(${drift * 0.7} 0)`}>
        <polygon points="180,685 520,665 595,735 310,760 155,725" fill="#7c8f9f" opacity="0.68" stroke="#aec2d4" strokeWidth="3" />
        <polygon points="1340,670 1720,695 1785,755 1440,775 1295,720" fill="#738798" opacity="0.64" stroke="#aec2d4" strokeWidth="3" />
      </g>
      {/* final center ice floe still bearing the faint white scar of the circular skate ring */}
      <g transform={`translate(${960 - drift * 0.6} 765) rotate(${1.5 + drift * 0.08})`}>
        <polygon
          points="-350,-42 -110,-78 240,-66 365,-10 285,54 -95,72 -325,36"
          fill="#8094a6"
          opacity="0.72"
          stroke="#b8cadb"
          strokeWidth="3.5"
        />
        <path
          d="M-295,12 Q0,-56 305,16"
          fill="none"
          stroke="#e2ecf7"
          strokeWidth="5"
          opacity="0.78"
          strokeDasharray="36 10 80 8"
        />
        <path d="M-285,22 Q0,-44 295,24" fill="none" stroke="#b9cee2" strokeWidth="2.5" opacity="0.58" />
      </g>

      {/* wet muddy gravel shoreline with receding patches of March snow */}
      <path d="M-240,915 Q480,875 1120,938 Q1640,985 2160,925 L2160,1200 L-240,1200 Z" fill="#2b2621" />
      <path d="M-240,915 Q480,875 1120,938 Q1640,985 2160,925 L2160,956 Q1640,1012 1120,968 Q480,906 -240,946 Z" fill="#41586e" opacity="0.55" />
      <ellipse cx="260" cy="1015" rx="220" ry="42" fill="#9fb0bf" opacity="0.65" />
      <ellipse cx="1660" cy="1025" rx="240" ry="44" fill="#9fb0bf" opacity="0.58" />

      {/* rusted century-old iron clamp-skate resting in shallow clear meltwater with 11 tally notches on wooden heel */}
      <g transform="translate(960 935) rotate(-8) scale(1.28)">
        <ellipse cx="0" cy="36" rx="145" ry="34" fill="#09131e" opacity="0.45" />
        {/* rusted curved iron skate runner */}
        <path
          d="M-120,26 L92,26 Q128,26 140,-12 Q144,-24 126,-20"
          fill="none"
          stroke="#6b3e28"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M-118,24 L90,24 Q124,24 136,-10"
          fill="none"
          stroke="#966143"
          strokeWidth="3.5"
          opacity="0.7"
        />
        {/* iron struts */}
        <line x1="-82" y1="22" x2="-74" y2="-16" stroke="#573321" strokeWidth="9" />
        <line x1="52" y1="22" x2="62" y2="-16" stroke="#573321" strokeWidth="9" />
        {/* damp wooden sole & heel */}
        <path d="M-104,-14 L92,-14 Q112,-14 108,-28 L-96,-34 Q-112,-34 -104,-14 Z" fill="#4f3b2a" stroke="#261b12" strokeWidth="4" />
        {/* eleven pale tally notches etched neatly into wooden heel + bare gap at end */}
        {Array.from({ length: 11 }, (_, i) => (
          <line
            key={i}
            x1={-88 + i * 11}
            y1="-30"
            x2={-86 + i * 11}
            y2="-18"
            stroke="#d8ccb4"
            strokeWidth="2.4"
            opacity="0.88"
          />
        ))}
        {/* subtle water shimmer over submerged skate */}
        <ellipse cx="10" cy="8" rx="130" ry="18" fill="#88aecf" opacity="0.16" />
      </g>
    </NightPondBase>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({
  kind,
  frame,
  dur,
  index,
}) => {
  const render = () => {
    switch (kind) {
      case "casewall":
        return <CasewallScene frame={frame} dur={dur} closing={index > 0} />;
      case "pond":
        return <PondScene frame={frame} dur={dur} />;
      case "shore":
        return <ShoreScene frame={frame} dur={dur} />;
      case "skaters":
        return <SkatersScene frame={frame} dur={dur} />;
      case "ice":
        return <IceScene frame={frame} dur={dur} />;
      case "cabin":
        return <CabinScene frame={frame} dur={dur} />;
      case "ring":
        return <RingScene frame={frame} dur={dur} />;
      case "lantern":
        return <LanternScene frame={frame} dur={dur} />;
      case "tracks":
        return <TracksScene frame={frame} dur={dur} />;
      case "thaw":
        return <ThawScene frame={frame} dur={dur} />;
      default:
        return <PondScene frame={frame} dur={dur} />;
    }
  };
  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />
      {render()}
    </svg>
  );
};

const CaptionLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const cap = CAPTIONS.find((c) => frame >= c.start && frame < c.end);
  if (!cap) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64 }}>
      <div
        style={{
          maxWidth: 1400,
          textAlign: "center",
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: 44,
          lineHeight: 1.3,
          color: "#f2eee2",
          textShadow: "0 2px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,1)",
          background: "rgba(0,0,0,0.38)",
          borderRadius: 12,
          padding: "10px 26px",
        }}
      >
        {cap.text}
      </div>
    </AbsoluteFill>
  );
};

export const HollowLantern: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [TOTAL_FRAMES - 45, TOTAL_FRAMES - 1], [1, 0], { extrapolateLeft: "clamp" });
  const ctaStart = TOTAL_FRAMES - 240; // final ~8 seconds at 30fps
  const ctaOpacity = interpolate(frame, [ctaStart, ctaStart + 24, TOTAL_FRAMES - 45, TOTAL_FRAMES - 10], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeIn * fadeOut }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.start} durationInFrames={s.dur} premountFor={30}>
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} index={i} />
        </Sequence>
      ))}
      {frame < 165 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 22 }}>
          <div
            style={{
              fontFamily: "Georgia, serif",
              letterSpacing: 14,
              fontSize: 40,
              color: "#e8e4d8",
              opacity: interpolate(frame, [10, 35, 135, 165], [0, 1, 1, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              textShadow: "0 2px 16px rgba(0,0,0,0.9)",
            }}
          >
            HOLLOW LANTERN
          </div>
        </AbsoluteFill>
      )}
      {frame >= 3900 && frame < 4140 && (
        <AbsoluteFill
          style={{
            opacity: interpolate(frame, [3900, 3930, 4110, 4140], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <Img
            src={staticFile("simulasi-skaters.webp")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${interpolate(frame, [3900, 4140], [1.03, 1.1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}) translate(${interpolate(frame, [3900, 4140], [18, -18], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px, ${interpolate(frame, [3900, 4140], [6, -6], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px)`,
            }}
          />
        </AbsoluteFill>
      )}
      {frame >= ctaStart && (
        <AbsoluteFill
          style={{
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: 220,
            pointerEvents: "none",
            opacity: ctaOpacity,
          }}
        >
          <div
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 25,
              letterSpacing: 1.2,
              color: "#f4ead4",
              background: "rgba(7, 14, 26, 0.72)",
              border: "1px solid rgba(255, 184, 77, 0.55)",
              borderRadius: 999,
              padding: "9px 26px",
              textShadow: "0 1px 8px rgba(0,0,0,0.95)",
              boxShadow: "0 4px 18px rgba(0,0,0,0.45)",
            }}
          >
            Subscribe — a new original horror story every night at 8 PM ET
          </div>
        </AbsoluteFill>
      )}
      <CaptionLayer />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.5) 100%)" }} />
    </AbsoluteFill>
  );
};

const SceneInner: React.FC<{ kind: string; dur: number; overlap: number; index: number }> = ({
  kind,
  dur,
  overlap,
  index,
}) => {
  const frame = useCurrentFrame();
  const op = overlap > 0 ? interpolate(frame, [0, overlap], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <SceneVisual kind={kind} frame={frame} dur={dur} index={index} />
    </AbsoluteFill>
  );
};
