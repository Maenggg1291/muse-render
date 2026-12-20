import React from 'react';
import {Composition} from 'remotion';
import {ZelvaKaspar} from './ZelvaKaspar';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaKaspar"
    component={ZelvaKaspar}
    durationInFrames={2580}
    fps={30}
    width={720}
    height={1280}
  />
);
