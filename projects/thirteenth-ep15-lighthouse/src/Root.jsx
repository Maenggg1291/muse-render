import React from 'react';
import {Composition} from 'remotion';
import {ZelvaLighthouse} from './ZelvaLighthouse';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaLighthouse"
    component={ZelvaLighthouse}
    durationInFrames={2500}
    fps={30}
    width={720}
    height={1280}
  />
);
