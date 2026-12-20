import React from 'react';
import {Composition} from 'remotion';
import {ZelvaHessdalen} from './ZelvaHessdalen';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaHessdalen"
    component={ZelvaHessdalen}
    durationInFrames={2550}
    fps={30}
    width={720}
    height={1280}
  />
);
