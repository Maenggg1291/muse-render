import React from 'react';
import {Composition} from 'remotion';
import {ZelvaLighthouse} from './ZelvaLighthouse';
import {WIDTH, HEIGHT, FPS, TOTAL_FRAMES} from './lighthouse/sceneConfig';

export const RemotionRoot = () => {
  return (
    <Composition
      id="ZelvaLighthouse"
      component={ZelvaLighthouse}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
