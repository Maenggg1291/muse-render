import React from 'react';
import {Composition} from 'remotion';
import {ZelvaWow} from './ZelvaWow';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaWow"
    component={ZelvaWow}
    durationInFrames={2595}
    fps={30}
    width={720}
    height={1280}
  />
);
