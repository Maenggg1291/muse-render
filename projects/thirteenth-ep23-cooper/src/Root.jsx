import React from 'react';
import {Composition} from 'remotion';
import {ZelvaCooper} from './ZelvaCooper';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaCooper"
    component={ZelvaCooper}
    durationInFrames={2655}
    fps={30}
    width={720}
    height={1280}
  />
);
