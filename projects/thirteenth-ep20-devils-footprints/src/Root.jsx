import React from 'react';
import {Composition} from 'remotion';
import {ZelvaDevil} from './ZelvaDevil';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaDevil"
    component={ZelvaDevil}
    durationInFrames={2400}
    fps={30}
    width={720}
    height={1280}
  />
);
