import React from 'react';
import {Composition} from 'remotion';
import {ZelvaYuba} from './ZelvaYuba';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaYuba"
    component={ZelvaYuba}
    durationInFrames={2610}
    fps={30}
    width={720}
    height={1280}
  />
);
