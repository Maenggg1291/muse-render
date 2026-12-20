import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep24 — The Library in Cedar Hollow Where Books Are Returned Fifty Years Late.
// Night File 2.5D layered parallax fog/forest + snowbound New Hampshire stone Carnegie library.

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pulse = (f: number, s: number) => 0.92 + 0.055 * Math.sin(f * 0.08 + s) + 0.025 * Math.sin(f * 0.15 + s * 2.1);
const flicker = (f: number, s: number) => 0.88 + 0.07 * Math.sin(f * 0.36 + s) + 0.05 * Math.sin(f * 1.05 + s * 1.9);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

type Cam = { x: number; y: number; z: number };
// Distinct slow pan/zoom direction per beat for 2.5D layered parallax
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-18, 16, 6, -6, 1.0, 1.045],
  libraryext: [28, -26, -8, 10, 1.01, 1.09],
  readingroom: [-20, 22, 16, -16, 1.01, 1.1],
  returncart: [22, -20, -12, 10, 1.02, 1.11],
  duecard: [-24, 22, 10, -10, 1.01, 1.09],
  stacks: [16, -16, -8, 10, 1.01, 1.08],
  librarian: [-18, 18, 10, -8, 1.01, 1.08],
  warmbook: [20, -18, 18, -18, 1.02, 1.11],
  catalog: [-24, 24, -14, 12, 1.01, 1.11],
  checkout: [18, -16, 10, -10, 1.0, 1.09],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.libraryext;
  const e = 0.35 * clamp01(frame / Math.max(1, dur)) + 0.65 * smooth(frame / Math.max(1, dur));
  return { x: c[0] + (c[1] - c[0]) * e, y: c[2] + (c[3] - c[2]) * e, z: c[4] + (c[5] - c[4]) * e };
};
const Layer: React.FC<{ cam: Cam; depth: number; filter?: string; opacity?: number; children: React.ReactNode }> =
  ({ cam, depth, filter, opacity, children }) => (
    <g transform={`translate(${960 - cam.x * depth} ${540 - cam.y * depth}) scale(${Math.max(0.5, 1 + (cam.z - 1) * depth)}) translate(-960 -540)`} filter={filter} opacity={opacity}>
      {children}
    </g>
  );

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050a15" /><stop offset="62%" stopColor="#0d1c33" /><stop offset="100%" stopColor="#1a2f47" />
    </linearGradient>
    <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1f2f46" /><stop offset="56%" stopColor="#4f6076" /><stop offset="100%" stopColor="#94a3b5" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.92" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="dialGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff0c8" stopOpacity="0.95" /><stop offset="52%" stopColor="#ffb84d" stopOpacity="0.46" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="frostDial" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#dce7f4" /><stop offset="72%" stopColor="#9fb4c9" /><stop offset="100%" stopColor="#657b94" />
    </radialGradient>
    <radialGradient id="litDial" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff5d6" /><stop offset="62%" stopColor="#ffd382" /><stop offset="100%" stopColor="#c78a3b" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="brickWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26181a" /><stop offset="42%" stopColor="#48292b" /><stop offset="78%" stopColor="#351e20" /><stop offset="100%" stopColor="#1d1214" />
    </linearGradient>
    <linearGradient id="stoneTrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#586675" /><stop offset="50%" stopColor="#8595a6" /><stop offset="100%" stopColor="#4a5766" />
    </linearGradient>
    <linearGradient id="rustSteel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201c" /><stop offset="45%" stopColor="#4f3e32" /><stop offset="100%" stopColor="#1e1916" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f2d68a" /><stop offset="48%" stopColor="#b88b3a" /><stop offset="100%" stopColor="#5c4014" />
    </linearGradient>
    <linearGradient id="bronzeGong" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#d9b468" /><stop offset="45%" stopColor="#8f6729" /><stop offset="85%" stopColor="#543a16" /><stop offset="100%" stopColor="#2b1e0c" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ece2cb" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="parchment" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f5edd8" /><stop offset="55%" stopColor="#e5d6b5" /><stop offset="100%" stopColor="#cbb88e" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5c708a" />
    </linearGradient>
    <clipPath id="polaroidClip">
      <rect x="-118" y="-100" width="236" height="216" />
    </clipPath>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 23, n = 140, op = 0.84 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};
const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 56 }) => (
  <g><circle cx={x} cy={y} r={r * 2.6} fill="url(#moonGlow)" /><circle cx={x} cy={y} r={r} fill="#e6ebf2" />
    <circle cx={x - r * 0.34} cy={y - r * 0.18} r={r * 0.16} fill="#c9d2de" opacity="0.7" />
    <circle cx={x + r * 0.28} cy={y + r * 0.34} r={r * 0.12} fill="#c9d2de" opacity="0.6" /></g>
);
const Sky: React.FC<{ dawn?: boolean }> = ({ dawn = false }) => (
  <g><rect x="-260" y="-160" width="2440" height="1400" fill={dawn ? "url(#dawn)" : "url(#sky)"} />
    {!dawn && <Stars />}</g>
);

const PineBand: React.FC<{ seed: number; baseY: number; h: number; color: string; op?: number }> = ({ seed, baseY, h, color, op = 1 }) => {
  const rnd = mulberry32(seed);
  const trees: React.ReactNode[] = [];
  let x = -160; let i = 0;
  while (x < 2100) {
    const th = h * (0.62 + rnd() * 0.62);
    const tw = th * (0.4 + rnd() * 0.14);
    const cx = x + tw / 2;
    trees.push(
      <g key={i} fill={color}>
        <polygon points={`${cx},${baseY - th} ${cx - tw / 2},${baseY - th * 0.34} ${cx + tw / 2},${baseY - th * 0.34}`} />
        <polygon points={`${cx},${baseY - th * 0.82} ${cx - tw * 0.62},${baseY - th * 0.1} ${cx + tw * 0.62},${baseY - th * 0.1}`} />
        <polygon points={`${cx},${baseY - th * 0.6} ${cx - tw * 0.72},${baseY} ${cx + tw * 0.72},${baseY}`} />
      </g>
    );
    x += tw * (0.52 + rnd() * 0.34); i++;
  }
  return <g opacity={op}><rect x="-220" y={baseY - 4} width="2380" height="420" fill={color} />{trees}</g>;
};

const Fog: React.FC<{ frame: number; y?: number; op?: number; speed?: number; tint?: string }> =
  ({ frame, y = 780, op = 0.48, speed = 0.55, tint = "#b9c9dc" }) => {
    const rnd = mulberry32(53);
    const blobs = Array.from({ length: 16 }, () => ({ bx: rnd() * 2400 - 300, by: y + (rnd() - 0.5) * 150, rx: 240 + rnd() * 380, ry: 34 + rnd() * 52, ph: rnd() * 6.28 }));
    return (
      <g filter="url(#blur28)" opacity={op}>
        {blobs.map((b, i) => {
          const drift = ((frame * speed * (0.7 + (i % 5) * 0.14) + b.ph * 120) % 2800) - 500;
          return <ellipse key={i} cx={b.bx + drift * 0.24} cy={b.by + Math.sin(frame * 0.01 + b.ph) * 12} rx={b.rx} ry={b.ry} fill={tint} />;
        })}
      </g>
    );
  };

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 113 }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 8 }, (_, i) => ({
    x: (i % 2 === 0 ? -70 + rnd() * 290 : 1690 + rnd() * 290), y: rnd() * 940, len: 250 + rnd() * 400,
    ang: (i % 2 === 0 ? 18 + rnd() * 28 : 134 + rnd() * 28), ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.54">
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.014 + b.ph) * 7;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len, y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 12 }, (_, j) => {
          const t = j / 11, nx = b.x + (x2 - b.x) * t, ny = b.y + (y2 - b.y) * t;
          const nl = 54 * (1 - t * 0.55);
          return <line key={j} x1={nx} y1={ny} x2={nx + (b.x < 960 ? nl * 0.55 : -nl * 0.55)} y2={ny + nl} stroke="#06101c" strokeWidth="7" strokeLinecap="round" />;
        });
        return <g key={i}><line x1={b.x} y1={b.y} x2={x2} y2={y2} stroke="#050d17" strokeWidth="17" strokeLinecap="round" />{needles}</g>;
      })}
    </g>
  );
};

const Lantern: React.FC<{ x: number; y: number; s?: number; frame: number; dim?: number }> = ({ x, y, s = 1, frame, dim = 1 }) => {
  const p = pulse(frame, x * 0.01) * dim;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="0" r={155} fill="url(#amberGlow)" opacity={0.85 * p} />
      <path d="M-34,-58 Q0,-92 34,-58" fill="none" stroke="#1c1410" strokeWidth="7" />
      <rect x="-38" y="-58" width="76" height="14" rx="5" fill="#241a12" />
      <rect x="-32" y="-44" width="64" height="86" rx="9" fill="#ffb84d" opacity={0.92 * p} />
      <ellipse cx="0" cy="2" rx="15" ry="30" fill="#fff0c4" opacity={0.95 * p} />
      <rect x="-32" y="-44" width="64" height="86" rx="9" fill="none" stroke="#241a12" strokeWidth="7" />
      <line x1="-11" y1="-44" x2="-11" y2="42" stroke="#241a12" strokeWidth="5" />
      <line x1="11" y1="-44" x2="11" y2="42" stroke="#241a12" strokeWidth="5" />
      <rect x="-40" y="42" width="80" height="15" rx="5" fill="#241a12" />
    </g>
  );
};

const SnowGround: React.FC<{ y?: number; dawn?: boolean }> = ({ y = 720, dawn = false }) => (
  <g>
    <rect x="-260" y={y} width="2440" height={1240 - y} fill={dawn ? "#93a3b5" : "url(#snowg)"} opacity="0.94" />
    <ellipse cx="420" cy={y + 80} rx="520" ry="48" fill={dawn ? "#b3c0ce" : "#c6d5e6"} opacity="0.4" />
    <ellipse cx="1480" cy={y + 95} rx="560" ry="52" fill={dawn ? "#b3c0ce" : "#c6d5e6"} opacity="0.35" />
  </g>
);

const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({ frame, n = 135, op = 0.8, speed = 1.9 }) => {
  const rnd = mulberry32(202623);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.6, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.4 + (i % 5) * 0.11} />;
  })}</g>;
};

// ---------- Ep24 Cedar Hollow Library Components ----------

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; moonX?: number; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, moonX = 1560, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon x={moonX} y={165} r={54} />}
        <Layer cam={cam} depth={0.22}><PineBand seed={39} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={85} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- 10 Distinct Ep23 Scene Visuals (11 slots: casewall opens and closes) ----------


// ---------- Ep24 Cedar Hollow Library scenes (fallback Muse) ----------
const BOOKCOLS=["#5b2d2d","#2d4a5b","#3d5b2d","#6b4a1f","#4a2d5b","#7a3b2e","#274156","#5f5130"];
const BookRow:React.FC<{x:number;y:number;w:number;h:number;seed:number;gapAt?:number}>=({x,y,w,h,seed,gapAt})=>{
  const rnd=mulberry32(seed); const books=[]; let cx=x;
  while(cx<x+w-24){const bw=22+rnd()*26; if(gapAt===undefined||Math.abs(cx-gapAt)>30) books.push({x:cx,w:bw,c:BOOKCOLS[Math.floor(rnd()*BOOKCOLS.length)],lean:rnd()>0.9?4:0}); cx+=bw+3;}
  return <g>{books.map((b,i)=><g key={i} transform={`rotate(${b.lean} ${b.x} ${y+h})`}><rect x={b.x} y={y} width={b.w} height={h} rx={3} fill={b.c}/><rect x={b.x+3} y={y+14} width={b.w-6} height={5} fill="#d8c690" opacity={0.7}/><rect x={b.x+3} y={y+h-22} width={b.w-6} height={5} fill="#d8c690" opacity={0.55}/></g>)}</g>;
};
const ShelfWall:React.FC<{x:number;y:number;w:number;rows:number;seed:number;gapAt?:number}>=({x,y,w,rows,seed,gapAt})=>(
  <g><rect x={x-18} y={y-18} width={w+36} height={rows*168+30} fill="#1d140d"/><rect x={x-18} y={y-18} width={w+36} height={rows*168+30} fill="none" stroke="#3a2817" strokeWidth={10}/>
  {Array.from({length:rows}).map((_,r)=><g key={r}><BookRow x={x} y={y+r*168} w={w} h={140} seed={seed+r*17} gapAt={r===1?gapAt:undefined}/><rect x={x-14} y={y+r*168+140} width={w+28} height={16} fill="#2e1f12"/></g>)}</g>
);
const LibraryBuilding:React.FC<{x:number;y:number;s:number;lit?:boolean}>=({x,y,s,lit=true})=>(
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-430} y={-330} width={860} height={560} fill="#2c3542"/><rect x={-430} y={-330} width={860} height={560} fill="none" stroke="#141a24" strokeWidth={8}/>
    {Array.from({length:9}).map((_,i)=><line key={i} x1={-430} y1={-260+i*62} x2={430} y2={-260+i*62} stroke="#1b232f" strokeWidth={4}/>)}
    <polygon points="-500,-330 0,-540 500,-330" fill="#17352e"/><polygon points="-500,-330 0,-540 500,-330" fill="none" stroke="#0c1f1a" strokeWidth={8}/>
    <rect x={-500} y={-345} width={1000} height={26} fill="#c6d5e6" opacity={0.85}/>
    <text x={0} y={-378} textAnchor="middle" fontFamily="Georgia,serif" fontSize={44} letterSpacing={10} fill="#e8dfc8">PUBLIC LIBRARY</text>
    {[-320,-160,160,320].map((wx,i)=><g key={i}><rect x={wx-52} y={-250} width={104} height={230} rx={48} fill={lit?"#ffb84d":"#101722"} opacity={lit?0.92:1}/><rect x={wx-52} y={-250} width={104} height={230} rx={48} fill="none" stroke="#141a24" strokeWidth={8}/><line x1={wx} y1={-250} x2={wx} y2={-20} stroke="#141a24" strokeWidth={6}/></g>)}
    <rect x={-72} y={-190} width={144} height={420} fill="#241610"/><rect x={-72} y={-190} width={144} height={420} fill="none" stroke="#0f0a06" strokeWidth={8}/>
    <circle cx={0} cy={-90} r={40} fill="none" stroke="#5b7a3a" strokeWidth={14}/><circle cx={38} cy={20} r={9} fill="#d8b25e"/>
    <rect x={-560} y={230} width={1120} height={34} fill="#46536a"/><rect x={-620} y={264} width={1240} height={34} fill="#39465c"/>
    <rect x={-560} y={218} width={1120} height={16} fill="#c6d5e6" opacity={0.8}/>
  </g>
);
const Cart:React.FC<{x:number;y:number;s:number;frame:number;warm?:boolean}>=({x,y,s,frame,warm=true})=>(
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {warm&&<circle cx={0} cy={-190} r={230} fill="url(#amberGlow)" opacity={0.75*pulse(frame,3)}/>}
    <rect x={-270} y={-120} width={540} height={300} rx={14} fill="#232a35"/><rect x={-270} y={-120} width={540} height={300} rx={14} fill="none" stroke="#0d1119" strokeWidth={9}/>
    <rect x={-300} y={-150} width={600} height={30} rx={12} fill="#39465c"/>
    <BookRow x={-240} y={-70} w={480} h={110} seed={77}/><rect x={-252} y={40} width={504} height={14} fill="#141a24"/>
    <BookRow x={-240} y={64} w={480} h={100} seed={91}/>
    {[-190,190].map((wx,i)=><g key={i}><circle cx={wx} cy={222} r={42} fill="#10151f"/><circle cx={wx} cy={222} r={15} fill="#5a6a80"/></g>)}
    <g transform="rotate(-4 0 -190)"><rect x={-190} y={-238} width={380} height={72} rx={8} fill="#4a2d20"/><rect x={-176} y={-226} width={352} height={48} fill="#e8dfc8"/><rect x={-190} y={-238} width={26} height={72} fill="#2e1a12"/></g>
    <g transform="rotate(3 30 -268)"><rect x={-150} y={-300} width={340} height={64} rx={8} fill="#2d4a5b"/><rect x={-138} y={-290} width={316} height={44} fill="#e8dfc8"/></g>
  </g>
);
const CardPaper:React.FC<{x:number;y:number;s:number;rot?:number;title:string;lines:string[];stamp:string}>=({x,y,s,rot=0,title,lines,stamp})=>(
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)"/>
    <text x={0} y={-168} textAnchor="middle" fontFamily="Georgia,serif" fontSize={40} letterSpacing={4} fill="#33261a">{title}</text>
    <line x1={-290} y1={-140} x2={290} y2={-140} stroke="#8a7a5c" strokeWidth={3}/>
    {lines.map((l,i)=><g key={i}><line x1={-290} y1={-84+i*62} x2={290} y2={-84+i*62} stroke="#b3a37f" strokeWidth={2}/><text x={-282} y={-96+i*62} fontFamily="Georgia,serif" fontSize={34} fill="#3d3a55">{l}</text></g>)}
    <g transform="rotate(-8 150 150)"><rect x={-30} y={104} width={360} height={86} fill="none" stroke="#a33327" strokeWidth={6}/><text x={150} y={160} textAnchor="middle" fontFamily="Georgia,serif" fontSize={38} fill="#a33327">{stamp}</text></g>
  </g>
);
const Casewall:React.FC<{frame:number;dur:number;closing?:boolean}>=({frame,dur,closing})=>{
  const cards=[{x:430,y:330,r:-3,label:"LIBRARY"},{x:820,y:300,r:2,label:"CART"},{x:1210,y:330,r:-2,label:"CARD"},{x:1560,y:300,r:3,label:"STACKS"}];
  return <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
    <rect x={170} y={90} width={1580} height={800} rx={16} fill="#241a12"/><rect x={170} y={90} width={1580} height={800} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12}/>
    <text x={960} y={180} textAnchor="middle" fontFamily="Georgia,serif" fontSize={58} letterSpacing={6} fill="#e8dfc8">CASE FILE - FIFTY YEARS LATE</text>
    <polyline points="430,330 820,300 1210,330 1560,300" fill="none" stroke="#a33327" strokeWidth={5}/>
    {cards.map((c,i)=><g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}><rect x={-150} y={-130} width={300} height={330} fill="#ece2cb"/><rect x={-132} y={-112} width={264} height={240} fill="#0d1c33"/>
      {i===0&&<g transform="translate(0 30) scale(0.24)"><LibraryBuilding x={0} y={0} s={1}/></g>}
      {i===1&&<g transform="translate(0 10) scale(0.34)"><Cart x={0} y={0} s={1} frame={frame}/></g>}
      {i===2&&<g transform="translate(0 0) scale(0.36)"><CardPaper x={0} y={0} s={1} title="DUE DATE" lines={["JAN 2 1976","J. CALLOWAY"]} stamp="JAN 2 2027"/></g>}
      {i===3&&<g transform="translate(-110 -100) scale(0.42)"><ShelfWall x={0} y={0} w={520} rows={3} seed={31}/></g>}
      <text x={0} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={4} fill="#33261a">{c.label}</text></g>)}
    <g transform="translate(620 720)"><rect x={-330} y={-110} width={660} height={220} fill="url(#paper)"/>
      <text x={0} y={-58} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} fill="#33261a">AGNES WHITCOMB'S RULES</text>
      <text x={-300} y={-2} fontFamily="Georgia,serif" fontSize={29} fill="#3d3a55">1. Never read the last page</text>
      <text x={-300} y={42} fontFamily="Georgia,serif" fontSize={29} fill="#3d3a55">2. Never stamp after midnight</text>
      <text x={-300} y={86} fontFamily="Georgia,serif" fontSize={29} fill="#3d3a55">3. Never shelve a warm book</text></g>
    <g transform="translate(1330 720) rotate(-7)"><rect x={-300} y={-72} width={600} height={144} fill="none" stroke={closing?"#3d6b35":"#a33327"} strokeWidth={8}/>
      <text x={0} y={16} textAnchor="middle" fontFamily="Georgia,serif" fontSize={44} fill={closing?"#3d6b35":"#a33327"}>{closing?"PERMANENT COLLECTION":"DO NOT SHELVE WARM"}</text></g>
    <Lantern x={250} y={880} s={1.05} frame={frame}/><Lantern x={1690} y={880} s={1.05} frame={frame}/>
  </Base>;
};
const LibraryExtScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="libraryext"><LibraryBuilding x={960} y={640} s={1.06}/><Lantern x={300} y={860} s={1.1} frame={frame}/></Base>);
const ReadingRoomScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="readingroom" fogOp={0.4}>
    <rect x={120} y={120} width={1680} height={760} fill="#141d2b"/>
    {[-560,-190,190,560].map((wx,i)=><g key={i}><rect x={960+wx-110} y={170} width={220} height={430} rx={100} fill="#1c3350"/><rect x={960+wx-110} y={170} width={220} height={430} rx={100} fill="none" stroke="#0a101c" strokeWidth={9}/></g>)}
    <ShelfWall x={180} y={430} w={420} rows={2} seed={41}/><ShelfWall x={1320} y={430} w={420} rows={2} seed={53}/>
    {[430,960,1490].map((tx,i)=><g key={i}><rect x={tx-230} y={760} width={460} height={34} fill="#2e1f12"/><rect x={tx-200} y={794} width={36} height={120} fill="#1d140d"/><rect x={tx+164} y={794} width={36} height={120} fill="#1d140d"/>
      <line x1={tx} y1={760} x2={tx} y2={660} stroke="#8a6a2a" strokeWidth={9}/><path d={`M${tx-78},662 Q${tx},596 ${tx+78},662 Z`} fill="#1f5b3a"/><circle cx={tx} cy={686} r={90} fill="url(#amberGlow)" opacity={0.5*pulse(frame,i*2)}/></g>)}
    <Lantern x={960} y={900} s={0.95} frame={frame}/>
  </Base>);
const ReturnCartScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="returncart" fogOp={0.42}>
    <ShelfWall x={160} y={240} w={560} rows={3} seed={61}/><ShelfWall x={1240} y={240} w={560} rows={3} seed={71}/>
    <Cart x={960} y={700} s={1.18} frame={frame}/><Lantern x={300} y={880} s={1.05} frame={frame}/>
  </Base>);
const DueCardScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="duecard" fogOp={0.36}>
    <ShelfWall x={120} y={300} w={460} rows={3} seed={83}/><ShelfWall x={1400} y={300} w={460} rows={3} seed={97}/>
    <CardPaper x={960} y={540} s={1.22} rot={-2} title="DUE DATE CARD" lines={["JAN 2, 1976","M. CALLOWAY","JUNE CALLOWAY"]} stamp="JAN 2, 2027"/>
    <Lantern x={330} y={880} s={1.05} frame={frame}/>
  </Base>);
const StacksScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="stacks" fogOp={0.55}>
    <ShelfWall x={90} y={170} w={700} rows={4} seed={101} gapAt={430}/><ShelfWall x={1150} y={170} w={700} rows={4} seed={113}/>
    <polygon points="820,1080 1100,1080 1010,520 910,520" fill="#0a1220" opacity={0.85}/>
    <Lantern x={960} y={880} s={1.15} frame={frame}/>
  </Base>);
const LibrarianScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="librarian" fogOp={0.38}>
    <ShelfWall x={130} y={260} w={520} rows={3} seed={127}/>
    <rect x={760} y={700} width={980} height={44} fill="#2e1f12"/><rect x={820} y={744} width={60} height={190} fill="#1d140d"/><rect x={1620} y={744} width={60} height={190} fill="#1d140d"/>
    <CardPaper x={1230} y={430} s={0.92} rot={1} title="THREE RULES" lines={["NO LAST PAGE","NO MIDNIGHT STAMP","NO WARM SHELVING"]} stamp="A. WHITCOMB"/>
    <g transform="translate(1630 640)"><rect x={-90} y={-30} width={180} height={60} rx={10} fill="#232a35"/><rect x={-18} y={-120} width={36} height={92} fill="#8a6a2a"/><circle cx={0} cy={-138} r={34} fill="#2e1f12"/></g>
    <Lantern x={840} y={620} s={0.95} frame={frame}/>
  </Base>);
const WarmBookScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="warmbook" fogOp={0.46}>
    <ShelfWall x={140} y={280} w={520} rows={3} seed={131}/><ShelfWall x={1280} y={280} w={520} rows={3} seed={139}/>
    <circle cx={960} cy={560} r={360} fill="url(#amberGlow)" opacity={0.85*pulse(frame,5)}/>
    <g transform="translate(960 600)"><path d="M0,0 C-260,-70 -480,-50 -640,10 L-640,240 C-480,180 -260,170 0,240 Z" fill="#e8dfc8"/><path d="M0,0 C260,-70 480,-50 640,10 L640,240 C480,180 260,170 0,240 Z" fill="#ded0ae"/>
      <path d="M0,0 L0,240" stroke="#8a7a5c" strokeWidth={7}/>
      {Array.from({length:7}).map((_,i)=><g key={i}><line x1={-560} y1={50+i*26} x2={-90} y2={26+i*26} stroke="#9a8a68" strokeWidth={5}/><line x1={90} y1={26+i*26} x2={560} y2={50+i*26} stroke="#9a8a68" strokeWidth={5}/></g>)}
      <circle cx={-320} cy={110} r={62} fill="none" stroke="#5b4a2d" strokeWidth={7}/><circle cx={-345} cy={96} r={13} fill="#33261a"/><circle cx={-295} cy={96} r={13} fill="#33261a"/><path d="M-332,128 L-320,146 L-308,128" fill="#33261a"/></g>
    <Lantern x={300} y={890} s={1.0} frame={frame}/>
  </Base>);
const CatalogScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="catalog" fogOp={0.4}>
    <rect x={330} y={170} width={1260} height={720} fill="#241610"/><rect x={330} y={170} width={1260} height={720} fill="none" stroke="#0f0a06" strokeWidth={12}/>
    {Array.from({length:4}).map((_,r)=>Array.from({length:5}).map((_,c)=>{const open=r===1&&c===2;return <g key={`${r}-${c}`} transform={`translate(${430+c*252} ${270+r*168+(open?46:0)})`}>
      <rect x={-112} y={-72} width={224} height={144} fill={open?"#3a2817":"#2e1f12"} stroke="#140d07" strokeWidth={6}/>
      <rect x={-64} y={-44} width={128} height={40} fill="#e8dfc8"/><text x={0} y={-16} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#33261a">{open?"RETURNS":"CATALOG"}</text>
      <rect x={-42} y={22} width={84} height={16} rx={8} fill="#b88b3a"/>
      {open&&<g><rect x={-92} y={-150} width={184} height={110} fill="#ece2cb" transform="rotate(-3)"/><line x1={-74} y1={-116} x2={74} y2={-116} stroke="#9a8a68" strokeWidth={5}/><line x1={-74} y1={-86} x2={50} y2={-86} stroke="#9a8a68" strokeWidth={5}/></g>}
    </g>;}))}
    <Lantern x={250} y={880} s={1.05} frame={frame}/><Lantern x={1690} y={880} s={1.05} frame={frame}/>
  </Base>);
const CheckoutScene:React.FC<{frame:number;dur:number}>=({frame,dur})=>(
  <Base frame={frame} dur={dur} kind="checkout" dawn fogOp={0.3}>
    <LibraryBuilding x={560} y={640} s={0.82}/>
    <CardPaper x={1330} y={520} s={1.0} rot={2} title="DUE DATE CARD" lines={["CEDAR HOLLOW","PUBLIC LIBRARY","PERMANENT"]} stamp="JAN 1 - NO DUE DATE"/>
    <Lantern x={300} y={890} s={0.95} frame={frame} dim={0.7}/>
  </Base>);
const SceneVisual:React.FC<{kind:string;frame:number;dur:number;index:number}>=({kind,frame,dur,index})=>{
  const render=()=>{switch(kind){
    case "casewall": return <Casewall frame={frame} dur={dur} closing={index>0}/>;
    case "libraryext": return <LibraryExtScene frame={frame} dur={dur}/>;
    case "readingroom": return <ReadingRoomScene frame={frame} dur={dur}/>;
    case "returncart": return <ReturnCartScene frame={frame} dur={dur}/>;
    case "duecard": return <DueCardScene frame={frame} dur={dur}/>;
    case "stacks": return <StacksScene frame={frame} dur={dur}/>;
    case "librarian": return <LibrarianScene frame={frame} dur={dur}/>;
    case "warmbook": return <WarmBookScene frame={frame} dur={dur}/>;
    case "catalog": return <CatalogScene frame={frame} dur={dur}/>;
    case "checkout": return <CheckoutScene frame={frame} dur={dur}/>;
    default: return <LibraryExtScene frame={frame} dur={dur}/>;
  }};
  return <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><Defs/>{render()}</svg>;
};

const CaptionLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const cap = CAPTIONS.find((c) => frame >= c.start && frame < c.end);
  if (!cap) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64 }}>
      <div style={{
        maxWidth: 1400, textAlign: "center", fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: 44, lineHeight: 1.3, color: "#f2eee2",
        textShadow: "0 2px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,1)",
        background: "rgba(0,0,0,0.38)", borderRadius: 12, padding: "10px 26px",
      }}>{cap.text}</div>
    </AbsoluteFill>
  );
};

export const HollowLantern: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [TOTAL_FRAMES - 45, TOTAL_FRAMES - 1], [1, 0], { extrapolateLeft: "clamp" });
  const ctaStart = TOTAL_FRAMES - 240;
  const ctaOpacity = frame >= ctaStart
    ? interpolate(frame, [ctaStart, ctaStart + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeIn * fadeOut }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.start} durationInFrames={s.dur} premountFor={30}>
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} index={i} />
        </Sequence>
      ))}
      {frame < 180 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 22 }}>
          <div style={{
            fontFamily: "Georgia, serif", letterSpacing: 14, fontSize: 40, color: "#e8e4d8",
            opacity: interpolate(frame, [12, 36, 145, 175], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            textShadow: "0 2px 16px rgba(0,0,0,0.9)",
          }}>HOLLOW LANTERN</div>
        </AbsoluteFill>
      )}
      {frame >= 3900 && frame < 4140 && (
        <AbsoluteFill style={{ opacity: interpolate(frame, [3900, 3930, 4110, 4140], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Img src={staticFile("simulasi-library.webp")} style={{
            width: "100%", height: "100%", objectFit: "cover",
            transform: `scale(${interpolate(frame, [3900, 4140], [1.03, 1.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) translate(${interpolate(frame, [3900, 4140], [18, -18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px, ${interpolate(frame, [3900, 4140], [6, -6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          }} />
        </AbsoluteFill>
      )}
      {ctaOpacity > 0 && (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 230, pointerEvents: "none" }}>
          <div style={{
            opacity: ctaOpacity,
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: 28,
            letterSpacing: 1.4,
            color: "#f7e7c8",
            background: "rgba(6, 12, 22, 0.72)",
            border: "1px solid rgba(255, 184, 77, 0.55)",
            borderRadius: 10,
            padding: "9px 24px",
            textShadow: "0 2px 10px rgba(0,0,0,0.95)",
          }}>
            Subscribe — a new original horror story every night at 8 PM ET
          </div>
        </AbsoluteFill>
      )}
      <CaptionLayer />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.5) 100%)" }} />
    </AbsoluteFill>
  );
};

const SceneInner: React.FC<{ kind: string; dur: number; overlap: number; index: number }> = ({ kind, dur, overlap, index }) => {
  const frame = useCurrentFrame();
  const op = overlap > 0 ? interpolate(frame, [0, overlap], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <SceneVisual kind={kind} frame={frame} dur={dur} index={index} />
    </AbsoluteFill>
  );
};
