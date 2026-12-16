import React from 'react';
import { Composition } from 'remotion';
import { Full } from './Full.jsx';
import sentenceData from '../sentence_times.json';

export const RemotionRoot = () => {
  const fps = sentenceData.fps || 30;
  const durationInFrames = Math.ceil(sentenceData.duration * fps);

  return (
    <Composition
      id="RandomVidzzzShort27"
      component={Full}
      durationInFrames={durationInFrames}
      fps={fps}
      width={720}
      height={1280}
    />
  );
};
