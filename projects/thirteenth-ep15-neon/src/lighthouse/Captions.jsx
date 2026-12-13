import React from 'react';
import {useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {WORDS} from '../words_lighthouse';
import {CAPTION_GROUPS} from './sceneConfig';

/**
 * Word-by-word Shorts-safe captions synchronized to WORDS from src/words_lighthouse.js.
 * - Positioned in the YouTube Shorts / Reels safe zone (bottom: 245px, centered, maxWidth: 576px)
 * - Active spoken word highlighted in luminous amber with smooth subtle lift
 * - Bold sans-serif with crisp dark outline + multi-layer shadow for legibility over dark scenes
 */
export const Captions = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const time = frame / fps;

  // Find active group at current timestamp
  let activeGroupIndex = -1;
  for (let i = 0; i < CAPTION_GROUPS.length; i++) {
    const g = CAPTION_GROUPS[i];
    const nextStart =
      i + 1 < CAPTION_GROUPS.length
        ? CAPTION_GROUPS[i + 1].startTime
        : g.endTime + 0.9;
    const visibleUntil = Math.min(g.endTime + 0.42, nextStart);

    if (time >= g.startTime && time < visibleUntil) {
      activeGroupIndex = i;
      break;
    }
  }

  if (activeGroupIndex === -1) {
    return null;
  }

  const group = CAPTION_GROUPS[activeGroupIndex];
  const nextStart =
    activeGroupIndex + 1 < CAPTION_GROUPS.length
      ? CAPTION_GROUPS[activeGroupIndex + 1].startTime
      : group.endTime + 0.9;
  const visibleUntil = Math.min(group.endTime + 0.42, nextStart);

  // Subtle fade-in / fade-out of the phrase container (fast so words remain razor-sharp)
  const enterOpacity = interpolate(
    time,
    [group.startTime, group.startTime + 0.08],
    [0.2, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const exitOpacity = interpolate(
    time,
    [visibleUntil - 0.12, visibleUntil],
    [1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const containerOpacity =
    activeGroupIndex === 0
      ? exitOpacity
      : Math.min(enterOpacity, exitOpacity);

  // Determine the currently active word index within this phrase
  let activeWordIdx = group.startIdx;
  for (let idx = group.startIdx; idx < group.endIdx; idx++) {
    const wStart = WORDS[idx][1];
    if (time >= wStart) {
      activeWordIdx = idx;
    }
  }

  const phraseWords = WORDS.slice(group.startIdx, group.endIdx);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 248,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        paddingLeft: 56,
        paddingRight: 72, // Extra right margin to stay clear of Shorts side icons
        pointerEvents: 'none',
        zIndex: 50,
        opacity: containerOpacity,
      }}
    >
      <div
        style={{
          maxWidth: 592,
          padding: '12px 20px',
          borderRadius: 14,
          background:
            'radial-gradient(ellipse at center, rgba(6, 10, 18, 0.62) 0%, rgba(6, 10, 18, 0.34) 72%, rgba(6, 10, 18, 0) 100%)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'baseline',
          columnGap: 11,
          rowGap: 6,
          textAlign: 'center',
        }}
      >
        {phraseWords.map(([word, wStart, wEnd], localIdx) => {
          const globalIdx = group.startIdx + localIdx;
          const isActive = globalIdx === activeWordIdx;
          const isPast = globalIdx < activeWordIdx;

          // Subtle micro-pop on word onset
          const popProgress = isActive
            ? interpolate(time, [wStart, wStart + 0.08], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            : 0;
          const scale = isActive ? 1 + 0.075 * popProgress : 1;

          // Keep glow strong through spoken duration
          const activeColor = '#FBBF24';
          const color = isActive
            ? activeColor
            : isPast
              ? '#F1F5F9'
              : 'rgba(226, 232, 240, 0.78)';

          const textShadow = isActive
            ? [
                '0 0 18px rgba(245, 158, 11, 0.65)',
                '0 3px 10px rgba(0, 0, 0, 0.96)',
                '-2px -2px 0 rgba(4, 7, 13, 0.95)',
                '2px -2px 0 rgba(4, 7, 13, 0.95)',
                '-2px 2px 0 rgba(4, 7, 13, 0.95)',
                '2px 2px 0 rgba(4, 7, 13, 0.95)',
              ].join(', ')
            : [
                '0 3px 9px rgba(0, 0, 0, 0.96)',
                '-2px -2px 0 rgba(4, 7, 13, 0.92)',
                '2px -2px 0 rgba(4, 7, 13, 0.92)',
                '-2px 2px 0 rgba(4, 7, 13, 0.92)',
                '2px 2px 0 rgba(4, 7, 13, 0.92)',
              ].join(', ');

          return (
            <span
              key={`${globalIdx}-${wEnd}`}
              style={{
                display: 'inline-block',
                fontFamily:
                  '"Inter", "Montserrat", "Helvetica Neue", "Segoe UI", Arial, sans-serif',
                fontSize: 36,
                fontWeight: 800,
                lineHeight: 1.24,
                letterSpacing: '-0.01em',
                color,
                textShadow,
                transform: `scale(${scale.toFixed(3)}) translateY(${isActive ? -2 : 0}px)`,
                transformOrigin: 'center bottom',
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
