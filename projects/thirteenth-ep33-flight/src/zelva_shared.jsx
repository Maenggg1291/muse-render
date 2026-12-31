import React from 'react';
import {interpolate} from 'remotion';

// Shared flat-cartoon building blocks extracted verbatim from ZelvaFull.jsx
// (Ep1 Sodder, the locked Zelva reference). Reused by later episodes so the
// characters, faces and atmosphere stay identical across the series.

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
export const rnd = (i, salt) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const fadeWin = (frame, a, b, c, d) => Math.min(
  interpolate(frame, [a, b], [0, 1], clamp),
  interpolate(frame, [c, d], [1, 0], clamp));

// ---------- shared atmosphere ----------
export const Stars = () => (
  <g>
    {Array.from({length: 80}).map((_, i) => (
      <circle key={i} cx={rnd(i, 1) * 720} cy={rnd(i, 2) * 640} r={0.8 + rnd(i, 3) * 1.6}
        fill="#cfe4ff" opacity={0.25 + rnd(i, 4) * 0.6} />
    ))}
  </g>
);

export const Snow = ({frame, count = 60}) => (
  <g>
    {Array.from({length: count}).map((_, i) => {
      const speed = 0.9 + rnd(i, 5) * 1.8;
      const x = (rnd(i, 6) * 720 + Math.sin((frame + i * 13) * 0.02) * 14 + 720) % 720;
      const y = ((rnd(i, 7) * 1280 + frame * speed) % 1330) - 30;
      return <circle key={i} cx={x} cy={y} r={1.4 + rnd(i, 8) * 2.6} fill="#ffffff"
        opacity={0.3 + rnd(i, 9) * 0.5} />;
    })}
  </g>
);

export const Flame = ({x, y, s, phase, frame}) => {
  const flick = 1 + 0.16 * Math.sin(frame * 0.85 + phase) + 0.07 * Math.sin(frame * 2.3 + phase * 2);
  const sway = Math.sin(frame * 0.5 + phase) * 5;
  return (
    <g transform={`translate(${x + sway},${y}) scale(${s},${s * flick})`}>
      <path d="M0,0 C-26,-30 -20,-78 0,-118 C20,-78 26,-30 0,0 Z" fill="#ff6a00" opacity={0.92} />
      <path d="M0,-6 C-17,-28 -13,-60 0,-88 C13,-60 17,-28 0,-6 Z" fill="#ffa726" />
      <path d="M0,-12 C-9,-26 -7,-44 0,-60 C7,-44 9,-26 0,-12 Z" fill="#ffe082" />
    </g>
  );
};

// ---------- flat cartoon character (extended from Zelva2) ----------
export const Face = ({expr}) => {
  const ink = '#33302b';
  const eyeDot = (cx) => <circle cx={cx} cy={-201} r={3.5} fill={ink} />;
  const eyeClosed = (cx) => (
    <path d={`M${cx - 6.5},-200 Q${cx},-195 ${cx + 6.5},-200`} stroke={ink} strokeWidth={3.4}
      fill="none" strokeLinecap="round" />
  );
  switch (expr) {
    case 'sleep':
      return (<g>
        {eyeClosed(-12.5)}{eyeClosed(12.5)}
        <circle cx={2} cy={-182} r={3.6} fill="#6e3527" opacity={0.85} />
      </g>);
    case 'sniff':
      return (<g>
        {eyeClosed(-12.5)}{eyeClosed(12.5)}
        <path d="M-4,-181 L4,-181" stroke={ink} strokeWidth={3.2} strokeLinecap="round" />
      </g>);
    case 'shock':
      return (<g>
        <circle cx={-13} cy={-203} r={9} fill="#ffffff" />
        <circle cx={13} cy={-203} r={9} fill="#ffffff" />
        <circle cx={-11} cy={-201} r={4} fill={ink} />
        <circle cx={15} cy={-201} r={4} fill={ink} />
        <path d="M-21,-221 L-6,-225" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M6,-225 L21,-221" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <circle cx={0} cy={-181} r={7} fill="#6e3527" />
      </g>);
    case 'worried':
      return (<g>
        {eyeDot(-12.5)}{eyeDot(12.5)}
        <path d="M-20,-214 L-6,-219" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M6,-219 L20,-214" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M-10,-181 Q-5,-185.5 0,-181 Q5,-176.5 10,-181" stroke={ink} strokeWidth={3.4}
          fill="none" strokeLinecap="round" />
      </g>);
    case 'sad':
      return (<g>
        {eyeDot(-12.5)}{eyeDot(12.5)}
        <path d="M-20,-215 L-6,-220" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M6,-220 L20,-215" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M-10,-177 Q0,-185.5 10,-177" stroke={ink} strokeWidth={3.4}
          fill="none" strokeLinecap="round" />
      </g>);
    case 'puzzled':
      return (<g>
        {eyeDot(-12.5)}{eyeDot(12.5)}
        <path d="M-21,-222 L-6,-222" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M6,-217 L20,-213" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M-7,-179 L7,-179" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
      </g>);
    case 'angry':
      return (<g>
        {eyeDot(-12.5)}{eyeDot(12.5)}
        <path d="M-20,-219 L-6,-212" stroke={ink} strokeWidth={3.6} strokeLinecap="round" />
        <path d="M6,-212 L20,-219" stroke={ink} strokeWidth={3.6} strokeLinecap="round" />
        <path d="M-9,-176 L9,-176" stroke={ink} strokeWidth={3.8} strokeLinecap="round" />
      </g>);
    case 'laugh':
      return (<g>
        <path d="M-19,-202 Q-12.5,-208 -6,-202" stroke={ink} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M6,-202 Q12.5,-208 19,-202" stroke={ink} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M-9,-186 Q0,-172 9,-186 Q0,-180 -9,-186 Z" fill="#6e3527" />
      </g>);
    default: // smile
      return (<g>
        {eyeDot(-12.5)}{eyeDot(12.5)}
        <path d="M-10,-185 Q0,-176 10,-185" stroke={ink} strokeWidth={3.5}
          fill="none" strokeLinecap="round" />
      </g>);
  }
};

export const Hair = ({style, color}) => {
  const cap = <path d="M-33.8,-205 A34,34 0 0 1 33.8,-205 A44,44 0 0 0 -33.8,-205 Z" />;
  if (style === 'bun') {
    return (<g fill={color}>
      <circle cx={13} cy={-235} r={13} />
      {cap}
      <rect x={-36.5} y={-208} width={7.5} height={25} rx={3.7} />
      <rect x={29} y={-208} width={7.5} height={25} rx={3.7} />
    </g>);
  }
  if (style === 'spiky') {
    return (<g fill={color}>
      {cap}
      <polygon points="-23,-224 -13,-244 -4,-227" />
      <polygon points="-4,-229 6,-249 13,-228" />
      <polygon points="12,-227 25,-241 26,-222" />
    </g>);
  }
  return (<g fill={color}>
    {cap}
    <rect x={-36.5} y={-208} width={7.5} height={17} rx={3.7} />
    <rect x={29} y={-208} width={7.5} height={17} rx={3.7} />
  </g>);
};

// Standalone head (for beds, portraits, photos). Head centre lands on (x, y).
export const Head = ({x, y, s = 1, skin = '#f2c49b', hair = '#3a2c22', hairStyle = 'cap',
  expr = 'smile', tilt = 0, opacity = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
    <g transform="translate(0,200)">
      <g transform={`rotate(${tilt} 0 -168)`}>
        <circle cx={-34} cy={-197} r={7} fill={skin} />
        <circle cx={34} cy={-197} r={7} fill={skin} />
        <circle cx={0} cy={-200} r={34} fill={skin} />
        <Hair style={hairStyle} color={hair} />
        <Face expr={expr} />
      </g>
    </g>
  </g>
);

export const Character = ({x, y, s = 1, flip = false, skin = '#f2c49b', hair = '#3a2c22',
  hairStyle = 'cap', shirt = '#e05252', pants = '#b03a3a', dress = false,
  expr = 'smile', armL = 8, armR = -8, legL = 0, legR = 0,
  bob = 0, opacity = 1, kneel = false, blush = false, headTilt = 0, badge = false}) => {
  const legColor = dress ? skin : pants;
  const shoeColor = dress ? '#c94f6d' : '#2b2b33';
  const legs = kneel ? (
    <g>
      <rect x={-40} y={-15} width={36} height={15} rx={7.5} fill={pants} />
      <rect x={4} y={-15} width={36} height={15} rx={7.5} fill={pants} />
      <ellipse cx={-21} cy={-19} rx={17} ry={13} fill={pants} />
      <ellipse cx={21} cy={-19} rx={17} ry={13} fill={pants} />
      <ellipse cx={-48} cy={-6} rx={11} ry={6} fill={shoeColor} />
      <ellipse cx={48} cy={-6} rx={11} ry={6} fill={shoeColor} />
    </g>
  ) : (
    <g>
      <g transform={`translate(-13,-98) rotate(${legL})`}>
        <rect x={-9.5} y={0} width={19} height={90} rx={9} fill={legColor} />
        <ellipse cx={2} cy={94} rx={13} ry={6.5} fill={shoeColor} />
      </g>
      <g transform={`translate(13,-98) rotate(${legR})`}>
        <rect x={-9.5} y={0} width={19} height={90} rx={9} fill={legColor} />
        <ellipse cx={2} cy={94} rx={13} ry={6.5} fill={shoeColor} />
      </g>
    </g>
  );
  const upper = (
    <g>
      <g transform={`translate(-37,-160) rotate(${armL})`}>
        <rect x={-8.5} y={-3} width={17} height={58} rx={8.5} fill={shirt} />
        <circle cx={0} cy={60} r={9.5} fill={skin} />
      </g>
      <g transform={`translate(37,-160) rotate(${armR})`}>
        <rect x={-8.5} y={-3} width={17} height={58} rx={8.5} fill={shirt} />
        <circle cx={0} cy={60} r={9.5} fill={skin} />
      </g>
      {dress
        ? <path d="M-30,-172 L30,-172 L47,-88 L-47,-88 Z" fill={shirt} />
        : <rect x={-36} y={-174} width={72} height={86} rx={17} fill={shirt} />}
      {badge && <circle cx={16} cy={-138} r={7} fill="#ffd21f" stroke="#b8912a" strokeWidth={2} />}
      <g transform={`rotate(${headTilt} 0 -168)`}>
        <circle cx={-34} cy={-197} r={7} fill={skin} />
        <circle cx={34} cy={-197} r={7} fill={skin} />
        <circle cx={0} cy={-200} r={34} fill={skin} />
        <Hair style={hairStyle} color={hair} />
        {blush && (<g fill="#f09a83" opacity={0.55}>
          <ellipse cx={-21} cy={-189} rx={5.5} ry={3.4} />
          <ellipse cx={21} cy={-189} rx={5.5} ry={3.4} />
        </g>)}
        <Face expr={expr} />
      </g>
    </g>
  );
  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
      {legs}
      {kneel ? <g transform="translate(0,52)">{upper}</g> : upper}
    </g>
  );
};

