import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import wordData from '../word_times.json';
import { buildChunks, chunkAt, wordWindows, CAPTION_FONT_SIZE, CAPTION_MAX_WIDTH } from './captions/chunkWords.js';

/**
 * Word-by-word caption layer.
 *
 * This sits ABOVE the three.js canvas, not inside the world: it is an editor
 * overlay on the finished frame, not a floating label in the 3D scene. The
 * house rule that forbids floating pills and captions applies to objects placed
 * in the world; subtitles are a post-scene layer, like any editing timeline.
 */

const CAPTION_TOP = '74%';
const TEXT = '#fff7e6';
const INK = '#0B2447';
const ACTIVE_BG = '#FFD23F';
const FONT = "'Baloo 2', 'Trebuchet MS', sans-serif";
const HOLD_S = 0.12;
const POP_FRAMES = 4;

const CHUNKS = buildChunks(wordData.words);

export const Captions = ({ dip = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const chunk = useMemo(() => chunkAt(CHUNKS, t, HOLD_S), [t]);
  if (!chunk) return null;

  const windows = wordWindows(chunk);
  const active = (() => {
    for (let i = 0; i < windows.length; i++) {
      if (t < windows[i].end) return i;
    }
    return windows.length - 1;
  })();

  const activeStartFrame = Math.round(windows[active].start * fps);
  const sinceActive = frame - activeStartFrame;
  const pop = sinceActive >= 0 && sinceActive < POP_FRAMES
    ? 1 + 0.08 * (1 - sinceActive / POP_FRAMES)
    : 1;

  const opacity = 1 - dip;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        justifyContent: 'flex-start',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: CAPTION_TOP,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          padding: '0 40px',
          opacity,
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '0.28em',
            alignItems: 'baseline',
            justifyContent: 'center',
            flexWrap: 'nowrap',
            whiteSpace: 'nowrap',
            maxWidth: CAPTION_MAX_WIDTH,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: CAPTION_FONT_SIZE,
            lineHeight: 1.15,
            letterSpacing: '0.01em',
            WebkitTextStroke: `6px ${INK}`,
            paintOrder: 'stroke fill',
            color: TEXT,
            textShadow: '0 3px 0 rgba(53,31,34,0.28)',
          }}
        >
          {chunk.words.map((w, i) => {
            const isActive = i === active;
            return (
              <span
                key={`${chunk.shot}-${w.i}`}
                style={
                  isActive
                    ? {
                        display: 'inline-block',
                        whiteSpace: 'nowrap',
                        color: INK,
                        WebkitTextStroke: '0px transparent',
                        background: ACTIVE_BG,
                        borderRadius: 10,
                        padding: '2px 8px',
                        transform: `scale(${pop})`,
                        transformOrigin: 'center bottom',
                      }
                    : { display: 'inline-block', whiteSpace: 'nowrap' }
                }
              >
                {w.word}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
